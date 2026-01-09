'use client'

/**
 * Sponsor Analytics Page
 *
 * Comprehensive analytics dashboard for sponsors with:
 * - Total students sponsored overview
 * - Verification request/completion metrics
 * - Monthly spending chart (simple bars)
 * - Student activity overview
 * - Animated loading states
 * - Error handling
 */

import { useMemo } from 'react'
import Link from 'next/link'
import { Button, Badge } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import {
  useSponsorAnalytics,
  useSponsorshipStatistics,
} from '@/lib/react-query/hooks/index'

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

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

// ============================================================================
// Mock Data - Removed, using API data only
// ============================================================================

// ============================================================================
// Loading Skeleton Components
// ============================================================================

function StatsGridSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-3 flex-1">
              <div className="h-4 w-24 bg-surface-raised rounded animate-pulse" />
              <div className="h-7 w-16 bg-surface-raised rounded animate-pulse" />
            </div>
            <div className="w-10 h-10 bg-surface-raised rounded-xl animate-pulse" />
          </div>
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>
      ))}
    </div>
  )
}

function ChartSkeleton() {
  return (
    <div className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-6">
      <div className="h-5 w-40 bg-surface-raised rounded animate-pulse mb-6" />
      <div className="flex items-end gap-3 h-48">
        {[...Array(6)].map((_, i) => {
          // Use a stable value based on index instead of Math.random()
          const heightPercent = 40 + (i * 10) % 60
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <div
                className="w-full bg-surface-raised rounded-t animate-pulse"
                style={{ height: `${heightPercent}%` }}
              />
              <div className="h-3 w-8 bg-surface-raised rounded animate-pulse" />
            </div>
          )
        })}
      </div>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  )
}

function ActivitySkeleton() {
  return (
    <div className="relative overflow-hidden bg-surface rounded-xl border border-border-light">
      <div className="px-5 py-4 border-b border-border-light">
        <div className="h-5 w-36 bg-surface-raised rounded animate-pulse" />
      </div>
      <div className="divide-y divide-border-light">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-surface-raised rounded-full animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 bg-surface-raised rounded animate-pulse" />
              <div className="h-3 w-24 bg-surface-raised rounded animate-pulse" />
            </div>
            <div className="text-right space-y-1">
              <div className="h-4 w-16 bg-surface-raised rounded animate-pulse" />
              <div className="h-3 w-20 bg-surface-raised rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  )
}

// ============================================================================
// Error Component
// ============================================================================

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-danger/10 flex items-center justify-center">
          <ExclamationIcon className="w-10 h-10 text-danger" />
        </div>
        <h2 className="text-heading-lg text-fg mb-2">Failed to load analytics</h2>
        <p className="text-body-md text-fg-muted mb-6">{message}</p>
        <Button variant="primary" onClick={onRetry}>
          <RefreshIcon className="w-4 h-4 mr-2" />
          Try again
        </Button>
      </div>
    </div>
  )
}

// ============================================================================
// Sponsor Analytics Page
// ============================================================================

