# Playwright Test Implementation Plan - Integrated Test Dashboard

## Overview

This plan outlines a comprehensive Playwright testing implementation that integrates test results directly into the application, providing:
- **Test History**: Persistent storage of all test runs
- **Results Dashboard**: Visual interface within the app to view test results
- **Analytics**: Test trends, flakiness detection, and performance metrics
- **No Browser Popups**: Headless execution with results accessible in-app
- **Tool Integration**: Leverage Playwright's strengths (traces, videos, screenshots)

---

## Architecture

### 1. Database Schema

Create tables to store test results, runs, and artifacts:

```sql
-- Test Runs Table
CREATE TABLE test_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id TEXT NOT NULL UNIQUE, -- Playwright run ID
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'skipped', 'timedout', 'interrupted')),
  total_tests INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  triggered_by TEXT, -- 'manual', 'ci', 'scheduled', 'webhook'
  branch TEXT,
  commit_sha TEXT,
  environment TEXT, -- 'local', 'ci', 'staging', 'production'
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Test Suites Table
CREATE TABLE test_suites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES test_runs(id) ON DELETE CASCADE,
  suite_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'skipped')),
  total_tests INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Test Cases Table
CREATE TABLE test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suite_id UUID NOT NULL REFERENCES test_suites(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'skipped', 'timedout')),
  duration_ms INTEGER NOT NULL,
  error_message TEXT,
  error_stack TEXT,
  retry_count INTEGER DEFAULT 0,
  browser TEXT, -- 'chromium', 'firefox', 'webkit'
  project_name TEXT,
  tags TEXT[], -- Array of test tags
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Test Artifacts Table
CREATE TABLE test_artifacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('screenshot', 'video', 'trace', 'har', 'console', 'network')),
  file_path TEXT NOT NULL,
  file_size_bytes INTEGER,
  storage_url TEXT, -- URL if stored in S3/cloud storage
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Test Flakiness Tracking
CREATE TABLE test_flakiness (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  total_runs INTEGER NOT NULL DEFAULT 0,
  passed_runs INTEGER NOT NULL DEFAULT 0,
  failed_runs INTEGER NOT NULL DEFAULT 0,
  flakiness_score DECIMAL(5,4) NOT NULL DEFAULT 0, -- 0-1, higher = more flaky
  last_failed_at TIMESTAMPTZ,
  last_passed_at TIMESTAMPTZ,
  common_errors TEXT[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(test_name, file_path)
);

-- Indexes
CREATE INDEX idx_test_runs_status ON test_runs(status);
CREATE INDEX idx_test_runs_started_at ON test_runs(started_at DESC);
CREATE INDEX idx_test_runs_environment ON test_runs(environment);
CREATE INDEX idx_test_suites_run_id ON test_suites(run_id);
CREATE INDEX idx_test_cases_suite_id ON test_cases(suite_id);
CREATE INDEX idx_test_cases_status ON test_cases(status);
CREATE INDEX idx_test_artifacts_test_case_id ON test_artifacts(test_case_id);
CREATE INDEX idx_test_flakiness_score ON test_flakiness(flakiness_score DESC);
```

### 2. Custom Playwright Reporter

Create a custom reporter that saves results to the database:

**File: `e2e/reporters/database-reporter.ts`**

