'use client'

/**
 * Admin Fraud Analytics Page
 *
 * Fraud detection performance analytics:
 * - Rules triggered per day (chart)
 * - Detection rate by rule
 * - False positive tracking
 * - Score distribution histogram
 * - Recent high-risk detections
 */

import { useState, useEffect, useMemo } from 'react'
import {
  Button,
  Badge,
  DataTable,
  Card,
  CardHeader,
  CardContent,
  type ColumnDef,
} from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'

// ============================================================================
// Types
// ============================================================================

interface RuleTriggeredData {
  date: string
  ruleName: string
  count: number
}

interface DetectionRateData {
  ruleName: string
  totalTriggers: number
  truePositiveRate: number
  falsePositiveRate: number
}

interface ScoreDistribution {
  bucket: string
  count: number
  percentage: number
}

interface HighRiskDetection {
  id: string
  userId: string
  totalScore: number
  riskLevel: string
  createdAt: string
  requiresReview: boolean
}

interface AnalyticsData {
  rulesTriggeredPerDay: RuleTriggeredData[]
  detectionRates: DetectionRateData[]
  scoreDistribution: ScoreDistribution[]
  recentHighRisk: HighRiskDetection[]
  summary: {
    totalDetections: number
    totalHighRisk: number
    avgScore: number
    truePositiveRate: number
  }
}

// ============================================================================
// Configuration
// ============================================================================

