'use client'

/**
 * Test Run Detail Page
 *
 * Shows detailed information about a specific test run
 */

import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react'
import { Button } from '@/interface/components/ui'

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
  completed_at?: string
  environment: string
  branch?: string
  commit_sha?: string
}

interface TestSuite {
  id: string
  suite_name: string
  file_path: string
  status: string
  total_tests: number
  passed: number
  failed: number
  skipped: number
  duration_ms: number
  test_cases: TestCase[]
}

interface TestCase {
  id: string
  test_name: string
  status: string
  duration_ms: number
  error_message?: string
  error_stack?: string
  retry_count: number
  browser?: string
  project_name?: string
  tags: string[]
  artifacts: TestArtifact[]
}

interface TestArtifact {
  id: string
  artifact_type: string
  file_path: string
  storage_url?: string
}

export default function TestRunDetailPage() {
  const params = useParams()
  const runId = params.runId as string

  const { data, isLoading } = useQuery({
    queryKey: ['test-run', runId],
    queryFn: async () => {
      const res = await fetch(`/api/v2/admin/tests/runs/${runId}`)
      const json = await res.json()
      return json.data as { run: TestRun; suites: TestSuite[] }
    },
  })

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
    return `${(ms / 60000).toFixed(1)}m`
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed':
        return <CheckCircle2 className="w-5 h-5 text-success" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-danger" />
      default:
        return <AlertCircle className="w-5 h-5 text-warning" />
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="text-center py-12">
          <p className="text-fg-muted">Loading test run details...</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="space-y-8">
        <div className="text-center py-12">
          <p className="text-fg-muted">Test run not found</p>
          <Link href="/admin/tests">
            <Button variant="secondary" className="mt-4">
              Back to Tests
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const { run, suites } = data

  return (
    <div className="space-y-8">
      {/* Header */}
      <section>
        <div className="flex items-center gap-4 mb-4">
          <Link href="/admin/tests">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        </div>
        <h1 className="text-heading-xl text-fg">
          Test Run: <span className="text-brand">{run.run_id.slice(-12)}</span>
        </h1>
        <p className="text-body-md text-fg-muted mt-1">
          {new Date(run.started_at).toLocaleString()}
        </p>
      </section>

      {/* Run Summary */}
      <section>
        <div className="bg-surface rounded-xl border border-border-light shadow-card p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-body-sm text-fg-muted">Status</p>
              <div className="flex items-center gap-2 mt-1">
                {getStatusIcon(run.status)}
                <span className="text-heading-md font-medium text-fg capitalize">
                  {run.status}
                </span>
              </div>
            </div>
            <div>
              <p className="text-body-sm text-fg-muted">Total Tests</p>
              <p className="text-heading-lg text-fg mt-1">{run.total_tests}</p>
            </div>
            <div>
              <p className="text-body-sm text-fg-muted">Passed</p>
              <p className="text-heading-lg text-success mt-1">{run.passed}</p>
            </div>
            <div>
              <p className="text-body-sm text-fg-muted">Failed</p>
              <p className="text-heading-lg text-danger mt-1">{run.failed}</p>
            </div>
            <div>
              <p className="text-body-sm text-fg-muted">Duration</p>
              <p className="text-heading-md text-fg mt-1">
                {formatDuration(run.duration_ms)}
              </p>
            </div>
            <div>
              <p className="text-body-sm text-fg-muted">Environment</p>
              <p className="text-heading-md text-fg mt-1 capitalize">{run.environment}</p>
            </div>
            {run.branch && (
              <div>
                <p className="text-body-sm text-fg-muted">Branch</p>
                <p className="text-heading-md text-fg mt-1">{run.branch}</p>
              </div>
            )}
            {run.commit_sha && (
              <div>
                <p className="text-body-sm text-fg-muted">Commit</p>
                <p className="text-heading-md text-fg mt-1 font-mono text-sm">
                  {run.commit_sha.slice(0, 7)}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Test Suites */}
      <section>
        <h2 className="text-heading-md text-fg mb-4">Test Suites</h2>
        <div className="space-y-4">
          {suites.map((suite) => (
            <div
              key={suite.id}
              className="bg-surface rounded-xl border border-border-light shadow-card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-heading-md font-medium text-fg">{suite.suite_name}</h3>
                  <p className="text-body-sm text-fg-muted mt-1">{suite.file_path}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-body-sm text-fg-muted">Status</p>
                    <div className="flex items-center gap-1 mt-1">
                      {getStatusIcon(suite.status)}
                      <span className="text-body-md font-medium capitalize">
                        {suite.status}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-body-sm text-fg-muted">Duration</p>
                    <p className="text-body-md font-medium">{formatDuration(suite.duration_ms)}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {suite.test_cases.map((test) => (
                  <div
                    key={test.id}
                    className="p-4 bg-surface-secondary rounded-lg border border-border-light"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(test.status)}
                          <p className="text-body-md font-medium text-fg">{test.test_name}</p>
                          {test.retry_count > 0 && (
                            <span className="px-2 py-0.5 bg-warning/10 text-warning rounded text-label-sm">
                              Retried {test.retry_count}x
                            </span>
                          )}
                        </div>
                        {test.error_message && (
                          <div className="mt-2 p-3 bg-danger/10 border border-danger/20 rounded">
                            <p className="text-body-sm text-danger font-medium">Error:</p>
                            <p className="text-body-sm text-danger mt-1">{test.error_message}</p>
                          </div>
                        )}
                        {test.artifacts && test.artifacts.length > 0 && (
                          <div className="mt-2 flex gap-2">
                            {test.artifacts.map((artifact) => (
                              <a
                                key={artifact.id}
                                href={artifact.storage_url || artifact.file_path}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 bg-surface-tertiary rounded text-label-sm text-fg-muted hover:text-fg"
                              >
                                {artifact.artifact_type}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-body-sm text-fg-muted">Duration</p>
                        <p className="text-body-md font-medium">{formatDuration(test.duration_ms)}</p>
                        {test.browser && (
                          <p className="text-body-sm text-fg-muted mt-1">{test.browser}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