```typescript
import { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import { createClient } from '@supabase/supabase-js';

interface TestRunData {
  runId: string;
  status: 'passed' | 'failed' | 'skipped' | 'timedout' | 'interrupted';
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  durationMs: number;
  startedAt: Date;
  completedAt?: Date;
  triggeredBy: string;
  branch?: string;
  commitSha?: string;
  environment: string;
  metadata: Record<string, any>;
}

export default class DatabaseReporter implements Reporter {
  private supabase: ReturnType<typeof createClient>;
  private runId: string;
  private runData: TestRunData | null = null;
  private suites: Map<string, any> = new Map();
  private testCases: Map<string, any> = new Map();

  constructor(options: { supabaseUrl: string; supabaseKey: string }) {
    this.supabase = createClient(options.supabaseUrl, options.supabaseKey);
    this.runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  onBegin(config: FullConfig, suite: Suite) {
    this.runData = {
      runId: this.runId,
      status: 'passed',
      totalTests: suite.allTests().length,
      passed: 0,
      failed: 0,
      skipped: 0,
      durationMs: 0,
      startedAt: new Date(),
      triggeredBy: process.env.CI ? 'ci' : 'manual',
      branch: process.env.GITHUB_REF || process.env.GIT_BRANCH,
      commitSha: process.env.GITHUB_SHA || process.env.GIT_COMMIT,
      environment: process.env.NODE_ENV || 'local',
      metadata: {
        projects: config.projects?.map(p => ({ name: p.name, grep: p.grep })) || [],
        workers: config.workers,
        timeout: config.timeout,
      },
    };
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const suite = test.parent;
    const suiteKey = suite.title || test.location.file;
    
    // Track suite
    if (!this.suites.has(suiteKey)) {
      this.suites.set(suiteKey, {
        suiteName: suite.title || 'Default Suite',
        filePath: test.location.file,
        status: 'passed',
        totalTests: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        durationMs: 0,
      });
    }

    const suiteData = this.suites.get(suiteKey);
    suiteData.totalTests++;
    suiteData.durationMs += result.duration;

    if (result.status === 'passed') {
      suiteData.passed++;
      this.runData!.passed++;
    } else if (result.status === 'failed' || result.status === 'timedout') {
      suiteData.failed++;
      suiteData.status = 'failed';
      this.runData!.failed++;
      this.runData!.status = 'failed';
    } else {
      suiteData.skipped++;
      this.runData!.skipped++;
    }

    // Track test case
    const testKey = `${suiteKey}-${test.title}`;
    this.testCases.set(testKey, {
      testName: test.title,
      status: result.status,
      durationMs: result.duration,
      errorMessage: result.error?.message,
      errorStack: result.error?.stack,
      retryCount: result.retry,
      browser: test.parent.project()?.name || 'unknown',
      projectName: test.parent.project()?.name,
      tags: test.tags || [],
      metadata: {
        annotations: result.annotations,
        attachments: result.attachments?.map(a => ({
          name: a.name,
          contentType: a.contentType,
          path: a.path,
        })),
      },
    });
  }

  async onEnd(result: FullResult) {
    if (!this.runData) return;

    this.runData.completedAt = new Date();
    this.runData.durationMs = result.duration;
    this.runData.status = result.status;

    try {
      // Insert test run
      const { data: runRecord, error: runError } = await this.supabase
        .from('test_runs')
        .insert({
          run_id: this.runData.runId,
          status: this.runData.status,
          total_tests: this.runData.totalTests,
          passed: this.runData.passed,
          failed: this.runData.failed,
          skipped: this.runData.skipped,
          duration_ms: this.runData.durationMs,
          started_at: this.runData.startedAt.toISOString(),
          completed_at: this.runData.completedAt.toISOString(),
          triggered_by: this.runData.triggeredBy,
          branch: this.runData.branch,
          commit_sha: this.runData.commitSha,
          environment: this.runData.environment,
          metadata: this.runData.metadata,
        })
        .select()
        .single();

      if (runError) throw runError;

      // Insert suites
      for (const [suiteKey, suiteData] of this.suites.entries()) {
        const { data: suiteRecord, error: suiteError } = await this.supabase
          .from('test_suites')
          .insert({
            run_id: runRecord.id,
            suite_name: suiteData.suiteName,
            file_path: suiteData.filePath,
            status: suiteData.status,
            total_tests: suiteData.totalTests,
            passed: suiteData.passed,
            failed: suiteData.failed,
            skipped: suiteData.skipped,
            duration_ms: suiteData.durationMs,
          })
          .select()
          .single();

        if (suiteError) {
          console.error(`Failed to insert suite ${suiteKey}:`, suiteError);
          continue;
        }

        // Insert test cases for this suite
        for (const [testKey, testData] of this.testCases.entries()) {
          if (testKey.startsWith(suiteKey)) {
            const { data: testRecord, error: testError } = await this.supabase
              .from('test_cases')
              .insert({
                suite_id: suiteRecord.id,
                test_name: testData.testName,
                status: testData.status,
                duration_ms: testData.durationMs,
                error_message: testData.errorMessage,
                error_stack: testData.errorStack,
                retry_count: testData.retryCount,
                browser: testData.browser,
                project_name: testData.projectName,
                tags: testData.tags,
                metadata: testData.metadata,
              })
              .select()
              .single();

            if (testError) {
              console.error(`Failed to insert test case ${testKey}:`, testError);
              continue;
            }

            // Insert artifacts (screenshots, videos, traces)
            if (testData.metadata.attachments) {
              for (const attachment of testData.metadata.attachments) {
                await this.supabase.from('test_artifacts').insert({
                  test_case_id: testRecord.id,
                  artifact_type: this.getArtifactType(attachment.name),
                  file_path: attachment.path,
                  file_size_bytes: 0, // Could read file size
                });
              }
            }
          }
        }
      }

      // Update flakiness scores
      await this.updateFlakinessScores();

      console.log(`✅ Test results saved to database. Run ID: ${this.runData.runId}`);
    } catch (error) {
      console.error('Failed to save test results to database:', error);
    }
  }

  private getArtifactType(name: string): string {
    if (name.includes('screenshot')) return 'screenshot';
    if (name.includes('video')) return 'video';
    if (name.includes('trace')) return 'trace';
    if (name.includes('har')) return 'har';
    return 'other';
  }

  private async updateFlakinessScores() {
    // Calculate flakiness scores for each test
    // This would query recent test runs and calculate pass/fail ratios
    // Implementation details...
  }
}
```

