'use client'

/**
 * Sponsor Dashboard Client Component
 *
 * Client-side component that handles interactivity and React Query updates.
 * Receives initial data from server component for faster initial render.
 */

import { useMemo, Suspense, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import { Button, Badge } from '@/interface/components/ui'
import { useQueryClient } from '@tanstack/react-query'
import { DashboardLayout } from '@/interface/components/layout/DashboardLayout'
import { sponsorNavigation } from '@/interface/components/layout/navigation-config'
import { signOut } from '@/lib/auth/actions'
import type { UserInfo } from '@/interface/components/layout/TopBar'
// Import hooks directly from specific files
import { useSponsorships, useSponsorshipStatistics } from '@/lib/react-query/hooks/sponsorships'
import { useWalletBalance, useTransactions } from '@/lib/react-query/hooks/wallet'

// Lazy load components
const StudentCard = dynamic(
  () => import('@/interface/components/sponsor/StudentCard').then((mod) => ({ default: mod.StudentCard })),
  {
    loading: () => <StudentRowSkeleton />,
    ssr: false,
  }
)

// ============================================================================
// Types
// ============================================================================

export interface SponsorDashboardInitialData {
  sponsorships?: {
    items: Array<{
      id: string
      sponsorId: string
      studentId: string
      status: string
      statusLabel?: string
      creditLimit?: number
      creditsUsed?: number
      creditsRemaining?: number
      commitment?: {
        amountCents: number
        currency: string
        period: string
        formatted?: string
      }
      student?: {
        id?: string
        name?: string
        email?: string
        avatarUrl?: string
      }
      createdAt: string
      updatedAt?: string
    }>
    total: number
    hasMore: boolean
  }
  statistics?: {
    totalSponsorships: number
    activeSponsorships: number
    totalCreditsUsed: number
    totalCreditsAllocated: number
  }
  wallet?: {
    available: number
    reserved: number
    total: number
  }
  transactions?: {
    items: Array<{
      id: string
      type: string
      amount: number
      description?: string
      createdAt: string
    }>
    total: number
  }
}

interface SponsorDashboardClientProps {
  initialData?: SponsorDashboardInitialData
  children?: ReactNode
  user?: UserInfo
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

function formatRelativeTime(date: Date): string {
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
              <div className="h-4 w-20 bg-surface-raised rounded animate-pulse" />
              <div className="h-7 w-24 bg-surface-raised rounded animate-pulse" />
            </div>
            <div className="w-10 h-10 bg-surface-raised rounded-xl animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  )
}

function StudentRowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="relative overflow-hidden px-5 py-4 border-b border-border-light last:border-b-0"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-surface-raised rounded-full animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-32 bg-surface-raised rounded animate-pulse" />
          <div className="h-3 w-48 bg-surface-raised rounded animate-pulse" />
        </div>
        <div className="text-right space-y-1">
          <div className="h-4 w-20 bg-surface-raised rounded animate-pulse" />
          <div className="h-3 w-24 bg-surface-raised rounded animate-pulse" />
        </div>
      </div>
    </div>
  )
}

