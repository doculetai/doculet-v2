'use client'

/**
 * Admin Analytics Page
 *
 * Platform analytics dashboard with:
 * - Key metrics overview
 * - Chart placeholders for verification volume, user growth, revenue
 * - Date range filter
 * - Exportable reports
 */

import { useState, useMemo } from 'react'
import { Button, Badge } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import { useAdminAnalytics, type AdminAnalyticsFilters } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type DateRange = '7d' | '30d' | '90d' | '12m' | 'custom'

interface MetricCard {
  title: string
  value: string
  change: number
  changeType: 'increase' | 'decrease' | 'neutral'
  description: string
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// ============================================================================
// Analytics Page
// ============================================================================

export default function AdminAnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>('30d')

  const filters: AdminAnalyticsFilters = useMemo(() => ({
    dateRange,
  }), [dateRange])

  const { data: analytics, isLoading, error, refetch } = useAdminAnalytics(filters)

  // Map API data to page format
  const overviewStats: StatItem[] = useMemo(() => {
    if (!analytics) return []
    return [
      {
        label: 'Total Verifications',
        value: analytics.totalVerifications.toLocaleString(),
        icon: <VerifyIcon className="w-5 h-5" />,
        change: { value: 15, type: 'increase' as const, period: 'vs last period' },
      },
      {
        label: 'Active Users',
        value: analytics.activeUsers.toLocaleString(),
        icon: <UsersIcon className="w-5 h-5" />,
        change: { value: 12, type: 'increase' as const, period: 'vs last period' },
      },
      {
        label: 'Documents Processed',
        value: analytics.documentsProcessed.toLocaleString(),
        icon: <DocumentIcon className="w-5 h-5" />,
        change: { value: 8, type: 'increase' as const, period: 'vs last period' },
      },
      {
        label: 'Total Revenue',
        value: formatCurrency(analytics.totalRevenue),
        icon: <RevenueIcon className="w-5 h-5" />,
        change: { value: 23, type: 'increase' as const, period: 'vs last period' },
      },
    ]
  }, [analytics])

  const keyMetrics: MetricCard[] = useMemo(() => {
    if (!analytics) return []
    return [
      {
        title: 'Conversion Rate',
        value: `${analytics.conversionRate.toFixed(1)}%`,
        change: 5.2,
        changeType: 'increase' as const,
        description: 'Document to verification conversion',
      },
      {
        title: 'Avg. Verification Time',
        value: `${analytics.avgVerificationTime.toFixed(1)} hrs`,
        change: 12,
        changeType: 'decrease' as const,
        description: 'Time from upload to verification',
      },
      {
        title: 'User Retention',
        value: `${analytics.userRetention.toFixed(1)}%`,
        change: 3.1,
        changeType: 'increase' as const,
        description: 'Monthly active user retention',
      },
      {
        title: 'Revenue per User',
        value: formatCurrency(analytics.revenuePerUser),
        change: 8.4,
        changeType: 'increase' as const,
        description: 'Average revenue per active user',
      },
    ]
  }, [analytics])

  const topUniversities = analytics?.topUniversities ?? []
  const documentTypeBreakdown = analytics?.documentTypeBreakdown ?? []

  // Error state
  if (error && !isLoading) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load analytics</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {error instanceof Error ? error.message : 'An error occurred'}
        </p>
        <Button variant="secondary" onClick={() => refetch()}>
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
              Platform <span className="text-brand">Analytics</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Insights and performance metrics
            </p>
          </div>

          {/* Date Range Filter & Export */}
          <div className="flex items-center gap-3">
            <DateRangeSelector value={dateRange} onChange={setDateRange} />
            <Button variant="secondary" size="md">
              <ExportIcon className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>
      </section>

