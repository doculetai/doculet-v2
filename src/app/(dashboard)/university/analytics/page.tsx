'use client'

/**
 * University Analytics Dashboard
 *
 * Comprehensive analytics for university admissions with:
 * - Key metrics overview (applications, verifications, students)
 * - Applications by status breakdown
 * - Applications over time chart
 * - Top programs by application count
 * - Student demographics
 */

import { useState } from 'react'
import { Button, Badge } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import {
  useUniversityAnalytics,
  type AnalyticsFilters,
} from '@/lib/react-query/hooks/index'

// ============================================================================
// Types
// ============================================================================

type DateRange = '7d' | '30d' | '90d' | '12m'

// ============================================================================
// Loading Skeleton Components
// ============================================================================

function ChartSkeleton({ height }: { height: number }) {
  return (
    <div
      className="w-full bg-surface-tertiary rounded-lg animate-pulse"
      style={{ height }}
    />
  )
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div
          key={i}
          className="bg-surface rounded-xl border border-border-light p-5 animate-pulse"
        >
          <div className="h-4 w-24 bg-surface-tertiary rounded mb-3" />
          <div className="h-8 w-20 bg-surface-tertiary rounded mb-2" />
          <div className="h-3 w-16 bg-surface-tertiary rounded" />
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Error State
// ============================================================================

function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <ExclamationIcon className="w-8 h-8 text-danger" />
      </div>
      <h3 className="text-heading-md text-fg mb-2">Failed to load analytics</h3>
      <p className="text-body-md text-fg-muted mb-6">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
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
    <div
      className="flex items-center bg-surface-tertiary rounded-lg p-1"
      role="tablist"
      aria-label="Date range filter"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={`
            px-3 py-1.5 text-label-sm rounded-md transition-all duration-200
            ${
              value === option.value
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
// Status Breakdown Chart
// ============================================================================

interface StatusBreakdownProps {
  data: { status: string; count: number; percentage: number }[]
}

function StatusBreakdown({ data }: StatusBreakdownProps) {
  const statusColors: Record<string, string> = {
    pending: 'bg-warning',
    under_review: 'bg-info',
    approved: 'bg-success',
    rejected: 'bg-error',
  }

  const statusLabels: Record<string, string> = {
    pending: 'Pending',
    under_review: 'Under Review',
    approved: 'Approved',
    rejected: 'Rejected',
  }

  return (
    <div className="space-y-4">
      {data.map((item) => (
        <div key={item.status}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-body-sm text-fg">
              {statusLabels[item.status] || item.status}
            </span>
            <span className="text-body-sm text-fg-muted tabular-nums">
              {item.count.toLocaleString()} ({item.percentage}%)
            </span>
          </div>
          <div className="w-full h-2 bg-surface-tertiary rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                statusColors[item.status] || 'bg-brand'
              }`}
              style={{ width: `${item.percentage}%` }}
              role="progressbar"
              aria-valuenow={item.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Applications Over Time Chart (Placeholder)
// ============================================================================

interface TimeSeriesChartProps {
  data: { date: string; applications: number; verifications: number }[]
}

function TimeSeriesChart({ data }: TimeSeriesChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-fg-muted">
        No data available
      </div>
    )
  }

  const maxValue = Math.max(
    ...data.flatMap((d) => [d.applications, d.verifications])
  )

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-brand" />
          <span className="text-body-xs text-fg-muted">Applications</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-success" />
          <span className="text-body-xs text-fg-muted">Verifications</span>
        </div>
      </div>

      {/* Chart */}
      <div className="h-48 flex items-end gap-1">
        {data.map((item, index) => (
          <div
            key={item.date}
            className="flex-1 flex flex-col items-center gap-1"
            style={{ animationDelay: `${index * 30}ms` }}
          >
            <div className="w-full flex gap-0.5 h-40 items-end">
              <div
                className="flex-1 bg-brand rounded-t transition-all duration-500"
                style={{
                  height: `${(item.applications / maxValue) * 100}%`,
                  minHeight: item.applications > 0 ? '4px' : '0',
                }}
                title={`${item.applications} applications`}
              />
              <div
                className="flex-1 bg-success rounded-t transition-all duration-500"
                style={{
                  height: `${(item.verifications / maxValue) * 100}%`,
                  minHeight: item.verifications > 0 ? '4px' : '0',
                }}
                title={`${item.verifications} verifications`}
              />
            </div>
            <span className="text-body-xs text-fg-placeholder truncate w-full text-center">
              {formatDateLabel(item.date)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// ============================================================================
// Top Programs Table
// ============================================================================

interface TopProgramsProps {
  data: {
    id: string
    name: string
    code: string
    applications: number
    change: number
  }[]
}

function TopPrograms({ data }: TopProgramsProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full" role="table">
        <thead>
          <tr className="border-b border-border-light">
            <th className="px-4 py-3 text-left text-label-sm font-semibold text-fg">
              Program
            </th>
            <th className="px-4 py-3 text-right text-label-sm font-semibold text-fg">
              Applications
            </th>
            <th className="px-4 py-3 text-right text-label-sm font-semibold text-fg">
              Change
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-light">
          {data.map((program, index) => (
            <tr
              key={program.id}
              className="hover:bg-surface-hover transition-colors animate-fade-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <td className="px-4 py-3">
                <div>
                  <span className="text-body-sm text-fg font-medium">
                    {program.name}
                  </span>
                  <span className="text-body-xs text-fg-muted ml-2">
                    ({program.code})
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 text-right text-body-sm text-fg tabular-nums">
                {program.applications.toLocaleString()}
              </td>
              <td className="px-4 py-3 text-right">
                <ChangeIndicator value={program.change} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ============================================================================
// Demographics Chart
// ============================================================================

interface DemographicsProps {
  data: {
    category: string
    segments: { label: string; value: number; percentage: number }[]
  }[]
}

function Demographics({ data }: DemographicsProps) {
  const colors = [
    'bg-brand',
    'bg-success',
    'bg-info',
    'bg-warning',
    'bg-error',
    'bg-brand-gold',
  ]

  return (
    <div className="space-y-6">
      {data.map((category) => (
        <div key={category.category}>
          <h4 className="text-label-sm text-fg-muted mb-3">{category.category}</h4>
          <div className="space-y-2">
            {category.segments.map((segment, index) => (
              <div key={segment.label} className="flex items-center gap-3">
                <span
                  className={`w-3 h-3 rounded-full ${colors[index % colors.length]}`}
                />
                <span className="text-body-sm text-fg flex-1">
                  {segment.label}
                </span>
                <span className="text-body-sm text-fg-muted tabular-nums">
                  {segment.value.toLocaleString()}
                </span>
                <span className="text-body-xs text-fg-placeholder w-12 text-right">
                  {segment.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// Change Indicator
// ============================================================================

function ChangeIndicator({ value }: { value: number }) {
  const isPositive = value > 0
  const isNeutral = value === 0

  return (
    <span
      className={`
        inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-label-xs font-medium
        ${isPositive ? 'text-success bg-success-bg' : ''}
        ${!isPositive && !isNeutral ? 'text-error bg-error-bg' : ''}
        ${isNeutral ? 'text-fg-muted bg-surface-tertiary' : ''}
      `}
    >
      {isPositive && <ArrowUpIcon className="w-3 h-3" />}
      {!isPositive && !isNeutral && <ArrowDownIcon className="w-3 h-3" />}
      {isNeutral && <ArrowRightIcon className="w-3 h-3" />}
      {Math.abs(value)}%
    </span>
  )
}

// ============================================================================
// Analytics Page Component
// ============================================================================

export default function UniversityAnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>('30d')
  const filters: AnalyticsFilters = { dateRange }

  const { data: analytics, isLoading, error, refetch } = useUniversityAnalytics(filters)

  // Error state
  if (error && !isLoading) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'An error occurred'}
        onRetry={() => refetch()}
      />
    )
  }

  // Build stats for StatsGrid
  const stats: StatItem[] = analytics ? [
    {
      label: 'Total Applications',
      value: analytics.overview.totalApplications,
      icon: <ApplicationsIcon className="w-5 h-5" />,
      change: {
        value: analytics.overview.applicationsChange,
        type: analytics.overview.applicationsChange > 0 ? 'increase' : analytics.overview.applicationsChange < 0 ? 'decrease' : 'neutral',
        period: 'vs last period',
      },
    },
    {
      label: 'Verifications Completed',
      value: analytics.overview.verificationsCompleted,
      icon: <VerifiedIcon className="w-5 h-5" />,
      change: {
        value: analytics.overview.verificationsChange,
        type: analytics.overview.verificationsChange > 0 ? 'increase' : analytics.overview.verificationsChange < 0 ? 'decrease' : 'neutral',
        period: 'vs last period',
      },
    },
    {
      label: 'Active Students',
      value: analytics.overview.activeStudents,
      icon: <StudentsIcon className="w-5 h-5" />,
      change: {
        value: analytics.overview.studentsChange,
        type: analytics.overview.studentsChange > 0 ? 'increase' : analytics.overview.studentsChange < 0 ? 'decrease' : 'neutral',
        period: 'vs last period',
      },
    },
    {
      label: 'Pending Reviews',
      value: analytics.overview.pendingReviews,
      icon: <ClockIcon className="w-5 h-5" />,
      change: {
        value: Math.abs(analytics.overview.pendingChange),
        type: analytics.overview.pendingChange < 0 ? 'decrease' : analytics.overview.pendingChange > 0 ? 'increase' : 'neutral',
        period: 'vs last period',
      },
    },
  ] : []

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand to-success rounded-full" />
              <h1 className="text-heading-xl text-fg">Analytics Dashboard</h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Track applications, verifications, and student metrics
            </p>
          </div>

          <div className="flex items-center gap-3">
            <DateRangeSelector value={dateRange} onChange={setDateRange} />
            <Button variant="secondary" size="md">
              <ExportIcon className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </section>

      {/* Overview Stats */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        {isLoading ? <StatsSkeleton /> : <StatsGrid stats={stats} columns={4} />}
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Applications by Status */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
          style={{ animationDelay: '100ms' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-heading-sm text-fg">Applications by Status</h3>
            {analytics && (
              <Badge variant="secondary" size="sm">
                {analytics.overview.totalApplications.toLocaleString()} total
              </Badge>
            )}
          </div>
          {isLoading ? (
            <ChartSkeleton height={200} />
          ) : analytics ? (
            <StatusBreakdown data={analytics.applicationsByStatus} />
          ) : (
            <div className="py-8 text-center text-fg-muted">No data available</div>
          )}
        </section>

        {/* Applications Over Time */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
          style={{ animationDelay: '150ms' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-heading-sm text-fg">Applications Over Time</h3>
            {analytics && (
              <Badge variant="success" size="sm">
                +{analytics.overview.applicationsChange}% this period
              </Badge>
            )}
          </div>
          {isLoading ? (
            <ChartSkeleton height={200} />
          ) : analytics ? (
            <TimeSeriesChart data={analytics.applicationsOverTime} />
          ) : (
            <div className="py-8 text-center text-fg-muted">No data available</div>
          )}
        </section>

        {/* Top Programs */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden animate-fade-up"
          style={{ animationDelay: '200ms' }}
        >
          <div className="p-6 border-b border-border-light">
            <h3 className="text-heading-sm text-fg">Top Programs by Applications</h3>
          </div>
          {isLoading ? (
            <div className="p-6">
              <ChartSkeleton height={200} />
            </div>
          ) : analytics ? (
            <TopPrograms data={analytics.topPrograms} />
          ) : (
            <div className="p-6 text-center text-fg-muted">No data available</div>
          )}
        </section>

        {/* Student Demographics */}
        <section
          className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
          style={{ animationDelay: '250ms' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-heading-sm text-fg">Student Demographics</h3>
          </div>
          {isLoading ? (
            <ChartSkeleton height={200} />
          ) : analytics ? (
            <Demographics data={analytics.demographics} />
          ) : (
            <div className="py-8 text-center text-fg-muted">No data available</div>
          )}
        </section>
      </div>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function ApplicationsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z"
      />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
      />
    </svg>
  )
}

function StudentsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5"
      />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )
}

function ExportIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
      />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
      />
    </svg>
  )
}

function ArrowUpIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25"
      />
    </svg>
  )
}

function ArrowDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 4.5l15 15m0 0V8.25m0 11.25H8.25"
      />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
      />
    </svg>
  )
}