function SidebarSkeleton() {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden bg-surface rounded-xl border border-border-light">
        <div className="px-5 py-4 border-b border-border-light flex items-center justify-between">
          <div className="h-4 w-36 bg-surface-raised rounded animate-pulse" />
          <div className="h-5 w-8 bg-surface-raised rounded-full animate-pulse" />
        </div>
      </div>
      <div className="relative overflow-hidden bg-gradient-to-br from-[#053195] to-[#041d5c] rounded-xl p-5">
        <div className="space-y-4">
          <div className="h-4 w-24 bg-white/20 rounded animate-pulse" />
          <div className="h-8 w-36 bg-white/20 rounded animate-pulse" />
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Error State Component
// ============================================================================

function DashboardError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-danger/10 flex items-center justify-center">
          <ExclamationIcon className="w-10 h-10 text-danger" />
        </div>
        <h2 className="text-heading-lg text-fg mb-2">Something went wrong</h2>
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
// Sponsor Dashboard Client Component
// ============================================================================

export function SponsorDashboardClient({ initialData, children, user }: SponsorDashboardClientProps) {
  const queryClient = useQueryClient()

  // Hydrate React Query cache with initial data if provided
  if (initialData) {
    if (initialData.sponsorships) {
      queryClient.setQueryData(['sponsorships', {}, 1, 4], initialData.sponsorships)
    }
    if (initialData.statistics) {
      queryClient.setQueryData(['sponsorships', 'statistics'], initialData.statistics)
    }
    if (initialData.wallet) {
      queryClient.setQueryData(['wallet', 'balance'], {
        available: initialData.wallet.available,
        reserved: initialData.wallet.reserved,
        total: initialData.wallet.total,
      })
    }
    if (initialData.transactions) {
      queryClient.setQueryData(['transactions', {}, 1, 5], initialData.transactions)
    }
  }

  // Fetch data from APIs (will use cached data if available)
  const {
    data: sponsorshipsData,
    isLoading: sponsorshipsLoading,
    error: sponsorshipsError,
    refetch: refetchSponsorships,
  } = useSponsorships({}, 1, 4)

  const {
    data: statsData,
    isLoading: statsLoading,
    error: statsError,
  } = useSponsorshipStatistics()

  const {
    data: walletData,
    isLoading: walletLoading,
  } = useWalletBalance()

  const {
    data: transactionsData,
    isLoading: transactionsLoading,
  } = useTransactions({}, 1, 5)

  // Derive loading and error states
  const isLoading = sponsorshipsLoading || statsLoading || walletLoading
  const hasError = sponsorshipsError || statsError
  const errorMessage = sponsorshipsError?.message || statsError?.message || 'Failed to load dashboard'

  // Compute stats from API data
  const stats: StatItem[] = useMemo(() => {
    const totalStudents = statsData?.totalSponsorships ?? 0
    const activeStudents = statsData?.activeSponsorships ?? 0
    const creditsUsed = statsData?.totalCreditsUsed ?? 0
    const creditsRemaining = (statsData?.totalCreditsAllocated ?? 0) - (statsData?.totalCreditsUsed ?? 0)

    return [
      {
        label: 'Total Students',
        value: totalStudents,
        icon: <UsersIcon className="w-5 h-5" />,
        change: totalStudents > 0 ? { value: 12, type: 'increase' as const, period: 'vs last month' } : undefined,
      },
      {
        label: 'Active Sponsorships',
        value: activeStudents,
        icon: <ActiveIcon className="w-5 h-5" />,
        change: activeStudents > 0 ? { value: 8, type: 'increase' as const, period: 'vs last month' } : undefined,
      },
      {
        label: 'Credits Used',
        value: formatCurrency(creditsUsed),
        icon: <CreditUsedIcon className="w-5 h-5" />,
      },
      {
        label: 'Credits Available',
        value: formatCurrency(creditsRemaining),
        icon: <CreditRemainingIcon className="w-5 h-5" />,
      },
    ]
  }, [statsData])

  // Get sponsorship data
  const sponsorships = useMemo(() => sponsorshipsData?.items ?? [], [sponsorshipsData?.items])
  const hasSponsorships = sponsorships.length > 0

  // Compute pending verifications count
  const pendingCount = useMemo(() => {
    return sponsorships.filter(s => s.status === 'pending').length
  }, [sponsorships])

  // If user and children are provided, this is being used as a layout wrapper
  if (user && children) {
    const handleLogout = async () => {
      await signOut()
    }
    return (
      <DashboardLayout
        user={user}
        navSections={sponsorNavigation}
        onLogout={handleLogout}
      >
        {children}
      </DashboardLayout>
    )
  }

  // Wallet data - access .naira property since available/reserved are CreditAmountDTO objects
  const availableNaira = walletData?.available?.naira ?? 0
  const reservedNaira = walletData?.reserved?.naira ?? 0
  const totalBudget = availableNaira + reservedNaira
  const creditsUsed = statsData?.totalCreditsUsed ?? 0
  const creditsRemaining = availableNaira
  const usagePercentage = totalBudget > 0 ? Math.round((creditsUsed / totalBudget) * 100) : 0

  // Handle error state (only for dashboard page, not layout)
  if (hasError && !isLoading) {
    return (
      <DashboardError
        message={errorMessage}
        onRetry={() => {
          refetchSponsorships()
        }}
      />
    )
  }

  return (
    <div className="space-y-8">
      {/* Decorative background accent */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-brand-gold/10 via-transparent to-transparent pointer-events-none -z-10" />

      {/* Welcome Section */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand-gold to-brand rounded-full" />
              <h1 className="text-heading-xl text-fg">
                Sponsor Dashboard
              </h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Manage your student sponsorships and credits
            </p>
          </div>

          {/* Primary CTAs */}
          <div className="flex items-center gap-3">
            <Link href="/sponsor/invitations">
              <Button variant="primary" size="lg" className="shadow-lg shadow-brand/20 hover:shadow-brand/30 transition-shadow">
                <InviteIcon className="w-4 h-4 mr-2" />
                Invite Student
              </Button>
            </Link>
            <Link href="/sponsor/wallet">
              <Button variant="secondary" size="lg">
                <CreditIcon className="w-4 h-4 mr-2" />
                Top Up Credits
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <Suspense fallback={<StatsGridSkeleton />}>
        <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
          {isLoading ? <StatsGridSkeleton /> : <StatsGrid stats={stats} columns={4} />}
        </section>
      </Suspense>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Sponsored Students */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-6 bg-brand rounded-full" />
              <h2 className="text-heading-md text-fg">Sponsored Students</h2>
            </div>
            <Link
              href="/sponsor/students"
              className="group flex items-center gap-1 text-label-sm text-brand hover:text-brand-dark transition-colors"
            >
              View all
              <ChevronRightIcon className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <Suspense fallback={
            <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
              {[...Array(4)].map((_, i) => (
                <StudentRowSkeleton key={i} delay={i * 50} />
              ))}
            </div>
          }>
            {isLoading ? (
              <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
                {[...Array(4)].map((_, i) => (
                  <StudentRowSkeleton key={i} delay={i * 50} />
                ))}
              </div>
            ) : hasSponsorships ? (
              <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
                <div className="divide-y divide-border-light">
                  {sponsorships.slice(0, 4).map((sponsorship, index) => {
                    // Map sponsorship status to StudentCard expected status
                    const statusMap: Record<string, 'active' | 'pending' | 'completed' | 'suspended'> = {
                      'active': 'active',
                      'accepted': 'active',
                      'pending': 'pending',
                      'suspended': 'suspended',
                      'terminated': 'completed',
                    }
                    // SponsorshipSummaryDTO uses commitment.amountCents, not creditsUsed/creditLimit
                    // Also only has studentId, not student object with name/email
                    const commitmentAmount = sponsorship.commitment?.amountCents
                      ? sponsorship.commitment.amountCents / 100
                      : 0
                    return (
                      <StudentCard
                        key={sponsorship.id}
                        id={sponsorship.id}
                        name={`Student ${sponsorship.studentId.slice(0, 8)}`}
                        email=""
                        status={statusMap[String(sponsorship.status)] || 'pending'}
                        creditsUsed={0}
                        creditsAllocated={commitmentAmount}
                        href={`/sponsor/students/${sponsorship.id}`}
                        className="animate-fade-up"
                        style={{ animationDelay: `${(index + 2) * 50}ms` }}
                      />
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-surface rounded-xl border border-border-light border-dashed p-8">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-brand-primary-subtle flex items-center justify-center">
                    <UsersIcon className="w-8 h-8 text-brand" />
                  </div>
                  <h3 className="text-label-lg text-fg mb-2">No Students Yet</h3>
                  <p className="text-body-md text-fg-muted mb-4">
                    Start sponsoring students to help them verify their documents
                  </p>
                  <Link href="/sponsor/invitations">
                    <Button variant="primary">Invite Your First Student</Button>
                  </Link>
                </div>
              </div>
            )}
          </Suspense>

          {/* Quick Actions */}
          <div className="pt-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-6 bg-brand-gold rounded-full" />
              <h2 className="text-heading-md text-fg">Quick Actions</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <QuickActionCard
                icon={<InviteIcon className="w-5 h-5" />}
                label="Invite"
                description="Send invitations"
                href="/sponsor/invitations"
                color="brand"
              />
              <QuickActionCard
                icon={<VerifyIcon className="w-5 h-5" />}
                label="Verifications"
                description="Review pending"
                href="/sponsor/verifications"
                color="success"
              />
              <QuickActionCard
                icon={<ReportIcon className="w-5 h-5" />}
                label="Reports"
                description="View analytics"
                href="/sponsor/reports"
                color="gold"
              />
              <QuickActionCard
                icon={<HelpIcon className="w-5 h-5" />}
                label="Support"
                description="Get help"
                href="/help"
                color="muted"
              />
            </div>
          </div>
        </section>

        {/* Right Column - Sidebar Widgets */}
        <aside className="space-y-6">
          <Suspense fallback={<SidebarSkeleton />}>
            {isLoading ? (
              <SidebarSkeleton />
            ) : (
              <>
                {/* Pending Activity */}
                <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden animate-fade-up" style={{ animationDelay: '150ms' }}>
                  <div className="px-5 py-4 border-b border-border-light flex items-center justify-between">
                    <h3 className="text-label-md text-fg font-medium">
                      Pending Activity
                    </h3>
                    {pendingCount > 0 && (
                      <Badge variant="warning" size="sm">
                        {pendingCount}
                      </Badge>
                    )}
                  </div>

                  {sponsorships.filter((s) => s.status === 'pending').length > 0 ? (
                    <>
                      <div className="divide-y divide-border-light">
                        {sponsorships
                          .filter((s) => s.status === 'pending')
                          .slice(0, 3)
                          .map((sponsorship) => (
                            <Link
                              key={sponsorship.id}
                              href={`/sponsor/students/${sponsorship.id}`}
                              className="block px-5 py-3 hover:bg-surface-hover transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="min-w-0">
                                  <p className="text-label-sm text-fg truncate">
                                    {`Student ${sponsorship.studentId.slice(0, 8)}`}
                                  </p>
                                  <p className="text-body-xs text-fg-muted">Awaiting acceptance</p>
                                </div>
                                <span className="text-body-xs text-fg-placeholder flex-shrink-0">
                                  {sponsorship.createdAt ? formatRelativeTime(new Date(sponsorship.createdAt)) : 'Recently'}
                                </span>
                              </div>
                            </Link>
                          ))}
                      </div>
                      <div className="px-5 py-3 border-t border-border-light bg-surface-tertiary">
                        <Link
                          href="/sponsor/students?status=pending"
                          className="text-label-sm text-brand hover:underline"
                        >
                          View all pending
                        </Link>
                      </div>
                    </>
                  ) : (
                    <div className="px-5 py-8 text-center">
                      <CheckCircleIcon className="w-10 h-10 text-success mx-auto mb-2" />
                      <p className="text-body-sm text-fg-muted">No pending items</p>
                    </div>
                  )}
                </div>

                {/* Credit Summary Card */}
                <div
                  className="relative overflow-hidden bg-gradient-to-br from-[#053195] to-[#041d5c] rounded-xl p-5 animate-fade-up"
                  style={{ animationDelay: '200ms' }}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                  <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

                  <div className="relative">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-label-md text-white/80 font-medium">Credit Balance</h3>
                      <div className="p-2 rounded-lg bg-white/10">
                        <WalletIcon className="w-5 h-5 text-white" />
                      </div>
                    </div>

                    <p className="text-heading-xl text-white font-bold tabular-nums mb-4">
                      {formatCurrency(creditsRemaining)}
                    </p>

                    <div className="space-y-3">
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-gold to-white rounded-full transition-all duration-500"
                          style={{ width: `${100 - usagePercentage}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-body-xs">
                        <span className="text-white/60">
                          Used: {formatCurrency(creditsUsed)}
                        </span>
                        <span className="text-brand-gold">
                          {100 - usagePercentage}% available
                        </span>
                      </div>
                    </div>

                    <Link href="/sponsor/wallet" className="block mt-4">
                      <Button variant="secondary" size="sm" className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20">
                        Manage Credits
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Recent Transactions */}
                {!transactionsLoading && transactionsData?.items && transactionsData.items.length > 0 && (
                  <div className="bg-surface rounded-xl border border-border-light p-5 animate-fade-up" style={{ animationDelay: '250ms' }}>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-label-md text-fg">Recent Transactions</h3>
                      <Link href="/sponsor/wallet" className="text-label-xs text-brand hover:underline">
                        View all
                      </Link>
                    </div>
                    <div className="space-y-3">
                      {transactionsData.items.slice(0, 3).map((tx) => {
                        // Map transactionType to display type
                        const txType = String(tx.transactionType).toLowerCase()
                        const isCredit = txType === 'credit' || txType === 'refund' || txType === 'release'
                        const amountNaira = tx.amountKobo / 100

                        return (
                          <div key={tx.id} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                isCredit
                                  ? 'bg-success/10 text-success'
                                  : 'bg-danger/10 text-danger'
                              }`}>
                                {isCredit ? (
                                  <ArrowDownIcon className="w-4 h-4" />
                                ) : (
                                  <ArrowUpIcon className="w-4 h-4" />
                                )}
                              </div>
                              <div>
                                <p className="text-label-xs text-fg truncate max-w-[120px]">
                                  {tx.description || txType}
                                </p>
                                <p className="text-body-xs text-fg-muted">
                                  {formatRelativeTime(new Date(tx.createdAt))}
                                </p>
                              </div>
                            </div>
                            <span className={`text-label-sm tabular-nums ${
                              isCredit
                                ? 'text-success'
                                : 'text-fg'
                            }`}>
                              {isCredit ? '+' : '-'}
                              {formatCurrency(amountNaira)}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </Suspense>
        </aside>
      </div>
    </div>
  )
}

// ============================================================================
// Quick Action Card
// ============================================================================

interface QuickActionCardProps {
  icon: React.ReactNode
  label: string
  description: string
  href?: string
  onClick?: () => void
  color?: 'brand' | 'success' | 'gold' | 'muted'
}

function QuickActionCard({ icon, label, description, href, onClick, color = 'brand' }: QuickActionCardProps) {
  const colorClasses = {
    brand: 'bg-brand-primary-subtle text-brand group-hover:bg-brand group-hover:text-white',
    success: 'bg-success/10 text-success group-hover:bg-success group-hover:text-white',
    gold: 'bg-brand-gold/10 text-brand-gold group-hover:bg-brand-gold group-hover:text-white',
    muted: 'bg-surface-tertiary text-fg-muted group-hover:bg-fg-muted group-hover:text-white',
  }

  const content = (
    <>
      <span className={`p-2.5 rounded-xl transition-all duration-200 ${colorClasses[color]}`}>
        {icon}
      </span>
      <div className="text-left">
        <span className="text-label-sm text-fg block">{label}</span>
        <span className="text-body-xs text-fg-muted">{description}</span>
      </div>
    </>
  )

  const className = `
    group
    flex items-center gap-3
    p-3
    bg-surface rounded-xl
    border border-border-light
    hover:border-border hover:shadow-card
    transition-all duration-200
    cursor-pointer
  `

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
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
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function CreditUsedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.125c0 .621-.504 1.125-1.125 1.125h-4.5M7.5 15H9m-1.5 0v4.5M9 15v4.5m0-4.5h1.5m-1.5 0H7.5m6-4.5v6m0 0h-1.5m1.5 0h1.5m-6 0H12m-1.5 0H9m1.5 0v6m0-6v.75c0 .414.336.75.75.75h.75M15 15h1.5m-1.5 0v6m0-6v.75c0 .414.336.75.75.75H18m-1.5-6H18m-1.5 0H15" />
    </svg>
  )
}

function CreditRemainingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
    </svg>
  )
}

function InviteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
    </svg>
  )
}

function CreditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.125c0 .621-.504 1.125-1.125 1.125h-4.5M7.5 15H9m-1.5 0v4.5M9 15v4.5m0-4.5h1.5m-1.5 0H7.5m6-4.5v6m0 0h-1.5m1.5 0h1.5m-6 0H12m-1.5 0H9m1.5 0v6m0-6v.75c0 .414.336.75.75.75h.75M15 15h1.5m-1.5 0v6m0-6v.75c0 .414.336.75.75.75H18m-1.5-6H18m-1.5 0H15" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

function ReportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  )
}

function HelpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
    </svg>
  )
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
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

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
    </svg>
  )
}

function ArrowDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3" />
    </svg>
  )
}

function ArrowUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
    </svg>
  )
}
