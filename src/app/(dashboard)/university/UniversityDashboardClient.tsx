'use client'

/**
 * University Dashboard Client Component
 *
 * Client-side component that handles interactivity and React Query updates.
 * Receives initial data from server component for faster initial render.
 */

import { useMemo, Suspense } from 'react'
import Link from 'next/link'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import { Button, Badge } from '@/interface/components/ui'
import { useQueryClient } from '@tanstack/react-query'
// Import hooks directly from specific files
import { useUniversityAnalytics } from '@/lib/react-query/hooks/university'
import { useApplications } from '@/lib/react-query/hooks/applications'
import { useVerificationQueue } from '@/lib/react-query/hooks/verifications'

// Components are rendered inline, no lazy loading needed

// ============================================================================
// Types
// ============================================================================

export interface UniversityDashboardInitialData {
  analytics?: {
    overview: {
      totalApplications: number
      applicationsChange: number
      verificationsCompleted: number
      verificationsChange: number
      activeStudents: number
      studentsChange: number
      pendingReviews: number
      pendingChange: number
    }
  }
  applications?: {
    items: Array<{
      id: string
      studentName: string
      program: string
      status: string
      documents: Array<{
        status: string
      }>
      submittedAt: string
    }>
    total: number
  }
  verifications?: {
    items: Array<{
      id: string
      studentName?: string
      documentType?: string
      status: string
      createdAt: string
    }>
    total: number
  }
}