const riskLevelConfig: Record<string, { label: string; variant: Intent }> = {
  low: { label: 'Low', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  high: { label: 'High', variant: 'danger' },
  critical: { label: 'Critical', variant: 'danger' },
}

// ============================================================================
// Page Component
// ============================================================================

export default function AdminFraudAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d')

  // Fetch analytics on mount and date range change
  useEffect(() => {
    fetchAnalytics()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange])

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch(`/api/v2/admin/fraud/analytics?range=${dateRange}`)
      if (!response.ok) {
        throw new Error('Failed to fetch analytics')
      }

      const data = await response.json()
      setAnalytics(data.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics')
    } finally {
      setIsLoading(false)
    }
  }

  // Stats for summary grid
  const stats: StatItem[] = useMemo(() => {
    if (!analytics) {
      return [
        { label: 'Total Detections', value: '0', loading: true },
        { label: 'High Risk', value: '0', loading: true },
        { label: 'Avg Score', value: '0', loading: true },
        { label: 'True Positive Rate', value: '0%', loading: true },
      ]
    }
    return [
      {
        label: 'Total Detections',
        value: analytics.summary.totalDetections.toLocaleString(),
        icon: <DetectionIcon className="w-5 h-5" />,
      },
      {
        label: 'High Risk',
        value: analytics.summary.totalHighRisk.toLocaleString(),
        icon: <AlertIcon className="w-5 h-5" />,
      },
      {
        label: 'Avg Score',
        value: analytics.summary.avgScore.toFixed(1),
        icon: <ChartIcon className="w-5 h-5" />,
      },
      {
        label: 'True Positive Rate',
        value: `${analytics.summary.truePositiveRate.toFixed(1)}%`,
        icon: <CheckIcon className="w-5 h-5" />,
        change: analytics.summary.truePositiveRate >= 80
          ? { value: analytics.summary.truePositiveRate, type: 'increase' as const }
          : { value: 100 - analytics.summary.truePositiveRate, type: 'decrease' as const },
      },
    ]
  }, [analytics])

  // Detection rate table columns
  const detectionRateColumns: ColumnDef<DetectionRateData>[] = [
    {
      id: 'ruleName',
      header: 'Rule',
      cell: ({ row }) => (
        <span className="text-label-sm text-fg font-medium">
          {formatRuleName(row.ruleName)}
        </span>
      ),
      sortable: true,
    },
    {
      id: 'totalTriggers',
      header: 'Triggers',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg">{row.totalTriggers.toLocaleString()}</span>
      ),
      sortable: true,
    },
    {
      id: 'truePositiveRate',
      header: 'True Positive %',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-surface-tertiary rounded-full overflow-hidden max-w-[100px]">
            <div
              className="h-full bg-success rounded-full"
              style={{ width: `${row.truePositiveRate}%` }}
            />
          </div>
          <span className="text-body-sm text-success">{row.truePositiveRate.toFixed(1)}%</span>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'falsePositiveRate',
      header: 'False Positive %',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-surface-tertiary rounded-full overflow-hidden max-w-[100px]">
            <div
              className="h-full bg-warning rounded-full"
              style={{ width: `${row.falsePositiveRate}%` }}
            />
          </div>
          <span className="text-body-sm text-warning">{row.falsePositiveRate.toFixed(1)}%</span>
        </div>
      ),
      sortable: true,
    },
  ]

  // High risk detections table columns
  const highRiskColumns: ColumnDef<HighRiskDetection>[] = [
    {
      id: 'id',
      header: 'Detection ID',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg font-mono">
          {row.id.slice(0, 8)}...
        </span>
      ),
    },
    {
      id: 'totalScore',
      header: 'Score',
      cell: ({ row }) => (
        <span className="text-label-sm text-fg font-medium">{row.totalScore.toFixed(1)}</span>
      ),
      sortable: true,
    },
    {
      id: 'riskLevel',
      header: 'Risk Level',
      cell: ({ row }) => {
        const config = riskLevelConfig[row.riskLevel]
        if (!config) {
          return <Badge variant="secondary" size="sm">Unknown</Badge>
        }
        return (
          <Badge variant={config.variant} size="sm">
            {config.label}
          </Badge>
        )
      },
      sortable: true,
    },
    {
      id: 'requiresReview',
      header: 'Status',
      cell: ({ row }) => (
        <Badge
          variant={row.requiresReview ? 'warning' : 'success'}
          size="sm"
          dot
          pulse={row.requiresReview}
        >
          {row.requiresReview ? 'Pending Review' : 'Reviewed'}
        </Badge>
      ),
    },
    {
      id: 'createdAt',
      header: 'Detected',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">
          {formatRelativeTime(new Date(row.createdAt))}
        </span>
      ),
      sortable: true,
    },
  ]

  // Error state
  if (error && !isLoading) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load analytics</h3>
        <p className="text-body-md text-fg-muted mb-6">{error}</p>
        <Button variant="secondary" onClick={fetchAnalytics}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Fraud <span className="text-brand">Analytics</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Monitor fraud detection performance and trends
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-surface-tertiary rounded-lg p-1">
              {(['7d', '30d', '90d'] as const).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setDateRange(range)}
                  className={`px-3 py-1.5 text-label-sm rounded-md transition-colors ${
                    dateRange === range
                      ? 'bg-surface text-fg shadow-sm'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : '90 Days'}
                </button>
              ))}
            </div>
            <Button variant="secondary" onClick={fetchAnalytics} disabled={isLoading}>
              <RefreshIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Summary */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid
          stats={stats}
          columns={4}
        />
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-up" style={{ animationDelay: '100ms' }}>
        {/* Score Distribution */}
        <Card>
          <CardHeader
            title="Score Distribution"
            description="Distribution of fraud scores across all detections"
          />
          <CardContent>
            {isLoading ? (
              <div className="h-48 flex items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : analytics?.scoreDistribution ? (
              <div className="space-y-3">
                {analytics.scoreDistribution.map((bucket) => (
                  <div key={bucket.bucket} className="flex items-center gap-4">
                    <span className="text-body-sm text-fg-muted w-16">{bucket.bucket}</span>
                    <div className="flex-1 h-6 bg-surface-tertiary rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          bucket.bucket === '81-100'
                            ? 'bg-error'
                            : bucket.bucket === '61-80'
                              ? 'bg-warning'
                              : bucket.bucket === '41-60'
                                ? 'bg-info'
                                : 'bg-success'
                        }`}
                        style={{ width: `${bucket.percentage}%`, minWidth: bucket.count > 0 ? '4px' : '0' }}
                      />
                    </div>
                    <span className="text-body-sm text-fg w-16 text-right">
                      {bucket.count} ({bucket.percentage.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-fg-muted">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rules Triggered Chart */}
        <Card>
          <CardHeader
            title="Rules Triggered Over Time"
            description="Daily rule trigger counts for the selected period"
          />
          <CardContent>
            {isLoading ? (
              <div className="h-48 flex items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : analytics?.rulesTriggeredPerDay?.length ? (
              <div className="h-48 overflow-x-auto">
                <RulesTrendChart data={analytics.rulesTriggeredPerDay} />
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-fg-muted">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Detection Rates Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <Card>
          <CardHeader
            title="Detection Rate by Rule"
            description="Performance metrics for each fraud detection rule"
          />
          <CardContent>
            <DataTable
              data={analytics?.detectionRates ?? []}
              columns={detectionRateColumns}
              getRowId={(row) => row.ruleName}
              hoverable
              compact
              isLoading={isLoading}
              emptyMessage="No detection data available"
            />
          </CardContent>
        </Card>
      </section>

      {/* Recent High Risk Detections */}
      <section className="animate-fade-up" style={{ animationDelay: '200ms' }}>
        <Card>
          <CardHeader
            title="Recent High-Risk Detections"
            description="Latest detections with high or critical risk levels"
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.location.href = '/admin/fraud'}
              >
                View All
              </Button>
            }
          />
          <CardContent>
            <DataTable
              data={analytics?.recentHighRisk ?? []}
              columns={highRiskColumns}
              getRowId={(row) => row.id}
              hoverable
              compact
              isLoading={isLoading}
              emptyMessage="No high-risk detections found"
              emptyIcon={<ShieldIcon className="w-12 h-12" />}
            />
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

// ============================================================================
// Sub-Components
// ============================================================================

function RulesTrendChart({ data }: { data: RuleTriggeredData[] }) {
  // Group by date
  const dateGroups = data.reduce((acc, item) => {
    if (!acc[item.date]) {
      acc[item.date] = { total: 0, rules: {} }
    }
    const group = acc[item.date]
    if (group) {
      group.total += item.count
      group.rules[item.ruleName] = item.count
    }
    return acc
  }, {} as Record<string, { total: number; rules: Record<string, number> }>)

  const dates = Object.keys(dateGroups).sort()
  const maxValue = Math.max(...dates.map((d) => {
    const group = dateGroups[d]
    return group?.total ?? 0
  }), 1)

  if (dates.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-fg-muted">
        No data available
      </div>
    )
  }

  return (
    <div className="flex items-end gap-1 h-full pb-6 pt-2">
      {dates.slice(-14).map((date) => {
        const group = dateGroups[date]
        if (!group) return null
        const { total } = group
        const height = maxValue > 0 ? (total / maxValue) * 100 : 0
        const formattedDate = new Date(date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })

        return (
          <div
            key={date}
            className="flex-1 min-w-[20px] flex flex-col items-center gap-1"
          >
            <div
              className="w-full bg-brand rounded-t-sm transition-all duration-300 hover:bg-brand/80 cursor-pointer"
              style={{ height: `${Math.max(height, 4)}%` }}
              title={`${formattedDate}: ${total} triggers`}
            />
            <span className="text-[10px] text-fg-muted -rotate-45 origin-left whitespace-nowrap">
              {formattedDate}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function LoadingSpinner() {
  return (
    <svg className="animate-spin h-8 w-8 text-brand" viewBox="0 0 24 24">
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        fill="none"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRuleName(name: string): string {
  return name
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

// ============================================================================
// Icons
// ============================================================================

function DetectionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
    </svg>
  )
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function ChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}
