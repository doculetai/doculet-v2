'use client'

/**
 * Student Dashboard Client Component
 *
 * Client-side component that handles interactivity and React Query updates.
 * Receives initial data from server component for faster initial render.
 */

import { useMemo, Suspense, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import { Button } from '@/interface/components/ui'
import {
  EmptyState,
  type Transaction as UITransaction,
} from '@/interface/components/student'
// Import hooks directly from specific files
import { useDocuments } from '@/lib/react-query/hooks/documents'
import { useWalletBalance, useTransactions } from '@/lib/react-query/hooks/wallet'
import { useMySponsors } from '@/lib/react-query/hooks/sponsorships'
import { useQueryClient } from '@tanstack/react-query'

// Lazy load components that are conditionally rendered
const DocumentCard = dynamic(
  () => import('@/interface/components/student/DocumentCard').then((mod) => ({ default: mod.DocumentCard })),
  {
    loading: () => <DocumentCardSkeleton />,
    ssr: false,
  }
)

const SponsorCard = dynamic(
  () => import('@/interface/components/student/SponsorCard').then((mod) => ({ default: mod.SponsorCard })),
  {
    loading: () => (
      <div className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-surface-raised rounded-full animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 bg-surface-raised rounded animate-pulse" />
            <div className="h-3 w-20 bg-surface-raised rounded animate-pulse" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-2 w-full bg-surface-raised rounded-full animate-pulse" />
          <div className="flex justify-between">
            <div className="h-3 w-20 bg-surface-raised rounded animate-pulse" />
            <div className="h-3 w-16 bg-surface-raised rounded animate-pulse" />
          </div>
        </div>
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
      </div>
    ),
    ssr: false,
  }
)

// Lazy load WalletPreview
const WalletPreview = dynamic(
  () => import('@/interface/components/student/WalletPreview').then((mod) => ({ default: mod.WalletPreview })),
  {
    loading: () => (
      <div className="relative overflow-hidden bg-gradient-to-br from-[#053195] to-[#041d5c] rounded-xl p-5">
        <div className="space-y-4">
          <div className="h-3 w-20 bg-white/20 rounded animate-pulse" />
          <div className="h-8 w-32 bg-white/20 rounded animate-pulse" />
          <div className="h-10 w-full bg-white/10 rounded-lg animate-pulse" />
        </div>
        <div className="mt-4 space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-10 w-full bg-white/10 rounded animate-pulse" />
          ))}
        </div>
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      </div>
    ),
    ssr: false,
  }
)

// ============================================================================
// Types
// ============================================================================

export interface StudentDashboardInitialData {
  documents?: {
    items: Array<{
      id: string
      fileName: string
      type: string
      status: string
      createdAt: string
      updatedAt: string
      metadata?: {
        extractedFields?: {
          issuer?: string
        }
      }
      verificationId?: string
    }>
    total: number
    hasMore: boolean
  }
  wallet?: {
    available: number
    reserved: number
    total: number
  }
  sponsors?: {
    items: Array<{
      id: string
      sponsor?: {
        name?: string
        organization?: boolean
      }
      creditsRemaining: number
      creditLimit: number
      status: string
    }>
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

interface StudentDashboardClientProps {
  initialData?: StudentDashboardInitialData
  user?: {
    name: string
    email: string
    role: 'student'
    avatarUrl?: string
    initials: string
  }
  children?: ReactNode
}

// ============================================================================
// Loading Skeleton Components
// ============================================================================

function StatsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[...Array(3)].map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-3 flex-1">
              <div className="h-4 w-24 bg-surface-raised rounded animate-pulse" />
              <div className="h-8 w-16 bg-surface-raised rounded animate-pulse" />
              <div className="h-3 w-32 bg-surface-raised rounded animate-pulse" />
            </div>
            <div className="w-10 h-10 bg-surface-raised rounded-xl animate-pulse" />
          </div>
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>
      ))}
    </div>
  )
}

function DocumentCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 bg-surface-raised rounded-lg animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/4 bg-surface-raised rounded animate-pulse" />
          <div className="h-3 w-1/2 bg-surface-raised rounded animate-pulse" />
          <div className="h-5 w-20 bg-surface-raised rounded-full animate-pulse mt-2" />
        </div>
      </div>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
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
// Student Dashboard Client Component
// ============================================================================

export function StudentDashboardClient({ initialData, user: _user, children }: StudentDashboardClientProps) {
  const queryClient = useQueryClient()
  const router = useRouter()

  // Hydrate React Query cache with initial data if provided
  if (initialData) {
    if (initialData.documents) {
      queryClient.setQueryData(['documents', {}, 1, 4], initialData.documents)
    }
    if (initialData.wallet) {
      queryClient.setQueryData(['wallet', 'balance'], {
        available: initialData.wallet.available,
        reserved: initialData.wallet.reserved,
        total: initialData.wallet.total,
      })
    }
    if (initialData.sponsors) {
      queryClient.setQueryData(['sponsorships', 'my-sponsors'], initialData.sponsors)
    }
    if (initialData.transactions) {
      queryClient.setQueryData(['transactions', {}, 1, 5], initialData.transactions)
    }
  }

  // Fetch data from APIs (will use cached data if available)
  const {
    data: documentsData,
    isLoading: documentsLoading,
    error: documentsError,
    refetch: refetchDocuments,
  } = useDocuments({}, 1, 4)

  const {
    data: walletData,
    isLoading: walletLoading,
    error: walletError,
  } = useWalletBalance()

  const {
    data: sponsorsData,
    isLoading: sponsorsLoading,
    error: sponsorsError,
  } = useMySponsors()

  const {
    data: transactionsData,
    isLoading: _transactionsLoading,
  } = useTransactions({}, 1, 5)

  // Derive loading and error states
  const isLoading = documentsLoading || walletLoading || sponsorsLoading
  const hasError = documentsError || walletError || sponsorsError
  const errorMessage =
    documentsError?.message || walletError?.message || sponsorsError?.message || 'Failed to load dashboard'

  // Compute stats from documents data
  const stats: StatItem[] = useMemo(() => {
    if (!documentsData?.items) {
      return [
        { label: 'Total Documents', value: 0, icon: <DocumentIcon className="w-5 h-5" /> },
        { label: 'Verified', value: 0, icon: <VerifiedIcon className="w-5 h-5" /> },
        { label: 'Pending', value: 0, icon: <ClockIcon className="w-5 h-5" /> },
      ]
    }

    const documents = documentsData.items
    const total = documentsData.total
    const verified = documents.filter((d) => d.status === 'verified').length
    const pending = documents.filter((d) => d.status === 'uploading' || d.status === 'uploaded' || d.status === 'processing').length

    return [
      {
        label: 'Total Documents',
        value: total,
        icon: <DocumentIcon className="w-5 h-5" />,
        change: total > 0 ? { value: 12, type: 'increase' as const, period: 'this month' } : undefined,
      },
      {
        label: 'Verified',
        value: verified,
        icon: <VerifiedIcon className="w-5 h-5" />,
        change: verified > 0 ? { value: 8, type: 'increase' as const, period: 'this month' } : undefined,
      },
      {
        label: 'Pending Review',
        value: pending,
        icon: <ClockIcon className="w-5 h-5" />,
        change: pending > 0 ? { value: pending, type: 'neutral' as const, period: 'awaiting' } : undefined,
      },
    ]
  }, [documentsData])

  // Transform transactions for UI component
  const recentTransactions: UITransaction[] = useMemo(() => {
    if (!transactionsData?.items) return []
    return transactionsData.items.slice(0, 3).map((t) => {
      const txType = String(t.transactionType).toLowerCase()
      return {
        id: t.id,
        type: (txType === 'credit' || txType === 'refund' || txType === 'release') ? 'credit' : 'debit',
        amount: t.amountKobo / 100,
        description: t.description || `${t.transactionType} transaction`,
        timestamp: new Date(t.createdAt),
      }
    })
  }, [transactionsData])

  // Get primary sponsor
  const primarySponsor = sponsorsData?.items?.[0]
  const hasSponsor = !!primarySponsor

  // Document data
  const documents = documentsData?.items ?? []
  const hasDocuments = documents.length > 0

  // If children are provided, this is being used as a layout wrapper
  if (children) {
    return <>{children}</>
  }

  // Handle error state
  if (hasError && !isLoading) {
    return (
      <DashboardError
        message={errorMessage}
        onRetry={() => {
          refetchDocuments()
        }}
      />
    )
  }

  return (
    <div className="space-y-8">
      {/* Decorative background accent */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-brand-primary-subtle/30 via-transparent to-transparent pointer-events-none -z-10" />

      {/* Welcome Section */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand to-brand-gold rounded-full" />
              <h1 className="text-heading-xl text-fg">
                Welcome back
              </h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Your document verification dashboard
            </p>
          </div>

          {/* Primary CTAs */}
          <div className="flex items-center gap-3">
            <Link href="/student/documents/upload">
              <Button variant="primary" size="lg" className="shadow-lg shadow-brand/20 hover:shadow-brand/30 transition-shadow">
                <UploadIcon className="w-4 h-4 mr-2" />
                Upload Document
              </Button>
            </Link>
            <Link href="/student/verifications">
              <Button variant="secondary" size="lg">
                <VerifyIcon className="w-4 h-4 mr-2" />
                Request Verification
              </Button>
            </Link>
            <Link href="/student/brex-dashboard">
              <Button variant="secondary" size="lg">
                New Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <Suspense fallback={<StatsGridSkeleton />}>
        <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
          {isLoading ? <StatsGridSkeleton /> : <StatsGrid stats={stats} columns={3} />}
        </section>
      </Suspense>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Documents */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-6 bg-brand rounded-full" />
              <h2 className="text-heading-md text-fg">Recent Documents</h2>
            </div>
            <Link
              href="/student/documents"
              className="group flex items-center gap-1 text-label-sm text-brand hover:text-brand-dark transition-colors"
            >
              View all
              <ChevronRightIcon className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <Suspense fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <DocumentCardSkeleton key={i} delay={i * 50} />
              ))}
            </div>
          }>
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => (
                  <DocumentCardSkeleton key={i} delay={i * 50} />
                ))}
              </div>
            ) : hasDocuments ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {documents.slice(0, 4).map((doc, index) => (
                  <DocumentCard
                    key={doc.id}
                    id={doc.id}
                    title={doc.name ?? doc.fileName}
                    type={(doc.documentType ?? 'other') as 'bank_statement' | 'id_document' | 'transcript' | 'academic' | 'other'}
                    status={doc.status === 'processing' ? 'in_review' : doc.status === 'verified' ? 'verified' : doc.status === 'rejected' ? 'rejected' : doc.status === 'expired' ? 'expired' : 'pending'}
                    uploadedAt={new Date(doc.createdAt)}
                    verifiedAt={doc.hasVerification ? new Date(doc.createdAt) : undefined}
                    href={`/student/documents/${doc.id}`}
                    className="animate-fade-up hover:border-brand/30 transition-colors"
                    style={{ animationDelay: `${(index + 2) * 50}ms` }}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-surface rounded-xl border border-border-light border-dashed p-8">
                <EmptyState
                  variant="documents"
                  actionLabel="Upload your first document"
                  actionHref="/student/documents/upload"
                />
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
                icon={<ShareIcon className="w-5 h-5" />}
                label="Share"
                description="Send documents"
                href="/student/share"
                color="brand"
              />
              <QuickActionCard
                icon={<HistoryIcon className="w-5 h-5" />}
                label="History"
                description="Past verifications"
                href="/student/verifications"
                color="success"
              />
              <QuickActionCard
                icon={<WalletIcon className="w-5 h-5" />}
                label="Top Up"
                description="Add credits"
                href="/student/wallet"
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
          <Suspense fallback={
            <div className="space-y-6">
              <div className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-surface-raised rounded-full animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-surface-raised rounded animate-pulse" />
                    <div className="h-3 w-20 bg-surface-raised rounded animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          }>
            {isLoading || sponsorsLoading ? null : (
              <>
                {/* Sponsor Section */}
                {hasSponsor ? (
                  <SponsorCard
                    sponsorName={primarySponsor.relationshipLabel ?? 'Sponsor'}
                    sponsorType="individual"
                    remainingCredits={primarySponsor.commitment?.amountCents ?? 0}
                    totalCredits={primarySponsor.commitment?.amountCents ?? 0}
                    attestationStatus={
                      primarySponsor.status === 'accepted'
                        ? 'approved'
                        : primarySponsor.status === 'pending'
                        ? 'pending'
                        : 'not_requested'
                    }
                    onViewDetails={() => {
                      router.push(`/student/sponsors/${primarySponsor.id}`)
                    }}
                    className="animate-fade-up"
                  />
                ) : (
                  <div className="bg-gradient-to-br from-surface to-surface-tertiary rounded-xl border border-border-light p-5 animate-fade-up">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center">
                        <SponsorIcon className="w-5 h-5 text-brand" />
                      </div>
                      <div>
                        <h3 className="text-label-md text-fg">No Sponsor Yet</h3>
                        <p className="text-body-xs text-fg-muted">Get credits for verifications</p>
                      </div>
                    </div>
                    <p className="text-body-sm text-fg-muted mb-4">
                      Connect with a sponsor to receive verification credits and unlock premium features.
                    </p>
                    <Link href="/student/sponsors">
                      <Button variant="secondary" size="sm" className="w-full">
                        Find Sponsors
                      </Button>
                    </Link>
                  </div>
                )}

                {/* Wallet Preview */}
                {walletLoading ? null : (
                  <Suspense
                    fallback={
                      <div className="relative overflow-hidden bg-gradient-to-br from-[#053195] to-[#041d5c] rounded-xl p-5">
                        <div className="space-y-4">
                          <div className="h-3 w-20 bg-white/20 rounded animate-pulse" />
                          <div className="h-8 w-32 bg-white/20 rounded animate-pulse" />
                          <div className="h-10 w-full bg-white/10 rounded-lg animate-pulse" />
                        </div>
                      </div>
                    }
                  >
                    <WalletPreview
                      balance={walletData?.available?.naira ?? 0}
                      pendingBalance={walletData?.reserved?.naira ?? 0}
                      transactions={recentTransactions}
                      onTopUp={() => {
                        router.push('/student/wallet')
                      }}
                      className="animate-fade-up"
                    />
                  </Suspense>
                )}

                {/* Trust Score Preview */}
                <div className="bg-surface rounded-xl border border-border-light p-5 animate-fade-up" style={{ animationDelay: '250ms' }}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-label-md text-fg">Trust Score</h3>
                    <Link href="/student/trust-score" className="text-label-xs text-brand hover:underline">
                      Details
                    </Link>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16">
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                        <circle
                          cx="18"
                          cy="18"
                          r="15.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          className="text-surface-tertiary"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeDasharray={`${hasDocuments ? 75 : 0} 100`}
                          strokeLinecap="round"
                          className="text-success transition-all duration-1000"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-label-lg text-fg font-semibold">
                        {hasDocuments ? 75 : 0}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-body-sm text-fg-muted">
                        {hasDocuments
                          ? 'Good standing. Upload more verified documents to improve.'
                          : 'Upload documents to build your trust score.'}
                      </p>
                    </div>
                  </div>
                </div>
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

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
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

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
    </svg>
  )
}

function HistoryIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function SponsorIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}
