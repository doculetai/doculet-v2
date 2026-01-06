'use client'

/**
 * Admin Test Dashboard Client Component
 *
 * Displays test run history, statistics, and flakiness tracking
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Button } from '@/interface/components/ui'
import { Play, CheckCircle2, XCircle, Clock, TrendingUp, AlertTriangle } from 'lucide-react'

interface TestStats {
  totalRuns: number
  passedRuns: number
  failedRuns: number
  passRate: number
  avgDurationMs: number
  flakyTestsCount: number
  recentRunsCount: number
}

interface TestRun {
  id: string
  run_id: string
  status: string
  total_tests: number
  passed: number
  failed: number
  skipped: number
  duration_ms: number
  started_at: string
  environment: string
  branch?: string
}

interface FlakyTest {
  id: string
  test_name: string
  file_path: string
  total_runs: number
  passed_runs: number
  failed_runs: number
  flakiness_score: number
  last_failed_at?: string
  last_passed_at?: string
}

interface TestsDashboardClientProps {
  initialStats: TestStats
}

export function TestsDashboardClient({ initialStats }: TestsDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<'runs' | 'flakiness' | 'analytics'>('runs')

  const { data: runs, isLoading: runsLoading } = useQuery({
    queryKey: ['test-runs'],
    queryFn: async () => {
      const res = await fetch('/api/v2/admin/tests/runs?limit=50')
      const json = await res.json()
      return json.data?.items as TestRun[]
    },
  })

  const { data: flakiness, isLoading: flakinessLoading } = useQuery({
    queryKey: ['test-flakiness'],
    queryFn: async () => {
      const res = await fetch('/api/v2/admin/tests/flakiness?limit=20')
      const json = await res.json()
      return json.data?.data as FlakyTest[]
    },
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed':
        return 'bg-success/10 text-success border-success/20'
      case 'failed':
        return 'bg-danger/10 text-danger border-danger/20'
      case 'skipped':
        return 'bg-warning/10 text-warning border-warning/20'
      default:
        return 'bg-surface-tertiary text-fg-muted border-border-light'
    }
  }

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
    return `${(ms / 60000).toFixed(1)}m`
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Test <span className="text-brand">Dashboard</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              View test results, history, and analytics
            </p>
          </div>
          <Button variant="primary" size="lg">
            <Play className="w-4 h-4 mr-2" />
            Run Tests
          </Button>
        </div>
      </section>

      {/* Stats Overview */}
      <section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface rounded-xl border border-border-light shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Total Runs</p>
                <p className="text-heading-lg text-fg mt-1">{initialStats.totalRuns}</p>
              </div>
              <Play className="w-8 h-8 text-brand" />
            </div>
          </div>
          <div className="bg-surface rounded-xl border border-border-light shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Pass Rate</p>
                <p className="text-heading-lg text-fg mt-1">
                  {Math.round(initialStats.passRate)}%
                </p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
          </div>
          <div className="bg-surface rounded-xl border border-border-light shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Avg Duration</p>
                <p className="text-heading-lg text-fg mt-1">
                  {formatDuration(initialStats.avgDurationMs)}
                </p>
              </div>
              <Clock className="w-8 h-8 text-gold" />
            </div>
          </div>
          <div className="bg-surface rounded-xl border border-border-light shadow-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-fg-muted">Flaky Tests</p>
                <p className="text-heading-lg text-fg mt-1">
                  {initialStats.flakyTestsCount}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-warning" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section>
        <div className="bg-surface rounded-xl border border-border-light shadow-card">
          {/* Tabs */}
          <div className="border-b border-border-light">
            <div className="flex gap-1 p-2">
              <button
                onClick={() => setActiveTab('runs')}
                className={`px-4 py-2 rounded-lg text-body-md font-medium transition-colors ${
                  activeTab === 'runs'
                    ? 'bg-brand/10 text-brand'
                    : 'text-fg-muted hover:text-fg hover:bg-surface-secondary'
                }`}
              >
                Test Runs
              </button>
              <button
                onClick={() => setActiveTab('flakiness')}
                className={`px-4 py-2 rounded-lg text-body-md font-medium transition-colors ${
                  activeTab === 'flakiness'
                    ? 'bg-brand/10 text-brand'
                    : 'text-fg-muted hover:text-fg hover:bg-surface-secondary'
                }`}
              >
                Flakiness
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`px-4 py-2 rounded-lg text-body-md font-medium transition-colors ${
                  activeTab === 'analytics'
                    ? 'bg-brand/10 text-brand'
                    : 'text-fg-muted hover:text-fg hover:bg-surface-secondary'
                }`}
              >
                Analytics
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'runs' && (
              <div className="space-y-4">
                {runsLoading ? (
                  <div className="text-center py-12">
                    <p className="text-fg-muted">Loading test runs...</p>
                  </div>
                ) : runs && runs.length > 0 ? (
                  <div className="space-y-2">
                    {runs.map((run) => (
                      <Link
                        key={run.id}
                        href={`/admin/tests/${run.run_id}`}
                        className="block p-4 bg-surface-secondary rounded-lg border border-border-light hover:bg-surface-tertiary transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <span
                              className={`px-3 py-1 rounded-full text-label-sm font-medium border ${getStatusColor(
                                run.status
                              )}`}
                            >
                              {run.status}
                            </span>
                            <div>
                              <p className="text-body-md font-medium text-fg">
                                Run {run.run_id.slice(-8)}
                              </p>
                              <p className="text-body-sm text-fg-muted">
                                {new Date(run.started_at).toLocaleString()}
                              </p>
                            </div>
                            {run.branch && (
                              <span className="px-2 py-1 bg-surface-tertiary rounded text-label-sm text-fg-muted">
                                {run.branch}
                              </span>
                            )}
                            <span className="px-2 py-1 bg-surface-tertiary rounded text-label-sm text-fg-muted">
                              {run.environment}
                            </span>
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
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-fg-muted">No test runs found</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'flakiness' && (
              <div className="space-y-4">
                {flakinessLoading ? (
                  <div className="text-center py-12">
                    <p className="text-fg-muted">Loading flakiness data...</p>
                  </div>
                ) : flakiness && flakiness.length > 0 ? (
                  <div className="space-y-2">
                    {flakiness.map((test) => (
                      <div
                        key={test.id}
                        className="p-4 bg-surface-secondary rounded-lg border border-border-light"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="text-body-md font-medium text-fg">
                              {test.test_name}
                            </p>
                            <p className="text-body-sm text-fg-muted">{test.file_path}</p>
                          </div>
                          <div className="flex items-center gap-6">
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
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-fg-muted">No flaky tests found</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="text-center py-12">
                <p className="text-fg-muted">Analytics coming soon...</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