export default function SponsorAnalyticsPage() {
  // Fetch analytics data
  const {
    data: analyticsData,
    isLoading: analyticsLoading,
    error: analyticsError,
    refetch: refetchAnalytics,
  } = useSponsorAnalytics()

  const {
    data: statsData,
    isLoading: statsLoading,
  } = useSponsorshipStatistics()

  const isLoading = analyticsLoading || statsLoading
  const hasError = analyticsError

  // Use API data only
  const monthlySpending = useMemo(() => analyticsData?.monthlySpending ?? [], [analyticsData?.monthlySpending])
  const studentActivity = useMemo(() => analyticsData?.studentActivity ?? [], [analyticsData?.studentActivity])

  // Compute stats
  const stats: StatItem[] = useMemo(() => {
    const totalStudents = analyticsData?.totalStudentsSponsored ?? statsData?.totalSponsorships ?? 0
    const activeStudents = analyticsData?.activeStudents ?? statsData?.activeSponsorships ?? 0
    const verificationsRequested = analyticsData?.verificationsRequested ?? 0
    const verificationsCompleted = analyticsData?.verificationsCompleted ?? 0

    return [
      {
        label: 'Total Students',
        value: totalStudents,
        icon: <UsersIcon className="w-5 h-5" />,
        change: undefined, // TODO: Calculate from historical data
      },
      {
        label: 'Active Students',
        value: activeStudents,
        icon: <ActiveIcon className="w-5 h-5" />,
        change: undefined, // TODO: Calculate from historical data
      },
      {
        label: 'Verifications Requested',
        value: verificationsRequested,
        icon: <RequestIcon className="w-5 h-5" />,
        change: undefined, // TODO: Calculate from historical data
      },
      {
        label: 'Verifications Completed',
        value: verificationsCompleted,
        icon: <VerifiedIcon className="w-5 h-5" />,
        change: undefined, // TODO: Calculate from historical data
      },
    ]
  }, [analyticsData, statsData])

  // Calculate chart max value for scaling
  const maxSpending = useMemo(() => {
    return Math.max(...monthlySpending.map(m => m.amount), 1)
  }, [monthlySpending])

  // Total spending calculation
  const totalSpending = useMemo(() => {
    return monthlySpending.reduce((sum, m) => sum + m.amount, 0)
  }, [monthlySpending])

  // Handle error state
  if (hasError && !isLoading) {
    return (
      <ErrorState
        message={analyticsError?.message || 'An unexpected error occurred'}
        onRetry={() => refetchAnalytics()}
      />
    )
  }

  return (
    <div className="space-y-8">
      {/* Decorative background accent */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-brand-gold/10 via-transparent to-transparent pointer-events-none -z-10" />

      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand-gold to-brand rounded-full" />
              <h1 className="text-heading-xl text-fg">
                Sponsor <span className="text-brand">Analytics</span>
              </h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Track your sponsorship performance and spending
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="secondary" size="md">
              <ExportIcon className="w-4 h-4 mr-2" />
              Export Report
            </Button>
            <Link href="/sponsor/students">
              <Button variant="primary" size="md">
                <UsersIcon className="w-4 h-4 mr-2" />
                View Students
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        {isLoading ? <StatsGridSkeleton /> : <StatsGrid stats={stats} columns={4} />}
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Monthly Spending Chart */}
        <section className="lg:col-span-2 space-y-6">
          {isLoading ? (
            <ChartSkeleton />
          ) : (
            <div
              className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
              style={{ animationDelay: '100ms' }}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-heading-md text-fg">Monthly Spending</h2>
                  <p className="text-body-sm text-fg-muted mt-1">
                    Total: {formatCurrency(totalSpending)}
                  </p>
                </div>
                <Badge variant="success" size="sm">
                  +18% this quarter
                </Badge>
              </div>

              {/* Simple Bar Chart */}
              {monthlySpending.length > 0 ? (
                <>
                  <div className="flex items-end justify-between gap-3 h-48" role="img" aria-label="Monthly spending bar chart">
                    {monthlySpending.map((data, index) => {
                      const heightPercent = (data.amount / maxSpending) * 100
                      return (
                        <div
                          key={data.month}
                          className="flex-1 flex flex-col items-center gap-2"
                          style={{ animationDelay: `${(index + 4) * 50}ms` }}
                        >
                          <div className="w-full relative group">
                            {/* Tooltip */}
                            <div className="absolute -top-14 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
                              <div className="bg-fg text-surface px-3 py-2 rounded-lg text-body-xs whitespace-nowrap shadow-lg">
                                <p className="font-medium">{formatCurrency(data.amount)}</p>
                                <p className="text-surface/70">{data.verifications} verifications</p>
                              </div>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-fg" />
                            </div>

                            {/* Bar */}
                            <div
                              className="w-full bg-gradient-to-t from-brand to-brand-gold rounded-t cursor-pointer hover:opacity-90 transition-all duration-300 animate-grow-up"
                              style={{
                                height: `${heightPercent}%`,
                                minHeight: '8px',
                              }}
                            />
                          </div>
                          <span className="text-label-xs text-fg-muted">{data.month}</span>
                        </div>
                      )
                    })}
                  </div>

                  {/* Legend */}
                  <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-border-light">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-brand to-brand-gold" />
                      <span className="text-body-xs text-fg-muted">Verification spending</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="h-48 flex items-center justify-center text-fg-muted">
                  <p className="text-body-md">No spending data available</p>
                </div>
              )}
            </div>
          )}

          {/* Verification Stats Card */}
          <div
            className="bg-surface rounded-xl border border-border-light shadow-card p-6 animate-fade-up"
            style={{ animationDelay: '150ms' }}
          >
            <h3 className="text-heading-sm text-fg mb-4">Verification Summary</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <VerificationStatCard
                label="Requested"
                value={analyticsData?.verificationsRequested ?? 0}
                icon={<RequestIcon className="w-5 h-5" />}
                color="brand"
              />
              <VerificationStatCard
                label="Completed"
                value={analyticsData?.verificationsCompleted ?? 0}
                icon={<VerifiedIcon className="w-5 h-5" />}
                color="success"
              />
              <VerificationStatCard
                label="In Progress"
                value={(analyticsData?.verificationsRequested ?? 0) - (analyticsData?.verificationsCompleted ?? 0)}
                icon={<ClockIcon className="w-5 h-5" />}
                color="warning"
              />
              <VerificationStatCard
                label="Success Rate"
                value={
                  (analyticsData?.verificationsRequested ?? 0) > 0
                    ? `${Math.round(((analyticsData?.verificationsCompleted ?? 0) / (analyticsData?.verificationsRequested ?? 1)) * 100)}%`
                    : '0%'
                }
                icon={<TrendingUpIcon className="w-5 h-5" />}
                color="info"
              />
            </div>
          </div>
        </section>

        {/* Right Column - Student Activity */}
        <aside className="space-y-6">
          {isLoading ? (
            <ActivitySkeleton />
          ) : (
            <div
              className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden animate-fade-up"
              style={{ animationDelay: '200ms' }}
            >
              <div className="px-5 py-4 border-b border-border-light flex items-center justify-between">
                <h3 className="text-label-md text-fg font-medium">
                  Student Activity
                </h3>
                <Link href="/sponsor/students" className="text-label-xs text-brand hover:underline">
                  View all
                </Link>
              </div>

              {studentActivity.length > 0 ? (
                <div className="divide-y divide-border-light">
                  {studentActivity.map((student) => (
                    <Link
                      key={student.studentId}
                      href={`/sponsor/students/${student.studentId}`}
                      className="block px-5 py-4 hover:bg-surface-hover transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                          <span className="text-label-sm text-brand font-medium">
                            {student.studentName.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-label-sm text-fg font-medium truncate">
                            {student.studentName}
                          </p>
                          <p className="text-body-xs text-fg-muted">
                            {formatRelativeTime(student.lastActivity)}
                          </p>
                        </div>

                        {/* Stats */}
                        <div className="text-right flex-shrink-0">
                          <p className="text-label-sm text-fg tabular-nums">
                            {student.documentsVerified} docs
                          </p>
                          <p className="text-body-xs text-fg-muted">
                            {formatCurrency(student.creditsUsed)}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-8 text-center">
                  <UsersIcon className="w-10 h-10 text-fg-muted mx-auto mb-2" />
                  <p className="text-body-sm text-fg-muted">No student activity yet</p>
                </div>
              )}
            </div>
          )}

          {/* Quick Stats Card */}
          <div
            className="bg-gradient-to-br from-[#053195] to-[#041d5c] rounded-xl p-5 animate-fade-up"
            style={{ animationDelay: '250ms' }}
          >
            {/* Decorative pattern */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />

            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-label-md text-white/80 font-medium">Credits Overview</h3>
                <div className="p-2 rounded-lg bg-white/10">
                  <CreditIcon className="w-5 h-5 text-white" />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-body-xs text-white/60 mb-1">Total Allocated</p>
                  <p className="text-heading-lg text-white font-bold tabular-nums">
                    {formatCurrency(analyticsData?.totalCreditsAllocated ?? statsData?.totalCreditsAllocated ?? 0)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                  <div>
                    <p className="text-body-xs text-white/60 mb-1">Used</p>
                    <p className="text-label-lg text-white tabular-nums">
                      {formatCurrency(analyticsData?.totalCreditsUsed ?? statsData?.totalCreditsUsed ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-body-xs text-white/60 mb-1">Avg per Student</p>
                    <p className="text-label-lg text-brand-gold tabular-nums">
                      {formatCurrency(analyticsData?.averageCreditsPerStudent ?? 0)}
                    </p>
                  </div>
                </div>
              </div>

              <Link href="/sponsor/wallet" className="block mt-4">
                <Button variant="secondary" size="sm" className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20">
                  Manage Credits
                </Button>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

// ============================================================================
// Verification Stat Card Component
// ============================================================================

interface VerificationStatCardProps {
  label: string
  value: number | string
  icon: React.ReactNode
  color: 'brand' | 'success' | 'warning' | 'info'
}

function VerificationStatCard({ label, value, icon, color }: VerificationStatCardProps) {
  const colorClasses = {
    brand: 'bg-brand-primary-subtle text-brand',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    info: 'bg-info/10 text-info',
  }

  return (
    <div className="p-4 rounded-lg bg-surface-tertiary">
      <div className={`w-10 h-10 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-3`}>
        {icon}
      </div>
      <p className="text-heading-md text-fg font-semibold tabular-nums">{value}</p>
      <p className="text-body-xs text-fg-muted mt-1">{label}</p>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}

function ActiveIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

function RequestIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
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

function TrendingUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
    </svg>
  )
}

function CreditIcon({ className }: { className?: string }) {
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

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}
