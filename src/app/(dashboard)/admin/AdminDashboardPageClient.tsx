'use client'

/**
 * Admin Dashboard Page Client Component
 *
 * Platform overview dashboard with:
 * - Key platform stats (Total Users, Documents, Verifications, Revenue)
 * - System health indicators
 * - Recent activity feed
 * - Quick actions for common admin tasks
 */

import Link from 'next/link'
import { Button } from '@/interface/components/ui'
import { PlatformStatCard } from '@/interface/components/admin'
import type { AdminDashboardInitialData } from './types'

interface AdminDashboardPageClientProps {
  initialData: AdminDashboardInitialData
}

export function AdminDashboardPageClient({ initialData }: AdminDashboardPageClientProps) {
  // Build platform stats from real data
  const platformStats = [
    {
      label: 'Total Users',
      value: initialData.userStats?.total ?? 0,
      icon: <UsersIcon className="w-6 h-6" />,
      trend: { value: initialData.userStats?.newThisWeek ?? 0, type: 'increase' as const, period: 'this week' },
      accentColor: 'brand' as const,
    },
    {
      label: 'Total Documents',
      value: initialData.documentStats?.total ?? 0,
      icon: <DocumentIcon className="w-6 h-6" />,
      trend: { value: initialData.documentStats?.pendingVerification ?? 0, type: 'increase' as const, period: 'pending' },
      accentColor: 'gold' as const,
    },
    {
      label: 'Verifications',
      value: initialData.verificationStats?.total ?? 0,
      icon: <VerifyIcon className="w-6 h-6" />,
      trend: { value: initialData.verificationStats?.completed ?? 0, type: 'increase' as const, period: 'completed' },
      accentColor: 'success' as const,
    },
    {
      label: 'Revenue',
      value: initialData.paymentStats?.totalAmountFormatted ?? '₦0',
      icon: <RevenueIcon className="w-6 h-6" />,
      trend: { value: initialData.paymentStats?.successfulPayments ?? 0, type: 'increase' as const, period: 'payments' },
      accentColor: 'brand' as const,
    },
  ]

  // System health (static for now - could be enhanced with real health checks)
  const systemHealth = {
    apiStatus: 'operational' as const,
    databaseStatus: 'operational' as const,
    verificationService: 'operational' as const,
    paymentGateway: 'operational' as const,
    lastChecked: new Date(),
  }

  // Build today's summary from real data
  const todaySummary = {
    newUsers: initialData.userStats?.activeToday ?? 0,
    verificationsCompleted: initialData.verificationStats?.completed ?? 0,
    revenueCollected: initialData.paymentStats?.totalAmountFormatted ?? '₦0',
    pendingReviews: initialData.verificationStats?.pending ?? 0,
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Admin <span className="text-brand">Dashboard</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Platform overview and system management
            </p>
          </div>

          {/* Primary CTAs */}
          <div className="flex items-center gap-3">
            <Link href="/admin/users">
              <Button variant="secondary" size="lg">
                <UsersIcon className="w-4 h-4 mr-2" />
                Manage Users
              </Button>
            </Link>
            <Link href="/admin/verifications">
              <Button variant="primary" size="lg">
                <VerifyIcon className="w-4 h-4 mr-2" />
                Review Queue
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Platform Stats Grid */}
      <section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {platformStats.map((stat, index) => (
            <PlatformStatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              icon={stat.icon}
              trend={stat.trend}
              accentColor={stat.accentColor}
              className="animate-fade-up"
              style={{ animationDelay: `${index * 50}ms` }}
            />
          ))}
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - User Distribution */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-md text-fg">User Distribution</h2>
            <Link
              href="/admin/users"
              className="text-label-sm text-brand hover:underline"
            >
              View all users
            </Link>
          </div>

          <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
            <div className="p-6">
              {initialData.userStats ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <UserStatItem
                    label="Students"
                    value={initialData.userStats.byRole.student}
                    color="text-brand"
                  />
                  <UserStatItem
                    label="Sponsors"
                    value={initialData.userStats.byRole.sponsor}
                    color="text-success"
                  />
                  <UserStatItem
                    label="Universities"
                    value={initialData.userStats.byRole.university}
                    color="text-warning"
                  />
                  <UserStatItem
                    label="Admins"
                    value={initialData.userStats.byRole.admin}
                    color="text-error"
                  />
                </div>
              ) : (
                <p className="text-body-sm text-fg-muted">Loading user statistics...</p>
              )}
            </div>

            {/* User Status Breakdown */}
            {initialData.userStats && (
              <div className="border-t border-border-light p-6">
                <h3 className="text-label-md text-fg font-medium mb-4">By Status</h3>
                <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                  <StatusItem label="Active" value={initialData.userStats.byStatus.active} />
                  <StatusItem label="Pending" value={initialData.userStats.byStatus.pending} />
                  <StatusItem label="Onboarding" value={initialData.userStats.byStatus.onboarding} />
                  <StatusItem label="Suspended" value={initialData.userStats.byStatus.suspended} />
                  <StatusItem label="Deactivated" value={initialData.userStats.byStatus.deactivated} />
                  <StatusItem label="Deleted" value={initialData.userStats.byStatus.deleted} />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Column - System Health & Quick Actions */}
        <aside className="space-y-6">
          {/* System Health */}
          <div
            className="bg-surface rounded-xl border border-border-light shadow-card p-5 animate-fade-up"
            style={{ animationDelay: '200ms' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-label-md text-fg font-medium">System Health</h3>
              <span className="text-body-xs text-fg-muted">
                Last checked: {formatRelativeTime(systemHealth.lastChecked)}
              </span>
            </div>

            <div className="space-y-3">
              <SystemHealthItem
                label="API Server"
                status={systemHealth.apiStatus}
              />
              <SystemHealthItem
                label="Database"
                status={systemHealth.databaseStatus}
              />
              <SystemHealthItem
                label="Verification Service"
                status={systemHealth.verificationService}
              />
              <SystemHealthItem
                label="Payment Gateway"
                status={systemHealth.paymentGateway}
              />
            </div>
          </div>

          {/* Quick Actions */}
          <div
            className="bg-surface rounded-xl border border-border-light shadow-card p-5 animate-fade-up"
            style={{ animationDelay: '250ms' }}
          >
            <h3 className="text-label-md text-fg font-medium mb-4">Quick Actions</h3>

            <div className="space-y-2">
              <QuickActionButton
                icon={<UserAddIcon className="w-5 h-5" />}
                label="Create User"
                href="/admin/users?action=create"
              />
              <QuickActionButton
                icon={<UniversityIcon className="w-5 h-5" />}
                label="Add University"
                href="/admin/universities?action=create"
              />
              <QuickActionButton
                icon={<ChartIcon className="w-5 h-5" />}
                label="View Analytics"
                href="/admin/analytics"
              />
              <QuickActionButton
                icon={<SettingsIcon className="w-5 h-5" />}
                label="System Settings"
                href="/admin/settings"
              />
            </div>
          </div>

          {/* Platform Summary */}
          <div
            className="bg-gradient-to-br from-brand to-brand/80 rounded-xl p-5 text-white animate-fade-up"
            style={{ animationDelay: '300ms' }}
          >
            <h3 className="text-label-md font-medium mb-4">Summary</h3>
            <div className="space-y-3">
              <SummaryItem label="Active Today" value={todaySummary.newUsers.toString()} />
              <SummaryItem label="Verifications Done" value={todaySummary.verificationsCompleted.toString()} />
              <SummaryItem label="Total Revenue" value={todaySummary.revenueCollected} />
              <SummaryItem label="Pending Reviews" value={todaySummary.pendingReviews.toString()} highlight />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

// ============================================================================
// User Stat Item
// ============================================================================

interface UserStatItemProps {
  label: string
  value: number
  color: string
}

function UserStatItem({ label, value, color }: UserStatItemProps) {
  return (
    <div className="text-center p-4 bg-surface-tertiary rounded-lg">
      <p className={`text-heading-lg font-semibold ${color}`}>{value.toLocaleString()}</p>
      <p className="text-body-xs text-fg-muted mt-1">{label}</p>
    </div>
  )
}

// ============================================================================
// Status Item
// ============================================================================

interface StatusItemProps {
  label: string
  value: number
}

function StatusItem({ label, value }: StatusItemProps) {
  return (
    <div className="text-center">
      <p className="text-label-md font-medium text-fg">{value.toLocaleString()}</p>
      <p className="text-body-xs text-fg-muted">{label}</p>
    </div>
  )
}

// ============================================================================
// System Health Item
// ============================================================================

interface SystemHealthItemProps {
  label: string
  status: 'operational' | 'degraded' | 'down'
}

function SystemHealthItem({ label, status }: SystemHealthItemProps) {
  const statusConfig = {
    operational: { label: 'Operational', color: 'bg-success', pulse: false },
    degraded: { label: 'Degraded', color: 'bg-warning', pulse: true },
    down: { label: 'Down', color: 'bg-error', pulse: true },
  }

  const config = statusConfig[status]

  return (
    <div className="flex items-center justify-between">
      <span className="text-body-sm text-fg">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${config.color} ${config.pulse ? 'animate-pulse' : ''}`} />
        <span className="text-body-xs text-fg-muted">{config.label}</span>
      </div>
    </div>
  )
}

// ============================================================================
// Quick Action Button
// ============================================================================

interface QuickActionButtonProps {
  icon: React.ReactNode
  label: string
  href: string
}

function QuickActionButton({ icon, label, href }: QuickActionButtonProps) {
  return (
    <Link
      href={href}
      className="
        flex items-center gap-3 p-3
        rounded-lg
        text-fg hover:text-white
        bg-surface-tertiary hover:bg-brand
        transition-all duration-200
      "
    >
      <span className="text-fg-muted group-hover:text-white">{icon}</span>
      <span className="text-label-sm">{label}</span>
    </Link>
  )
}

// ============================================================================
// Summary Item
// ============================================================================

interface SummaryItemProps {
  label: string
  value: string
  highlight?: boolean
}

function SummaryItem({ label, value, highlight }: SummaryItemProps) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-body-sm text-white/80">{label}</span>
      <span className={`text-label-md font-semibold ${highlight ? 'text-brand-gold' : 'text-white'}`}>
        {value}
      </span>
    </div>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return date.toLocaleDateString('en-NG')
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

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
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

function RevenueIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  )
}

function UserAddIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
    </svg>
  )
}

function UniversityIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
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

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}