interface UniversityDashboardClientProps {
  initialData?: UniversityDashboardInitialData
  user?: {
    name: string
    email: string
    role: 'university'
    avatarUrl?: string
    initials: string
  }
  children?: React.ReactNode
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

function getStatusBadge(status: string) {
  const config: Record<string, { variant: 'warning' | 'success' | 'danger' | 'secondary' | 'info'; label: string }> = {
    pending: { variant: 'warning', label: 'Pending' },
    verified: { variant: 'success', label: 'Verified' },
    rejected: { variant: 'danger', label: 'Rejected' },
    under_review: { variant: 'info', label: 'Under Review' },
    approved: { variant: 'success', label: 'Approved' },
  }
  return config[status] || { variant: 'secondary' as const, label: status }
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
              <div className="h-4 w-24 bg-surface-raised rounded animate-pulse" />
              <div className="h-7 w-20 bg-surface-raised rounded animate-pulse" />
            </div>
            <div className="w-10 h-10 bg-surface-raised rounded-xl animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  )
}

function VerificationsSkeleton() {
  return (
    <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
      <div className="divide-y divide-border-light">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 bg-surface-raised rounded animate-pulse" />
                <div className="h-3 w-24 bg-surface-raised rounded animate-pulse" />
              </div>
              <div className="h-5 w-16 bg-surface-raised rounded-full animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ApplicationsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {[...Array(4)].map((_, i) => (
        <div
          key={i}
          className="bg-surface rounded-xl border border-border-light shadow-card p-5"
        >
          <div className="space-y-3">
            <div className="h-5 w-32 bg-surface-raised rounded animate-pulse" />
            <div className="h-3 w-24 bg-surface-raised rounded animate-pulse" />
            <div className="h-2 w-full bg-surface-raised rounded-full animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// University Dashboard Client Component
// ============================================================================

export function UniversityDashboardClient({ initialData, user: _user, children }: UniversityDashboardClientProps) {
  const queryClient = useQueryClient()

  // Hydrate React Query cache with initial data if provided
  if (initialData) {
    if (initialData.analytics) {
      queryClient.setQueryData(['university', 'analytics'], {
        overview: initialData.analytics.overview,
        applicationsByStatus: [],
        applicationsOverTime: [],
        topPrograms: [],
        demographics: [],
      })
    }
    if (initialData.applications) {
      queryClient.setQueryData(['applications', 'list', { status: 'pending' }, 1, 10], initialData.applications)
    }
    if (initialData.verifications) {
      queryClient.setQueryData(['verifications', 'queue'], initialData.verifications)
    }
  }

  // Fetch data from APIs (will use cached data if available)
  const { data: analyticsData, isLoading: analyticsLoading } = useUniversityAnalytics()
  const { data: applicationsData, isLoading: applicationsLoading } = useApplications({ status: 'pending' }, 1, 4)
  const { data: verificationsData, isLoading: verificationsLoading } = useVerificationQueue()

  const isLoading = analyticsLoading || applicationsLoading || verificationsLoading

  // Compute stats from analytics data
  // NOTE: All hooks must be called before any early returns to follow Rules of Hooks
  const stats: StatItem[] = useMemo(() => {
    const overview = analyticsData?.overview || initialData?.analytics?.overview
    if (!overview) {
      return [
        { label: 'Total Applications', value: 0, icon: <ApplicationsIcon className="w-5 h-5" /> },
        { label: 'Documents Verified', value: 0, icon: <VerifiedIcon className="w-5 h-5" /> },
        { label: 'Pending Reviews', value: 0, icon: <ClockIcon className="w-5 h-5" /> },
        { label: 'Active Students', value: 0, icon: <StudentsIcon className="w-5 h-5" /> },
      ]
    }

    return [
      {
        label: 'Total Applications',
        value: overview.totalApplications,
        icon: <ApplicationsIcon className="w-5 h-5" />,
        change: {
          value: Math.abs(overview.applicationsChange),
          type: overview.applicationsChange > 0 ? 'increase' as const : overview.applicationsChange < 0 ? 'decrease' as const : 'neutral' as const,
          period: 'vs last month',
        },
      },
      {
        label: 'Documents Verified',
        value: overview.verificationsCompleted,
        icon: <VerifiedIcon className="w-5 h-5" />,
        change: {
          value: Math.abs(overview.verificationsChange),
          type: overview.verificationsChange > 0 ? 'increase' as const : overview.verificationsChange < 0 ? 'decrease' as const : 'neutral' as const,
          period: 'vs last month',
        },
      },
      {
        label: 'Pending Reviews',
        value: overview.pendingReviews,
        icon: <ClockIcon className="w-5 h-5" />,
        change: {
          value: Math.abs(overview.pendingChange),
          type: overview.pendingChange > 0 ? 'increase' as const : overview.pendingChange < 0 ? 'decrease' as const : 'neutral' as const,
          period: 'vs last week',
        },
      },
      {
        label: 'Active Students',
        value: overview.activeStudents,
        icon: <StudentsIcon className="w-5 h-5" />,
        change: {
          value: Math.abs(overview.studentsChange),
          type: overview.studentsChange > 0 ? 'increase' as const : overview.studentsChange < 0 ? 'decrease' as const : 'neutral' as const,
          period: 'no change',
        },
      },
    ]
  }, [analyticsData, initialData])

  // Get recent verifications
  const recentVerifications = useMemo(() => {
    return verificationsData?.items?.slice(0, 5) || initialData?.verifications?.items?.slice(0, 5) || []
  }, [verificationsData, initialData])

  // Get pending applications
  const pendingApplications = useMemo(() => {
    return applicationsData?.items?.slice(0, 4) || initialData?.applications?.items?.slice(0, 4) || []
  }, [applicationsData, initialData])

  // If children are provided, this is being used as a layout wrapper
  // This early return is placed AFTER all hooks to follow Rules of Hooks
  if (children) {
    return <>{children}</>
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Welcome, <span className="text-brand">University of Lagos</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage applications and verify student documents
            </p>
          </div>

          {/* Primary CTAs */}
          <div className="flex items-center gap-3">
            <Link href="/university/verify">
              <Button variant="primary" size="lg">
                <VerifyIcon className="w-4 h-4 mr-2" />
                Verify Documents
              </Button>
            </Link>
            <Link href="/university/applications">
              <Button variant="secondary" size="lg">
                <ApplicationsIcon className="w-4 h-4 mr-2" />
                View Applications
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <Suspense fallback={<StatsGridSkeleton />}>
        <section>
          {isLoading ? <StatsGridSkeleton /> : <StatsGrid stats={stats} columns={4} />}
        </section>
      </Suspense>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Verifications */}
        <section className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-md text-fg">Recent Verifications</h2>
            <Link
              href="/university/verify"
              className="text-label-sm text-brand hover:underline"
            >
              View all
            </Link>
          </div>

          <Suspense fallback={<VerificationsSkeleton />}>
            {isLoading ? (
              <VerificationsSkeleton />
            ) : recentVerifications.length > 0 ? (
              <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
                <div className="divide-y divide-border-light">
                  {recentVerifications.map((verification, index) => {
                    // PendingReviewDTO doesn't have status - items in queue are implicitly pending
                    const verificationStatus = (verification as { status?: string }).status ?? 'pending'
                    const statusConfig = getStatusBadge(verificationStatus)
                    // Handle both PendingReviewDTO (verificationId) and initial data (id)
                    const verificationId = (verification as { id?: string }).id ?? (verification as { verificationId?: string }).verificationId ?? index.toString()
                    return (
                      <div
                        key={verificationId}
                        className="p-4 hover:bg-surface-hover transition-colors animate-fade-up"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-label-sm text-fg truncate">
                              {(verification as { studentName?: string }).studentName || 'Student'}
                            </p>
                            <p className="text-body-xs text-fg-muted mt-0.5">
                              {(verification as { documentType?: string }).documentType || 'Document'}
                            </p>
                          </div>
                          <Badge variant={statusConfig.variant} size="sm">
                            {statusConfig.label}
                          </Badge>
                        </div>
                        <p className="text-body-xs text-fg-placeholder mt-2">
                          {formatRelativeTime(new Date(verification.createdAt))}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-surface rounded-xl border border-border-light border-dashed p-8 text-center">
                <p className="text-body-sm text-fg-muted">No recent verifications</p>
              </div>
            )}
          </Suspense>
        </section>

        {/* Right Column - Pending Applications */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-md text-fg">Pending Applications</h2>
            <Link
              href="/university/applications?status=pending"
              className="text-label-sm text-brand hover:underline"
            >
              View all
            </Link>
          </div>

          <Suspense fallback={<ApplicationsSkeleton />}>
            {isLoading ? (
              <ApplicationsSkeleton />
            ) : pendingApplications.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pendingApplications.map((application, index) => {
                  const statusConfig = getStatusBadge(application.status)
                  // Handle both initial data (with documents array) and ApplicationSummaryDTO (with documentCount)
                  const appWithDocs = application as { documents?: { status: string }[] }
                  const appSummary = application as { documentCount?: number; fundingProgress?: number; studentId?: string; programId?: string }
                  const verifiedCount = appWithDocs.documents?.filter((d) => d.status === 'verified').length || 0
                  const documentsCount = appWithDocs.documents?.length || appSummary.documentCount || 0
                  const verificationProgress = appSummary.fundingProgress ?? (documentsCount > 0 ? (verifiedCount / documentsCount) * 100 : 0)

                  // Handle both initial data (studentName, program) and DTO (studentId, programId)
                  const studentName = (application as { studentName?: string }).studentName || `Student ${appSummary.studentId?.slice(0, 8) || ''}`
                  const program = (application as { program?: string }).program || `Program ${appSummary.programId?.slice(0, 8) || ''}`

                  return (
                    <Link
                      key={application.id}
                      href={`/university/applications/${application.id}`}
                      className="
                        group
                        bg-surface rounded-xl
                        border border-border-light
                        shadow-card hover:shadow-card-hover
                        p-5
                        transition-all duration-200
                        hover:-translate-y-1
                        animate-fade-up
                      "
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-label-md text-fg font-medium truncate group-hover:text-brand transition-colors">
                            {studentName}
                          </p>
                          <p className="text-body-sm text-fg-muted mt-0.5">
                            {program}
                          </p>
                        </div>
                        <Badge variant={statusConfig.variant} size="sm">
                          {statusConfig.label}
                        </Badge>
                      </div>

                      {/* Document verification progress */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-body-xs">
                          <span className="text-fg-muted">Progress</span>
                          <span className="text-fg font-medium">
                            {Math.round(verificationProgress)}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand rounded-full transition-all duration-300"
                            style={{ width: `${verificationProgress}%` }}
                          />
                        </div>
                      </div>

                      <p className="text-body-xs text-fg-placeholder mt-3">
                        Submitted {formatRelativeTime(new Date(application.submittedAt || (application as { createdAt?: string }).createdAt || new Date().toISOString()))}
                      </p>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="bg-surface rounded-xl border border-border-light border-dashed p-8 text-center">
                <p className="text-body-sm text-fg-muted">No pending applications</p>
              </div>
            )}
          </Suspense>
        </section>
      </div>

      {/* Quick Actions */}
      <section className="animate-fade-up" style={{ animationDelay: '200ms' }}>
        <h2 className="text-heading-md text-fg mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <QuickActionCard
            icon={<BatchVerifyIcon className="w-6 h-6" />}
            label="Batch Verify"
            href="/university/verify?mode=batch"
          />
          <QuickActionCard
            icon={<ProgramsIcon className="w-6 h-6" />}
            label="Manage Programs"
            href="/university/programs"
          />
          <QuickActionCard
            icon={<ReportsIcon className="w-6 h-6" />}
            label="View Reports"
            href="/university/reports"
          />
          <QuickActionCard
            icon={<StudentsIcon className="w-6 h-6" />}
            label="Active Students"
            href="/university/students"
          />
        </div>
      </section>
    </div>
  )
}

// ============================================================================
// Quick Action Card
// ============================================================================

interface QuickActionCardProps {
  icon: React.ReactNode
  label: string
  href?: string
  onClick?: () => void
}

function QuickActionCard({ icon, label, href, onClick }: QuickActionCardProps) {
  const content = (
    <>
      <span className="p-3 rounded-xl bg-brand-primary-subtle text-brand mb-3 group-hover:bg-brand group-hover:text-white group-hover:scale-110 transition-all">
        {icon}
      </span>
      <span className="text-label-sm text-fg group-hover:text-brand transition-colors">
        {label}
      </span>
    </>
  )

  const className = `
    group
    flex flex-col items-center justify-center
    p-5
    bg-surface rounded-xl
    border border-border-light
    shadow-card hover:shadow-card-hover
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

function ApplicationsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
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

function StudentsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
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

function BatchVerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ProgramsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  )
}

function ReportsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  )
}