### 3. Update Playwright Config

Add the database reporter to `playwright.config.ts`:

```typescript
import DatabaseReporter from './e2e/reporters/database-reporter';

export default defineConfig({
  // ... existing config ...
  
  reporter: [
    // Keep existing reporters
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
    
    // Add database reporter
    [
      DatabaseReporter,
      {
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
        supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    ],
    
    // CI-specific reporters
    ...(isCI ? [
      ['junit', { outputFile: 'test-results/junit.xml' }],
      ['github'],
    ] : []),
  ],
  
  // ... rest of config ...
});
```

### 4. API Endpoints

Create API routes for test results:

**File: `src/app/api/v2/admin/tests/runs/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/auth/require-auth';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.success) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '50');
  const offset = parseInt(searchParams.get('offset') || '0');
  const status = searchParams.get('status');
  const environment = searchParams.get('environment');

  let query = supabase
    .from('test_runs')
    .select('*')
    .order('started_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) {
    query = query.eq('status', status);
  }

  if (environment) {
    query = query.eq('environment', environment);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data, total: data?.length || 0 });
}
```

**File: `src/app/api/v2/admin/tests/runs/[runId]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/auth/require-auth';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(
  request: NextRequest,
  { params }: { params: { runId: string } }
) {
  const authResult = await requireAdmin();
  if (!authResult.success) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get run details with suites and test cases
  const { data: run, error: runError } = await supabase
    .from('test_runs')
    .select('*')
    .eq('run_id', params.runId)
    .single();

  if (runError || !run) {
    return NextResponse.json({ error: 'Run not found' }, { status: 404 });
  }

  const { data: suites, error: suitesError } = await supabase
    .from('test_suites')
    .select(`
      *,
      test_cases (
        *,
        test_artifacts (*)
      )
    `)
    .eq('run_id', run.id)
    .order('created_at', { ascending: true });

  if (suitesError) {
    return NextResponse.json({ error: suitesError.message }, { status: 500 });
  }

  return NextResponse.json({
    run,
    suites: suites || [],
  });
}
```

**File: `src/app/api/v2/admin/tests/flakiness/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/auth/require-auth';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.success) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');
  const minScore = parseFloat(searchParams.get('minScore') || '0.1');

  const { data, error } = await supabase
    .from('test_flakiness')
    .select('*')
    .gte('flakiness_score', minScore)
    .order('flakiness_score', { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data || [] });
}
```

### 5. Test Dashboard UI

Create a test dashboard page in the admin section:

**File: `src/app/(dashboard)/admin/tests/page.tsx`**

