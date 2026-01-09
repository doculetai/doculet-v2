/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-non-null-assertion, no-console */
/**
 * Playwright Database Reporter
 *
 * Saves test results to Supabase database for viewing in the admin dashboard.
 * Implements the Playwright Reporter interface.
 */

import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';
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

interface SuiteData {
  suiteName: string;
  filePath: string;
  status: 'passed' | 'failed' | 'skipped';
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  durationMs: number;
}

interface TestCaseData {
  testName: string;
  status: 'passed' | 'failed' | 'skipped' | 'timedout';
  durationMs: number;
  errorMessage?: string;
  errorStack?: string;
  retryCount: number;
  browser?: string;
  projectName?: string;
  tags: string[];
  metadata: {
    annotations?: any[];
    attachments?: Array<{
      name: string;
      contentType?: string;
      path?: string;
    }>;
  };
}

export interface DatabaseReporterOptions {
  supabaseUrl: string;
  supabaseKey: string;
}

export default class DatabaseReporter implements Reporter {
  private supabase: ReturnType<typeof createClient>;
  private runId: string;
  private runData: TestRunData | null = null;
  private suites: Map<string, SuiteData> = new Map();
  private testCases: Map<string, TestCaseData[]> = new Map();
  private suiteToRunId: Map<string, string> = new Map(); // Maps suite key to database suite ID

  constructor(options: DatabaseReporterOptions) {
    this.supabase = createClient(options.supabaseUrl, options.supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    this.runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  onBegin(config: FullConfig, suite: Suite) {
    const allTests = suite.allTests();
    this.runData = {
      runId: this.runId,
      status: 'passed',
      totalTests: allTests.length,
      passed: 0,
      failed: 0,
      skipped: 0,
      durationMs: 0,
      startedAt: new Date(),
      triggeredBy: process.env.CI ? 'ci' : 'manual',
      branch: process.env.GITHUB_REF?.replace('refs/heads/', '') || process.env.GIT_BRANCH,
      commitSha: process.env.GITHUB_SHA || process.env.GIT_COMMIT,
      environment: process.env.NODE_ENV || 'local',
      metadata: {
        projects: config.projects?.map((p) => ({ name: p.name, grep: p.grep })) || [],
        workers: config.workers,
      },
    };
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const suite = test.parent;
    const suiteKey = this.getSuiteKey(suite);
    const filePath = test.location.file;

    // Track suite
    if (!this.suites.has(suiteKey)) {
      this.suites.set(suiteKey, {
        suiteName: suite.title || 'Default Suite',
        filePath,
        status: 'passed',
        totalTests: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        durationMs: 0,
      });
    }

    const suiteData = this.suites.get(suiteKey)!;
    suiteData.totalTests++;
    suiteData.durationMs += result.duration;

    // Track test case
    if (!this.testCases.has(suiteKey)) {
      this.testCases.set(suiteKey, []);
    }

    // Map Playwright status to our status type
    const mapStatus = (s: string): 'passed' | 'failed' | 'skipped' | 'timedout' => {
      if (s === 'timedOut') return 'timedout'
      if (s === 'interrupted') return 'failed'
      return s as 'passed' | 'failed' | 'skipped' | 'timedout'
    }

    const testCaseData: TestCaseData = {
      testName: test.title,
      status: mapStatus(result.status),
      durationMs: result.duration,
      errorMessage: result.error?.message,
      errorStack: result.error?.stack,
      retryCount: result.retry,
      browser: test.parent.project()?.name || 'unknown',
      projectName: test.parent.project()?.name,
      tags: test.tags || [],
      metadata: {
        annotations: result.annotations,
        attachments: result.attachments?.map((a) => ({
          name: a.name,
          contentType: a.contentType,
          path: a.path,
        })),
      },
    };

    this.testCases.get(suiteKey)!.push(testCaseData);

    // Update suite and run stats
    if (result.status === 'passed') {
      suiteData.passed++;
      this.runData!.passed++;
    } else if (result.status === 'failed' || result.status === 'timedOut' || result.status === 'interrupted') {
      suiteData.failed++;
      suiteData.status = 'failed';
      this.runData!.failed++;
      this.runData!.status = 'failed';
    } else {
      suiteData.skipped++;
      this.runData!.skipped++;
    }
  }

  async onEnd(result: FullResult) {
    if (!this.runData) {
      console.warn('[DatabaseReporter] No run data to save');
      return;
    }

    this.runData.completedAt = new Date();
    this.runData.durationMs = result.duration;
    this.runData.status = result.status;

    try {
      // Insert test run (cast to any since test_runs may not be in generated types)
      const { data: runRecord, error: runError } = await (this.supabase as any)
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

      if (runError) {
        console.error('[DatabaseReporter] Failed to insert test run:', runError);
        return;
      }

      // Insert suites and test cases
      for (const [suiteKey, suiteData] of this.suites.entries()) {
        const { data: suiteRecord, error: suiteError } = await (this.supabase as any)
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
          console.error(`[DatabaseReporter] Failed to insert suite ${suiteKey}:`, suiteError);
          continue;
        }

        this.suiteToRunId.set(suiteKey, suiteRecord.id);

        // Insert test cases for this suite
        const testCases = this.testCases.get(suiteKey) || [];
        for (const testCaseData of testCases) {
          const { data: testRecord, error: testError } = await (this.supabase as any)
            .from('test_cases')
            .insert({
              suite_id: suiteRecord.id,
              test_name: testCaseData.testName,
              status: testCaseData.status,
              duration_ms: testCaseData.durationMs,
              error_message: testCaseData.errorMessage,
              error_stack: testCaseData.errorStack,
              retry_count: testCaseData.retryCount,
              browser: testCaseData.browser,
              project_name: testCaseData.projectName,
              tags: testCaseData.tags,
              metadata: testCaseData.metadata,
            })
            .select()
            .single();

          if (testError) {
            console.error(
              `[DatabaseReporter] Failed to insert test case ${testCaseData.testName}:`,
              testError
            );
            continue;
          }

          // Insert artifacts (screenshots, videos, traces)
          if (testCaseData.metadata.attachments) {
            for (const attachment of testCaseData.metadata.attachments) {
              if (attachment.path) {
                await (this.supabase as any).from('test_artifacts').insert({
                  test_case_id: testRecord.id,
                  artifact_type: this.getArtifactType(attachment.name),
                  file_path: attachment.path,
                  file_size_bytes: 0, // Could read file size if needed
                });
              }
            }
          }
        }
      }

      // Update flakiness scores
      await this.updateFlakinessScores();

      console.log(`[DatabaseReporter] ✅ Test results saved. Run ID: ${this.runData.runId}`);
    } catch (error) {
      console.error('[DatabaseReporter] Failed to save test results:', error);
    }
  }

  private getSuiteKey(suite: Suite): string {
    // Use file path as key if available, otherwise use title
    const filePath = suite.allTests()[0]?.location.file;
    return filePath || suite.title || 'unknown';
  }

  private getArtifactType(name: string): string {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('screenshot')) return 'screenshot';
    if (lowerName.includes('video')) return 'video';
    if (lowerName.includes('trace')) return 'trace';
    if (lowerName.includes('har')) return 'har';
    if (lowerName.includes('console')) return 'console';
    if (lowerName.includes('network')) return 'network';
    return 'other';
  }

