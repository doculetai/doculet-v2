'use client'

/**
 * University Reports Page
 *
 * Analytics and reporting with:
 * - Verification statistics
 * - Application trends chart placeholder
 * - Document type breakdown
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Card, LoadingState, ErrorState } from '@/interface/components/ui'
import { useUniversityAnalytics, type AnalyticsFilters } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

interface VerificationStat {
  label: string
  count: number
  change: number
  changeType: 'increase' | 'decrease' | 'neutral'
}

interface DocumentTypeBreakdown {
  type: string
  total: number
  verified: number
  rejected: number
  pending: number
}

interface MonthlyData {
  month: string
  applications: number
  verified: number
  enrolled: number
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-NG').format(num)
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// ============================================================================
// Reports Page Component
// ============================================================================

export default function ReportsPage() {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month')

  // Map timeRange to API dateRange
  const apiDateRange = useMemo(() => {
    switch (timeRange) {
      case 'week':
        return '7d' as const
      case 'month':
        return '30d' as const
      case 'quarter':
        return '90d' as const
      case 'year':
        return '12m' as const
    }
  }, [timeRange])

  // Fetch analytics data
  const filters: AnalyticsFilters = { dateRange: apiDateRange }
  const {
    data: analyticsData,
    isLoading,
    error,
    refetch,
  } = useUniversityAnalytics(filters)

  // Map API data to page format
  const verificationStats = useMemo((): VerificationStat[] => {
    if (!analyticsData) return []
    const overview = analyticsData.overview
    return [
      {
        label: 'Total Verifications',
        count: overview.verificationsCompleted,
        change: Math.abs(overview.verificationsChange),
        changeType: overview.verificationsChange > 0 ? 'increase' : overview.verificationsChange < 0 ? 'decrease' : 'neutral',
      },
      {
        label: 'Applications',
        count: overview.totalApplications,
        change: Math.abs(overview.applicationsChange),
        changeType: overview.applicationsChange > 0 ? 'increase' : overview.applicationsChange < 0 ? 'decrease' : 'neutral',
      },
      {
        label: 'Active Students',
        count: overview.activeStudents,
        change: Math.abs(overview.studentsChange),
        changeType: overview.studentsChange > 0 ? 'increase' : overview.studentsChange < 0 ? 'decrease' : 'neutral',
      },
      {
        label: 'Pending Reviews',
        count: overview.pendingReviews,
        change: Math.abs(overview.pendingChange),
        changeType: overview.pendingChange > 0 ? 'increase' : overview.pendingChange < 0 ? 'decrease' : 'neutral',
      },
    ]
  }, [analyticsData])

  // Map applicationsOverTime to monthlyTrends
  const monthlyTrends = useMemo((): MonthlyData[] => {
    if (!analyticsData?.applicationsOverTime) return []
    // Group by month and aggregate
    const monthlyMap = new Map<string, { applications: number; verifications: number }>()
    
    analyticsData.applicationsOverTime.forEach((item) => {
      const date = new Date(item.date)
      const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      const existing = monthlyMap.get(monthKey) || { applications: 0, verifications: 0 }
      monthlyMap.set(monthKey, {
        applications: existing.applications + item.applications,
        verifications: existing.verifications + item.verifications,
      })
    })

    return Array.from(monthlyMap.entries()).map(([month, data]) => ({
      month,
      applications: data.applications,
      verified: data.verifications,
      enrolled: 0, // Not available in API response
    }))
  }, [analyticsData])

  // Map topPrograms
  const topPrograms = useMemo(() => {
    if (!analyticsData?.topPrograms) return []
    return analyticsData.topPrograms.map((program) => ({
      name: program.name,
      applications: program.applications,
      verificationRate: 85, // Not available in API response, using placeholder
    }))
  }, [analyticsData])

  // Document breakdown - not available in API, using placeholder
  const documentBreakdown = useMemo((): DocumentTypeBreakdown[] => {
    // This would need to come from a separate API endpoint
    // For now, return empty array or placeholder
    return []
  }, [])

  // Calculate total verification fees (assuming 2500 NGN per verification)
  const totalVerificationFees = useMemo(() => {
    if (!analyticsData) return 0
    return analyticsData.overview.verificationsCompleted * 2500
  }, [analyticsData])

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-surface-raised rounded w-48 mb-4" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-surface-raised rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-12 text-center">
        <ErrorState
          title="Failed to load reports"
          message={error instanceof Error ? error.message : 'An error occurred'}
        />
        <Button variant="secondary" onClick={() => refetch()} className="mt-4">
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">Reports & Analytics</h1>
            <p className="text-body-md text-fg-muted mt-1">
              Verification statistics and application insights
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Time Range Filter */}
            <div className="flex rounded-lg border border-border-light overflow-hidden">
              {(['week', 'month', 'quarter', 'year'] as const).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setTimeRange(range)}
                  className={`
                    px-3 py-1.5 text-label-sm font-medium
                    transition-colors
                    ${
                      timeRange === range
                        ? 'bg-brand text-white'
                        : 'bg-surface text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }
                  `}
                >
                  {range.charAt(0).toUpperCase() + range.slice(1)}
                </button>
              ))}
            </div>
            <Button variant="secondary" size="sm">
              <DownloadIcon className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>
      </section>

      {/* Verification Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up" style={{ animationDelay: '50ms' }}>
        {verificationStats.map((stat, index) => (
          <Card key={stat.label} padding="md" className="animate-fade-up" style={{ animationDelay: `${(index + 2) * 50}ms` }}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-label-sm text-fg-muted">{stat.label}</p>
                <p className="text-display-sm text-fg font-semibold mt-1">
                  {formatNumber(stat.count)}
                </p>
              </div>
              <Badge
                variant={
                  stat.changeType === 'increase'
                    ? 'success'
                    : stat.changeType === 'decrease'
                    ? 'danger'
                    : 'secondary'
                }
                size="sm"
              >
                {stat.changeType === 'increase' ? '+' : stat.changeType === 'decrease' ? '-' : ''}
                {stat.change}%
              </Badge>
            </div>
          </Card>
        ))}
      </section>

      {/* Revenue Highlight */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <Card padding="lg" className="bg-gradient-to-r from-brand to-brand-gold/80">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-label-sm text-white/80">Total Verification Revenue (This Month)</p>
              <p className="text-display-lg text-white font-bold mt-1">
                {formatCurrency(totalVerificationFees)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="brand" size="md" className="bg-white/20 text-white border-white/30">
                <ArrowUpIcon className="w-3 h-3 mr-1" />
                18% vs last month
              </Badge>
            </div>
          </div>
        </Card>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Application Trends Chart */}
        <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
          <Card padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-heading-md text-fg">Application Trends</h2>
              <Badge variant="secondary" size="sm">Last 6 months</Badge>
            </div>

            {/* Chart Placeholder - Simple Bar Visualization */}
            <div className="space-y-4">
              {monthlyTrends.length > 0 ? monthlyTrends.map((data) => {
                const maxValue = Math.max(...monthlyTrends.map((d) => d.applications))
                const appWidth = (data.applications / maxValue) * 100
                const verWidth = (data.verified / maxValue) * 100
                const enrollWidth = (data.enrolled / maxValue) * 100

                return (
                  <div key={data.month} className="space-y-2">
                    <div className="flex items-center justify-between text-body-xs">
                      <span className="text-fg font-medium w-8">{data.month}</span>
                      <div className="flex items-center gap-4 text-fg-muted">
                        <span>{data.applications} apps</span>
                        <span>{data.verified} verified</span>
                        <span>{data.enrolled} enrolled</span>
                      </div>
                    </div>
                    <div className="flex gap-1 h-2">
                      <div
                        className="bg-brand rounded-l-full transition-all duration-500"
                        style={{ width: `${appWidth}%` }}
                      />
                      <div
                        className="bg-success transition-all duration-500"
                        style={{ width: `${verWidth}%` }}
                      />
                      <div
                        className="bg-brand-gold rounded-r-full transition-all duration-500"
                        style={{ width: `${enrollWidth}%` }}
                      />
                    </div>
                    </div>
                  )
                }) : (
                  <div className="py-8 text-center text-fg-muted">
                    <p>No data available for the selected time range</p>
                  </div>
                )}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-6 mt-6 pt-4 border-t border-border-light">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-brand" />
                <span className="text-label-xs text-fg-muted">Applications</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-success" />
                <span className="text-label-xs text-fg-muted">Verified</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-brand-gold" />
                <span className="text-label-xs text-fg-muted">Enrolled</span>
              </div>
            </div>
          </Card>
        </section>

        {/* Top Programs */}
        <section className="animate-fade-up" style={{ animationDelay: '200ms' }}>
          <Card padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-heading-md text-fg">Top Programs by Applications</h2>
            </div>

            <div className="space-y-4">
              {topPrograms.length > 0 ? topPrograms.map((program, index) => (
                <div key={program.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-brand-primary-subtle text-brand text-label-xs font-medium flex items-center justify-center">
                        {index + 1}
                      </span>
                      <span className="text-label-sm text-fg">{program.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-body-sm text-fg-muted">
                        {program.applications} apps
                      </span>
                      <Badge variant="success" size="sm">
                        {program.verificationRate}%
                      </Badge>
                    </div>
                  </div>
                  <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand rounded-full transition-all duration-500"
                      style={{ width: `${program.verificationRate}%` }}
                    />
                  </div>
                </div>
              )) : (
                <div className="py-8 text-center text-fg-muted">
                  <p>No program data available</p>
                </div>
              )}
            </div>
          </Card>
        </section>
      </div>

      {/* Document Type Breakdown */}
      <section className="animate-fade-up" style={{ animationDelay: '250ms' }}>
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-heading-md text-fg">Document Type Breakdown</h2>
            <Button variant="secondary" size="sm">
              View Details
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="text-left py-3 px-4 text-label-xs text-fg-muted uppercase tracking-wider">
                    Document Type
                  </th>
                  <th className="text-right py-3 px-4 text-label-xs text-fg-muted uppercase tracking-wider">
                    Total
                  </th>
                  <th className="text-right py-3 px-4 text-label-xs text-fg-muted uppercase tracking-wider">
                    Verified
                  </th>
                  <th className="text-right py-3 px-4 text-label-xs text-fg-muted uppercase tracking-wider">
                    Rejected
                  </th>
                  <th className="text-right py-3 px-4 text-label-xs text-fg-muted uppercase tracking-wider">
                    Pending
                  </th>
                  <th className="text-right py-3 px-4 text-label-xs text-fg-muted uppercase tracking-wider">
                    Success Rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light">
                {documentBreakdown.length > 0 ? documentBreakdown.map((doc) => {
                  const successRate = Math.round((doc.verified / doc.total) * 100)
                  return (
                    <tr key={doc.type} className="hover:bg-surface-hover transition-colors">
                      <td className="py-3 px-4">
                        <span className="text-label-sm text-fg">{doc.type}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-body-sm text-fg tabular-nums">
                          {formatNumber(doc.total)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-body-sm text-success tabular-nums">
                          {formatNumber(doc.verified)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-body-sm text-error tabular-nums">
                          {formatNumber(doc.rejected)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="text-body-sm text-warning tabular-nums">
                          {formatNumber(doc.pending)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge
                          variant={successRate >= 90 ? 'success' : successRate >= 80 ? 'warning' : 'danger'}
                          size="sm"
                        >
                          {successRate}%
                        </Badge>
                      </td>
                    </tr>
                  )
                }) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-fg-muted">
                      <p>No document breakdown data available</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-up" style={{ animationDelay: '300ms' }}>
        <Card padding="md">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-brand-primary-subtle flex items-center justify-center">
              <ClockIcon className="w-6 h-6 text-brand" />
            </div>
            <div>
              <p className="text-label-sm text-fg-muted">Avg. Verification Time</p>
              <p className="text-heading-md text-fg">4.2 hours</p>
            </div>
          </div>
        </Card>
        <Card padding="md">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-success-bg flex items-center justify-center">
              <VerifiedIcon className="w-6 h-6 text-success" />
            </div>
            <div>
              <p className="text-label-sm text-fg-muted">Overall Success Rate</p>
              <p className="text-heading-md text-fg">87.4%</p>
            </div>
          </div>
        </Card>
        <Card padding="md">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-brand-gold/10 flex items-center justify-center">
              <StudentsIcon className="w-6 h-6 text-brand-gold" />
            </div>
            <div>
              <p className="text-label-sm text-fg-muted">New Enrollments</p>
              <p className="text-heading-md text-fg">1,247</p>
            </div>
          </div>
        </Card>
      </section>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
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

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

function StudentsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}