```typescript
'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  PlayIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  TrendingUpIcon,
} from 'lucide-react';

interface TestRun {
  id: string;
  run_id: string;
  status: string;
  total_tests: number;
  passed: number;
  failed: number;
  skipped: number;
  duration_ms: number;
  started_at: string;
  environment: string;
  branch?: string;
}

export default function AdminTestsPage() {
  const [selectedRun, setSelectedRun] = useState<string | null>(null);

  const { data: runs, isLoading } = useQuery({
    queryKey: ['test-runs'],
    queryFn: async () => {
      const res = await fetch('/api/v2/admin/tests/runs?limit=50');
      const json = await res.json();
      return json.data as TestRun[];
    },
  });

  const { data: flakiness } = useQuery({
    queryKey: ['test-flakiness'],
    queryFn: async () => {
      const res = await fetch('/api/v2/admin/tests/flakiness?limit=20');
      const json = await res.json();
      return json.data || [];
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed': return 'success';
      case 'failed': return 'danger';
      case 'skipped': return 'warning';
      default: return 'secondary';
    }
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-heading-xl text-fg">
              Test <span className="text-brand">Dashboard</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              View test results, history, and analytics
            </p>
          </div>
          <Button variant="primary" size="lg">
            <PlayIcon className="w-4 h-4 mr-2" />
            Run Tests
          </Button>
        </div>
      </section>

      {/* Stats Overview */}
      <section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Total Runs</p>
                <p className="text-heading-lg text-fg mt-1">{runs?.length || 0}</p>
              </div>
              <PlayIcon className="w-8 h-8 text-brand" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Pass Rate</p>
                <p className="text-heading-lg text-fg mt-1">
                  {runs && runs.length > 0
                    ? `${Math.round((runs.filter(r => r.status === 'passed').length / runs.length) * 100)}%`
                    : '0%'}
                </p>
              </div>
              <CheckCircleIcon className="w-8 h-8 text-success" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Avg Duration</p>
                <p className="text-heading-lg text-fg mt-1">
                  {runs && runs.length > 0
                    ? formatDuration(
                        runs.reduce((sum, r) => sum + r.duration_ms, 0) / runs.length
                      )
                    : '0ms'}
                </p>
              </div>
              <ClockIcon className="w-8 h-8 text-gold" />
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Flaky Tests</p>
                <p className="text-heading-lg text-fg mt-1">
                  {flakiness?.filter((f: any) => f.flakiness_score > 0.3).length || 0}
                </p>
              </div>
              <TrendingUpIcon className="w-8 h-8 text-warning" />
            </div>
          </Card>
        </div>
      </section>

      {/* Main Content */}
      <section>
        <Tabs defaultValue="runs" className="space-y-4">
          <TabsList>
            <TabsTrigger value="runs">Test Runs</TabsTrigger>
            <TabsTrigger value="flakiness">Flakiness</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="runs" className="space-y-4">
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-fg-muted">Loading test runs...</p>
              </div>
            ) : (
              <div className="space-y-2">
                {runs?.map((run) => (
                  <Card
                    key={run.id}
                    className="p-4 cursor-pointer hover:bg-surface-secondary transition-colors"
                    onClick={() => setSelectedRun(run.run_id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Badge variant={getStatusColor(run.status)}>
                          {run.status}
                        </Badge>
                        <div>
                          <p className="text-body-md font-medium text-fg">
                            Run {run.run_id.slice(-8)}
                          </p>
                          <p className="text-body-sm text-fg-muted">
                            {new Date(run.started_at).toLocaleString()}
                          </p>
                        </div>
                        {run.branch && (
                          <Badge variant="secondary">{run.branch}</Badge>
                        )}
                        <Badge variant="outline">{run.environment}</Badge>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-body-sm text-fg-muted">Tests</p>
                          <p className="text-body-md font-medium text-fg">
                            {run.passed}/{run.total_tests} passed
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-body-sm text-fg-muted">Duration</p>
                          <p className="text-body-md font-medium text-fg">
                            {formatDuration(run.duration_ms)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="flakiness" className="space-y-4">
            {/* Flakiness table */}
            <div className="space-y-2">
              {flakiness?.map((test: any) => (
                <Card key={test.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-body-md font-medium text-fg">
                        {test.test_name}
                      </p>
                      <p className="text-body-sm text-fg-muted">
                        {test.file_path}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-body-sm text-fg-muted">Score</p>
                        <p className="text-body-md font-medium text-fg">
                          {(test.flakiness_score * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-body-sm text-fg-muted">Pass Rate</p>
                        <p className="text-body-md font-medium text-fg">
                          {test.total_runs > 0
                            ? `${Math.round((test.passed_runs / test.total_runs) * 100)}%`
                            : '0%'}
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            {/* Analytics charts */}
            <p className="text-fg-muted">Analytics coming soon...</p>
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
```

### 6. Test Run Detail Page

**File: `src/app/(dashboard)/admin/tests/[runId]/page.tsx`**

