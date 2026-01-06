'use client'

/**
 * Admin Revenue Analytics Page
 *
 * Revenue analytics dashboard with:
 * - Total revenue (daily, weekly, monthly, all-time)
 * - Revenue breakdown by source (subscriptions, credits, verifications)
 * - Growth metrics and trends
 * - Top customers by spend
 * - Simple bar/line charts
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Card, CardHeader, CardContent } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import { useRevenueAnalytics, type TimePeriod, type RevenueChartData } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type RevenueSource = 'subscriptions' | 'credits' | 'verifications' | 'other'

// ============================================================================
// Mock Data (removed - using API now)
// ============================================================================

// ============================================================================
// Configuration
// ============================================================================

const periodLabels: Record<TimePeriod, string> = {
  daily: 'Today',
  weekly: 'This Week',
  monthly: 'This Month',
  yearly: 'This Year',
  'all-time': 'All Time',
}

const sourceConfig: Record<RevenueSource, { label: string; variant: Intent; icon: React.ReactNode }> = {
  subscriptions: { label: 'Subscriptions', variant: 'brand', icon: <SubscriptionIcon className="w-5 h-5" /> },
  credits: { label: 'Credits', variant: 'info', icon: <CreditIcon className="w-5 h-5" /> },
  verifications: { label: 'Verifications', variant: 'success', icon: <VerifyIcon className="w-5 h-5" /> },
  other: { label: 'Other', variant: 'secondary', icon: <OtherIcon className="w-5 h-5" /> },
}

type CustomerType = 'student' | 'sponsor' | 'university'

const customerTypeConfig: Record<CustomerType, { label: string; variant: Intent }> = {
  student: { label: 'Student', variant: 'info' },
  sponsor: { label: 'Sponsor', variant: 'brand' },
  university: { label: 'University', variant: 'primary' },
}

// ============================================================================
// Revenue Analytics Page
// ============================================================================

export default function AdminRevenuePage() {
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('monthly')

  const { data: analytics, isLoading, error } = useRevenueAnalytics(selectedPeriod)

  // Stats based on period
  const stats: StatItem[] = useMemo(() => {
    if (!analytics) return []

    const periodData = {
      daily: analytics.byPeriod.daily,
      weekly: analytics.byPeriod.weekly,
      monthly: analytics.byPeriod.monthly,
      yearly: analytics.byPeriod.yearly,
      'all-time': analytics.byPeriod.allTime,
    }[selectedPeriod as TimePeriod]

    return [
      {
        label: `Revenue (${periodLabels[selectedPeriod]})`,
        value: formatCurrency(periodData.total),
        icon: <RevenueIcon className="w-5 h-5" />,
        change: periodData.change !== 0
          ? { value: periodData.change, type: periodData.changeType }
          : undefined,
      },
      {
        label: 'MRR',
        value: formatCurrency(analytics.growthMetrics.mrr),
        icon: <ChartIcon className="w-5 h-5" />,
        change: { value: analytics.growthMetrics.mrrGrowth, type: 'increase' },
      },
      {
        label: 'ARR',
        value: formatCurrency(analytics.growthMetrics.arr),
        icon: <TrendIcon className="w-5 h-5" />,
        change: { value: analytics.growthMetrics.arrGrowth, type: 'increase' },
      },
      {
        label: 'Avg. Revenue/User',
        value: formatCurrency(analytics.growthMetrics.avgRevenuePerUser),
        icon: <UserIcon className="w-5 h-5" />,
        change: { value: analytics.growthMetrics.arpuGrowth, type: 'increase' },
      },
    ]
  }, [analytics, selectedPeriod])

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertIcon className="w-12 h-12 text-error mb-4" />
        <h2 className="text-heading-md text-fg mb-2">Error Loading Revenue Data</h2>
        <p className="text-body-md text-fg-muted">
          {error instanceof Error ? error.message : 'An unexpected error occurred'}
        </p>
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
              Revenue <span className="text-brand">Analytics</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Track revenue performance and growth metrics
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Period Selector */}
            <div className="flex items-center gap-2">
              <label htmlFor="period-select" className="text-label-sm text-fg-muted">
                Period:
              </label>
              <select
                id="period-select"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value as TimePeriod)}
                className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="all-time">All Time</option>
              </select>
            </div>

            <Button variant="secondary" size="md">
              <ExportIcon className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-5 bg-surface rounded-xl border border-border-light shadow-card">
                <div className="space-y-3">
                  <div className="h-4 w-24 bg-surface-tertiary rounded animate-skeleton" />
                  <div className="h-8 w-32 bg-surface-tertiary rounded animate-skeleton" />
                  <div className="h-3 w-20 bg-surface-tertiary rounded animate-skeleton" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <StatsGrid stats={stats} columns={4} />
        )}
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <section
          className="lg:col-span-2 animate-fade-up"
          style={{ animationDelay: '100ms' }}
        >
          <Card>
            <CardHeader
              title="Revenue Trend"
              description="Monthly revenue comparison"
              action={
                <div className="flex items-center gap-4 text-body-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-brand" />
                    <span className="text-fg-muted">Current Year</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-fg-disabled" />
                    <span className="text-fg-muted">Previous Year</span>
                  </div>
                </div>
              }
            />
            <CardContent>
              {isLoading ? (
                <div className="h-64 flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
                </div>
              ) : analytics ? (
                <div className="h-64">
                  <SimpleBarChart data={analytics.chartData} />
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>

        {/* Revenue by Source */}
        <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
          <Card>
            <CardHeader title="Revenue by Source" />
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-16 bg-surface-tertiary rounded animate-skeleton" />
                  ))}
                </div>
              ) : analytics ? (
                <div className="space-y-4">
                  {analytics.bySource.map((source: { source: string; amount: number; transactions: number }) => {
                    const totalAmount = analytics.bySource.reduce((sum: number, s: { amount: number }) => sum + s.amount, 0)
                    const percentage = totalAmount > 0 ? Math.round((source.amount / totalAmount) * 100) : 0
                    return (
                    <div key={source.source} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`p-1.5 rounded-md bg-surface-tertiary text-fg-muted`}>
                            {sourceConfig[source.source as RevenueSource]?.icon}
                          </span>
                          <span className="text-label-sm text-fg">
                            {sourceConfig[source.source as RevenueSource]?.label}
                          </span>
                        </div>
                        <span className="text-label-sm text-fg font-medium">
                          {formatCurrency(source.amount)}
                        </span>
                      </div>
                      <div className="relative h-2 bg-surface-tertiary rounded-full overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 bg-brand rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-body-xs text-fg-muted">
                        <span>{percentage}% of total</span>
                        <span>{source.transactions.toLocaleString()} transactions</span>
                      </div>
                    </div>
                  )})}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>
      </div>

      {/* Growth Metrics */}
      <section className="animate-fade-up" style={{ animationDelay: '200ms' }}>
        <Card>
          <CardHeader title="Growth Metrics" description="Key performance indicators" />
          <CardContent>
            {isLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="h-4 w-20 bg-surface-tertiary rounded animate-skeleton" />
                    <div className="h-8 w-28 bg-surface-tertiary rounded animate-skeleton" />
                    <div className="h-3 w-16 bg-surface-tertiary rounded animate-skeleton" />
                  </div>
                ))}
              </div>
            ) : analytics ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard
                  label="Monthly Recurring Revenue"
                  value={formatCurrency(analytics.growthMetrics.mrr)}
                  change={analytics.growthMetrics.mrrGrowth}
                  icon={<ChartIcon className="w-5 h-5" />}
                />
                <MetricCard
                  label="Annual Recurring Revenue"
                  value={formatCurrency(analytics.growthMetrics.arr)}
                  change={analytics.growthMetrics.arrGrowth}
                  icon={<TrendIcon className="w-5 h-5" />}
                />
                <MetricCard
                  label="Average Revenue Per User"
                  value={formatCurrency(analytics.growthMetrics.avgRevenuePerUser)}
                  change={analytics.growthMetrics.arpuGrowth}
                  icon={<UserIcon className="w-5 h-5" />}
                />
                <MetricCard
                  label="Customer Lifetime Value"
                  value={formatCurrency(analytics.growthMetrics.ltv)}
                  change={analytics.growthMetrics.ltvGrowth}
                  icon={<HeartIcon className="w-5 h-5" />}
                />
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>

      {/* Top Customers */}
      <section className="animate-fade-up" style={{ animationDelay: '250ms' }}>
        <Card>
          <CardHeader
            title="Top Customers"
            description="Highest spending customers this period"
            action={
              <Button variant="ghost" size="sm">
                View All
              </Button>
            }
          />
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-surface-tertiary rounded-full animate-skeleton" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-40 bg-surface-tertiary rounded animate-skeleton" />
                      <div className="h-3 w-32 bg-surface-tertiary rounded animate-skeleton" />
                    </div>
                    <div className="h-6 w-24 bg-surface-tertiary rounded animate-skeleton" />
                  </div>
                ))}
              </div>
            ) : analytics ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border-light">
                      <th className="text-left text-label-sm text-fg-muted font-medium py-3 pr-4">
                        Customer
                      </th>
                      <th className="text-left text-label-sm text-fg-muted font-medium py-3 px-4">
                        Type
                      </th>
                      <th className="text-right text-label-sm text-fg-muted font-medium py-3 px-4">
                        Total Spend
                      </th>
                      <th className="text-right text-label-sm text-fg-muted font-medium py-3 px-4">
                        Transactions
                      </th>
                      <th className="text-right text-label-sm text-fg-muted font-medium py-3 pl-4">
                        Last Transaction
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.topCustomers.map((customer: { id: string; name: string; email: string; type: string; totalSpend: number; transactions: number; lastTransaction: string }, index: number) => (
                      <tr
                        key={customer.id}
                        className="border-b border-border-light last:border-0 hover:bg-surface-hover transition-colors"
                      >
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-brand-primary-subtle text-brand text-label-sm font-medium">
                              {index + 1}
                            </div>
                            <div>
                              <p className="text-label-sm text-fg font-medium">
                                {customer.name}
                              </p>
                              <p className="text-body-xs text-fg-muted">{customer.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <Badge
                            variant={customerTypeConfig[customer.type as CustomerType]?.variant}
                            size="sm"
                          >
                            {customerTypeConfig[customer.type as CustomerType]?.label}
                          </Badge>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-label-sm text-fg font-medium">
                            {formatCurrency(customer.totalSpend)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-body-sm text-fg-muted">
                            {customer.transactions}
                          </span>
                        </td>
                        <td className="py-4 pl-4 text-right">
                          <span className="text-body-sm text-fg-muted">
                            {formatRelativeTime(new Date(customer.lastTransaction))}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

// ============================================================================
// Sub-components
// ============================================================================

interface MetricCardProps {
  label: string
  value: string
  change: number
  icon: React.ReactNode
}

function MetricCard({ label, value, change, icon }: MetricCardProps) {
  return (
    <div className="p-4 bg-surface-cream rounded-lg">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-fg-muted">{icon}</span>
        <span className="text-label-xs text-fg-muted">{label}</span>
      </div>
      <p className="text-heading-md text-fg font-semibold">{value}</p>
      <div className="flex items-center gap-1 mt-1">
        {change > 0 ? (
          <ArrowUpIcon className="w-3 h-3 text-success" />
        ) : change < 0 ? (
          <ArrowDownIcon className="w-3 h-3 text-error" />
        ) : null}
        <span
          className={`text-body-xs ${
            change > 0 ? 'text-success' : change < 0 ? 'text-error' : 'text-fg-muted'
          }`}
        >
          {Math.abs(change)}% vs last period
        </span>
      </div>
    </div>
  )
}

interface SimpleBarChartProps {
  data: RevenueChartData[]
}

function SimpleBarChart({ data }: SimpleBarChartProps) {
  const maxValue = Math.max(...data.map((d) => Math.max(d.value, d.previousValue || 0)))

  return (
    <div className="flex items-end justify-between h-full gap-2 pt-4">
      {data.map((item, index) => {
        const currentHeight = (item.value / maxValue) * 100
        const previousHeight = ((item.previousValue || 0) / maxValue) * 100

        return (
          <div key={item.label} className="flex-1 flex flex-col items-center gap-2">
            <div className="w-full flex items-end justify-center gap-1 h-48">
              {/* Previous Year Bar */}
              <div
                className="w-3 bg-fg-disabled/30 rounded-t transition-all duration-500"
                style={{
                  height: `${previousHeight}%`,
                  animationDelay: `${index * 50}ms`,
                }}
                title={`Previous: ${formatCurrency(item.previousValue || 0)}`}
              />
              {/* Current Year Bar */}
              <div
                className="w-3 bg-brand rounded-t transition-all duration-500 animate-fade-up"
                style={{
                  height: `${currentHeight}%`,
                  animationDelay: `${index * 50}ms`,
                }}
                title={`Current: ${formatCurrency(item.value)}`}
              />
            </div>
            <span className="text-body-xs text-fg-muted">{item.label}</span>
          </div>
        )
      })}
    </div>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatCurrency(amount: number): string {
  if (amount >= 1000000000) {
    return `₦${(amount / 1000000000).toFixed(1)}B`
  }
  if (amount >= 1000000) {
    return `₦${(amount / 1000000).toFixed(1)}M`
  }
  if (amount >= 1000) {
    return `₦${(amount / 1000).toFixed(1)}K`
  }
  return `₦${amount.toLocaleString()}`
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
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

// ============================================================================
// Icons
// ============================================================================

function RevenueIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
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

function TrendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
    </svg>
  )
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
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

function ExportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function SubscriptionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
    </svg>
  )
}

function CreditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function OtherIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM12.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM18.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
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