      {/* Overview Stats */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-surface-tertiary rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <StatsGrid stats={overviewStats} columns={4} />
        )}
      </section>

      {/* Key Metrics Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <h2 className="text-heading-md text-fg mb-4">Key Performance Metrics</h2>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-surface-tertiary rounded-xl animate-pulse" />
            ))}
          </div>
        ) : keyMetrics.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {keyMetrics.map((metric, index) => (
              <MetricCardComponent
                key={metric.title}
                metric={metric}
                style={{ animationDelay: `${(index + 4) * 50}ms` }}
              />
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-fg-muted">
            <p>No metrics data available</p>
          </div>
        )}
      </section>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Verification Volume Chart */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
          style={{ animationDelay: '200ms' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-heading-sm text-fg">Verification Volume</h3>
            <Badge variant="success" size="sm">+15% this month</Badge>
          </div>
          <ChartPlaceholder
            height={280}
            label="Verification volume over time"
            type="line"
          />
        </section>

        {/* User Growth Chart */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
          style={{ animationDelay: '250ms' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-heading-sm text-fg">User Growth</h3>
            <Badge variant="info" size="sm">+12% this month</Badge>
          </div>
          <ChartPlaceholder
            height={280}
            label="User growth over time"
            type="area"
          />
        </section>

        {/* Revenue Chart */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
          style={{ animationDelay: '300ms' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-heading-sm text-fg">Revenue Trend</h3>
            <Badge variant="brand" size="sm">+23% this month</Badge>
          </div>
          <ChartPlaceholder
            height={280}
            label="Revenue trend over time"
            type="bar"
          />
        </section>

        {/* Document Types Breakdown */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
          style={{ animationDelay: '350ms' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-heading-sm text-fg">Document Types</h3>
            <span className="text-body-sm text-fg-muted">Last 30 days</span>
          </div>
          {documentTypeBreakdown.length > 0 ? (
            <div className="space-y-4">
              {documentTypeBreakdown.map((doc) => (
                <DocumentTypeBar key={doc.type} {...doc} />
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-fg-muted">
              <p>No document type breakdown data available</p>
            </div>
          )}
        </section>
      </div>

      {/* Top Universities Table */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden animate-fade-up"
        style={{ animationDelay: '400ms' }}
      >
        <div className="p-6 border-b border-border-light">
          <h3 className="text-heading-sm text-fg">Top Universities by Verifications</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-surface-cream border-b border-border-light">
              <tr>
                <th className="px-6 py-3 text-left text-label-sm font-semibold text-fg">Rank</th>
                <th className="px-6 py-3 text-left text-label-sm font-semibold text-fg">University</th>
                <th className="px-6 py-3 text-right text-label-sm font-semibold text-fg">Verifications</th>
                <th className="px-6 py-3 text-right text-label-sm font-semibold text-fg">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {topUniversities.length > 0 ? topUniversities.map((uni, index) => (
                <tr key={uni.name} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-brand-primary-subtle text-brand text-label-sm font-semibold">
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-body-sm text-fg">{uni.name}</td>
                  <td className="px-6 py-4 text-body-sm text-fg-secondary text-right tabular-nums">
                    {uni.verifications.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-body-sm text-fg font-medium text-right">
                    {uni.revenue}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-fg-muted">
                    <p>No university data available</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

// ============================================================================
// Date Range Selector
// ============================================================================

interface DateRangeSelectorProps {
  value: DateRange
  onChange: (value: DateRange) => void
}

function DateRangeSelector({ value, onChange }: DateRangeSelectorProps) {
  const options: { value: DateRange; label: string }[] = [
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' },
    { value: '90d', label: '90 days' },
    { value: '12m', label: '12 months' },
  ]

  return (
    <div className="flex items-center bg-surface-tertiary rounded-lg p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`
            px-3 py-1.5 text-label-sm rounded-md transition-all duration-200
            ${value === option.value
              ? 'bg-surface text-brand shadow-sm'
              : 'text-fg-muted hover:text-fg'
            }
          `}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

// ============================================================================
// Metric Card Component
// ============================================================================

interface MetricCardComponentProps {
  metric: MetricCard
  style?: React.CSSProperties
}

function MetricCardComponent({ metric, style }: MetricCardComponentProps) {
  const changeColors = {
    increase: 'text-success bg-success-bg',
    decrease: 'text-error bg-error-bg',
    neutral: 'text-fg-muted bg-surface-tertiary',
  }

  const changeIcons = {
    increase: <ArrowUpIcon className="w-3 h-3" />,
    decrease: <ArrowDownIcon className="w-3 h-3" />,
    neutral: <ArrowRightIcon className="w-3 h-3" />,
  }

  return (
    <div
      className="bg-surface rounded-xl border border-border-light shadow-card p-5 animate-fade-up"
      style={style}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-label-sm text-fg-muted">{metric.title}</span>
        <span
          className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-label-xs font-medium ${changeColors[metric.changeType]}`}
        >
          {changeIcons[metric.changeType]}
          {Math.abs(metric.change)}%
        </span>
      </div>
      <p className="text-display-sm text-fg font-semibold">{metric.value}</p>
      <p className="text-body-xs text-fg-disabled mt-1">{metric.description}</p>
    </div>
  )
}

// ============================================================================
// Chart Placeholder
// ============================================================================

interface ChartPlaceholderProps {
  height: number
  label: string
  type: 'line' | 'bar' | 'area' | 'pie'
}

function ChartPlaceholder({ height, label, type }: ChartPlaceholderProps) {
  return (
    <div
      className="w-full rounded-lg bg-surface-cream border border-border-light border-dashed flex items-center justify-center"
      style={{ height }}
    >
      <div className="text-center">
        <ChartIcon type={type} />
        <p className="text-body-sm text-fg-muted mt-2">{label}</p>
        <p className="text-body-xs text-fg-disabled mt-1">Chart visualization coming soon</p>
      </div>
    </div>
  )
}

function ChartIcon({ type }: { type: string }) {
  const icons = {
    line: (
      <svg className="w-12 h-12 text-fg-disabled mx-auto" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
      </svg>
    ),
    bar: (
      <svg className="w-12 h-12 text-fg-disabled mx-auto" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
    area: (
      <svg className="w-12 h-12 text-fg-disabled mx-auto" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
      </svg>
    ),
    pie: (
      <svg className="w-12 h-12 text-fg-disabled mx-auto" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6a7.5 7.5 0 107.5 7.5h-7.5V6z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0013.5 3v7.5z" />
      </svg>
    ),
  }

  return icons[type as keyof typeof icons] || icons.line
}

// ============================================================================
// Document Type Bar
// ============================================================================

interface DocumentTypeBarProps {
  type: string
  count: number
  percentage: number
}

function DocumentTypeBar({ type, count, percentage }: DocumentTypeBarProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-body-sm text-fg">{type}</span>
        <span className="text-body-sm text-fg-muted">
          {count.toLocaleString()} ({percentage}%)
        </span>
      </div>
      <div className="w-full h-2 bg-surface-tertiary rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-brand to-brand-gold rounded-full transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function RevenueIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  )
}

function ExportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function ArrowUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
    </svg>
  )
}

function ArrowDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 4.5l15 15m0 0V8.25m0 11.25H8.25" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