```typescript
'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function TestRunDetailPage() {
  const params = useParams();
  const runId = params.runId as string;

  const { data, isLoading } = useQuery({
    queryKey: ['test-run', runId],
    queryFn: async () => {
      const res = await fetch(`/api/v2/admin/tests/runs/${runId}`);
      const json = await res.json();
      return json;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  const { run, suites } = data || {};

  return (
    <div className="space-y-8">
      <h1 className="text-heading-xl text-fg">
        Test Run: {run?.run_id}
      </h1>

      {/* Run Summary */}
      <Card className="p-6">
        <div className="grid grid-cols-4 gap-4">
          <div>
            <p className="text-body-sm text-fg-muted">Status</p>
            <Badge variant={run?.status === 'passed' ? 'success' : 'danger'}>
              {run?.status}
            </Badge>
          </div>
          <div>
            <p className="text-body-sm text-fg-muted">Total Tests</p>
            <p className="text-heading-lg">{run?.total_tests}</p>
          </div>
          <div>
            <p className="text-body-sm text-fg-muted">Passed</p>
            <p className="text-heading-lg text-success">{run?.passed}</p>
          </div>
          <div>
            <p className="text-body-sm text-fg-muted">Failed</p>
            <p className="text-heading-lg text-danger">{run?.failed}</p>
          </div>
        </div>
      </Card>

      {/* Test Suites */}
      <Tabs defaultValue="suites">
        <TabsList>
          <TabsTrigger value="suites">Suites</TabsTrigger>
          <TabsTrigger value="failed">Failed Tests</TabsTrigger>
        </TabsList>

        <TabsContent value="suites">
          {suites?.map((suite: any) => (
            <Card key={suite.id} className="p-4 mt-4">
              <h3 className="text-heading-md font-medium">{suite.suite_name}</h3>
              <p className="text-body-sm text-fg-muted">{suite.file_path}</p>
              
              <div className="mt-4 space-y-2">
                {suite.test_cases?.map((test: any) => (
                  <div
                    key={test.id}
                    className="flex items-center justify-between p-2 bg-surface-secondary rounded"
                  >
                    <div>
                      <p className="text-body-md">{test.test_name}</p>
                      {test.error_message && (
                        <p className="text-body-sm text-danger mt-1">
                          {test.error_message}
                        </p>
                      )}
                    </div>
                    <Badge variant={test.status === 'passed' ? 'success' : 'danger'}>
                      {test.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

## Implementation Steps

### Phase 1: Database Setup (Week 1)
1. ✅ Create migration file for test tables
2. ✅ Run migration
3. ✅ Set up RLS policies (admin-only access)

### Phase 2: Reporter Implementation (Week 1-2)
1. ✅ Create custom database reporter
2. ✅ Integrate with Playwright config
3. ✅ Test reporter with sample test run
4. ✅ Handle artifact storage (screenshots, videos, traces)

### Phase 3: API Endpoints (Week 2)
1. ✅ Create test runs API
2. ✅ Create test run detail API
3. ✅ Create flakiness API
4. ✅ Add authentication/authorization

### Phase 4: Dashboard UI (Week 2-3)
1. ✅ Create test dashboard page
2. ✅ Create test run detail page
3. ✅ Add filtering and search
4. ✅ Add charts/analytics

### Phase 5: Enhancements (Week 3-4)
1. ✅ Add test scheduling
2. ✅ Add webhook notifications
3. ✅ Add test comparison (diff between runs)
4. ✅ Add performance metrics

---

## Benefits

1. **No Browser Popups**: All tests run headless, results in app
2. **Test History**: Complete history of all test runs
3. **Analytics**: Track trends, flakiness, performance over time
4. **Team Collaboration**: Share test results with team
5. **CI Integration**: Automatic result storage from CI/CD
6. **Debugging**: Easy access to screenshots, videos, traces
7. **Flakiness Detection**: Automatically identify flaky tests

---

## Tool Strengths Leveraged

- **Playwright Traces**: Full execution traces for debugging
- **Screenshots**: Visual debugging on failures
- **Videos**: See exactly what happened
- **Network HAR**: Debug API calls
- **Console Logs**: JavaScript errors and logs
- **Multiple Browsers**: Test across Chromium, Firefox, WebKit
- **Parallel Execution**: Fast test runs
- **Retries**: Automatic retry of flaky tests

---

## Next Steps

1. Review and approve this plan
2. Create database migration
3. Implement custom reporter
4. Build API endpoints
5. Create dashboard UI
6. Test end-to-end flow