  private async updateFlakinessScores() {
    try {
      // Get all unique test names with their file paths from this run
      const testNameMap = new Map<string, { filePath: string; passed: boolean }[]>();

      for (const [suiteKey, testCases] of this.testCases.entries()) {
        const suiteData = this.suites.get(suiteKey);
        if (!suiteData) continue;

        for (const testCase of testCases) {
          const key = `${testCase.testName}::${suiteData.filePath}`;
          if (!testNameMap.has(key)) {
            testNameMap.set(key, []);
          }
          testNameMap.get(key)!.push({
            filePath: suiteData.filePath,
            passed: testCase.status === 'passed',
          });
        }
      }

      // Update flakiness scores for each test
      for (const [testKey, results] of testNameMap.entries()) {
        const parts = testKey.split('::');
        const testName = parts[0] ?? '';
        const filePath = parts[1] ?? '';
        const passedCount = results.filter((r) => r.passed).length;
        const totalCount = results.length;

        // Get existing flakiness record (cast to any since test_flakiness may not be in generated types)
        const { data: existing } = await (this.supabase as any)
          .from('test_flakiness')
          .select('*')
          .eq('test_name', testName)
          .eq('file_path', filePath)
          .single();

        const newTotalRuns = (existing?.total_runs || 0) + totalCount;
        const newPassedRuns = (existing?.passed_runs || 0) + passedCount;
        const newFailedRuns = (existing?.failed_runs || 0) + (totalCount - passedCount);

        // Calculate flakiness score: higher score = more flaky
        // Score is based on inconsistency (variance in pass/fail)
        const passRate = newTotalRuns > 0 ? newPassedRuns / newTotalRuns : 0;
        // Flakiness is highest when pass rate is around 0.5 (inconsistent)
        // Lower when pass rate is near 0 or 1 (consistent)
        // Formula: 1 - (distance from 0.5) * 2, clamped to 0-1
        const distanceFromCenter = Math.abs(0.5 - passRate);
        const flakinessScore = passRate > 0 && passRate < 1 ? 1 - distanceFromCenter * 2 : 0;

        const updateData = {
          total_runs: newTotalRuns,
          passed_runs: newPassedRuns,
          failed_runs: newFailedRuns,
          flakiness_score: flakinessScore,
          last_passed_at:
            passedCount > 0 ? new Date().toISOString() : existing?.last_passed_at,
          last_failed_at:
            totalCount - passedCount > 0
              ? new Date().toISOString()
              : existing?.last_failed_at,
          updated_at: new Date().toISOString(),
        };

        if (existing) {
          await (this.supabase as any)
            .from('test_flakiness')
            .update(updateData)
            .eq('id', existing.id);
        } else {
          await (this.supabase as any).from('test_flakiness').insert({
            test_name: testName,
            file_path: filePath,
            ...updateData,
          });
        }
      }
    } catch (error) {
      console.error('[DatabaseReporter] Failed to update flakiness scores:', error);
    }
  }
}

