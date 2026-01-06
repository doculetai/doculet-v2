'use client'

/**
 * University Applications Page
 *
 * Displays a student's submitted university applications with:
 * - Status filtering (pending, under_review, accepted, rejected)
 * - Application details (university, program, dates)
 * - Empty state for no applications
 * - Link to apply to new universities
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useApplications,
  type ApplicationFilters,
} from '@/lib/react-query/hooks/index'
import type { ApplicationSummaryDTO } from '@/application/dto'

// ============================================================================
// Types
// ============================================================================

type Application = ApplicationSummaryDTO
type ApplicationStatus = 'draft' | 'submitted' | 'under_review' | 'documents_requested' | 'waitlisted' | 'accepted' | 'rejected' | 'enrolled' | 'withdrawn'
type FilterStatus = 'all' | ApplicationStatus

// ============================================================================
// Status Configuration
// ============================================================================

const statusConfig: Record<ApplicationStatus, { label: string; variant: 'warning' | 'info' | 'success' | 'danger' | 'secondary' }> = {
  draft: { label: 'Draft', variant: 'secondary' },
  submitted: { label: 'Submitted', variant: 'warning' },
  under_review: { label: 'Under Review', variant: 'info' },
  documents_requested: { label: 'Docs Requested', variant: 'warning' },
  waitlisted: { label: 'Waitlisted', variant: 'info' },
  accepted: { label: 'Accepted', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  enrolled: { label: 'Enrolled', variant: 'success' },
  withdrawn: { label: 'Withdrawn', variant: 'secondary' },
}

// ============================================================================
// Applications Page Component
// ============================================================================

export default function ApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [page, setPage] = useState(1)

  // Build filters for API
  // Note: API filter only supports 'pending' | 'under_review' | 'approved' | 'rejected'
  const filters: ApplicationFilters = useMemo(() => {
    const f: ApplicationFilters = {}
    if (statusFilter !== 'all') {
      // Cast to any since page supports more statuses than API filter
      f.status = statusFilter as 'pending' | 'under_review' | 'approved' | 'rejected'
    }
    return f
  }, [statusFilter])

  // Fetch applications from API
  const {
    data: applicationsData,
    isLoading,
    error,
  } = useApplications(filters, page, 20)

  const applications = useMemo(
    () => applicationsData?.items ?? [],
    [applicationsData?.items]
  )
  const hasMore = applicationsData?.hasMore ?? false
  const total = applicationsData?.total ?? 0

  // Calculate statistics from applications
  const stats = useMemo(() => {
    const initialStats = {
      draft: 0, submitted: 0, under_review: 0, documents_requested: 0,
      waitlisted: 0, accepted: 0, rejected: 0, enrolled: 0, withdrawn: 0
    }
    if (!applications.length) {
      return initialStats
    }
    return applications.reduce(
      (acc, app) => {
        const status = app.status as ApplicationStatus
        acc[status] = (acc[status] || 0) + 1
        return acc
      },
      initialStats
    )
  }, [applications])

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
          <div className="h-10 w-36 bg-surface-raised rounded animate-pulse" />
        </div>
        {/* Stats skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
        {/* Applications list skeleton */}
        <div className="bg-surface rounded-xl border border-border-light p-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-surface-raised rounded animate-pulse mb-4" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load applications</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {error instanceof Error ? error.message : 'An unexpected error occurred'}
        </p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-fg">University Applications</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Track and manage your university applications
          </p>
        </div>
        <Link href="/student/applications/new">
          <Button variant="primary" size="lg">
            <PlusIcon className="w-4 h-4 mr-2" />
            New Application
          </Button>
        </Link>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Submitted"
          value={stats.submitted + stats.draft}
          variant="warning"
          onClick={() => {
            setStatusFilter('submitted')
            setPage(1)
          }}
          active={statusFilter === 'submitted' || statusFilter === 'draft'}
        />
        <StatCard
          label="Under Review"
          value={stats.under_review + stats.documents_requested + stats.waitlisted}
          variant="info"
          onClick={() => {
            setStatusFilter('under_review')
            setPage(1)
          }}
          active={statusFilter === 'under_review'}
        />
        <StatCard
          label="Accepted"
          value={stats.accepted + stats.enrolled}
          variant="success"
          onClick={() => {
            setStatusFilter('accepted')
            setPage(1)
          }}
          active={statusFilter === 'accepted'}
        />
        <StatCard
          label="Rejected"
          value={stats.rejected + stats.withdrawn}
          variant="danger"
          onClick={() => {
            setStatusFilter('rejected')
            setPage(1)
          }}
          active={statusFilter === 'rejected'}
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <h2 className="text-heading-md text-fg">Applications</h2>
        <div className="flex rounded-lg border border-border-light overflow-hidden">
          {(['all', 'pending', 'under_review', 'approved', 'rejected'] as FilterStatus[]).map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status)
                  setPage(1)
                }}
                aria-pressed={statusFilter === status}
                aria-label={`Filter by ${status === 'all' ? 'all statuses' : status.replace('_', ' ')}`}
                className={`
                  px-4 py-2 text-label-sm font-medium capitalize
                  transition-colors
                  ${
                    statusFilter === status
                      ? 'bg-brand text-white'
                      : 'bg-surface text-fg-muted hover:bg-surface-hover'
                  }
                `}
              >
                {status === 'all' ? 'All' : status.replace('_', ' ')}
              </button>
            )
          )}
        </div>
      </div>

      {/* Applications List */}
      {applications.length > 0 ? (
        <>
          <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
            <ul className="divide-y divide-border-light" role="list" aria-label="Applications list">
              {applications.map((application, index) => (
                <ApplicationRow
                  key={application.id}
                  application={application}
                  index={index}
                />
              ))}
            </ul>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-body-sm text-fg-muted">
              Showing {applications.length} of {total} applications
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Go to previous page"
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!hasMore}
                onClick={() => setPage((p) => p + 1)}
                aria-label="Go to next page"
              >
                Next
              </Button>
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          variant="generic"
          title="No applications found"
          description={
            statusFilter === 'all'
              ? "You haven't submitted any university applications yet. Start your journey by applying to a university."
              : `No applications with status "${statusFilter.replace('_', ' ')}".`
          }
          actionLabel="Apply to University"
          actionHref="/student/applications/new"
        />
      )}
    </div>
  )
}

// ============================================================================
// Stat Card Component
// ============================================================================

interface StatCardProps {
  label: string
  value: number
  variant: 'warning' | 'info' | 'success' | 'danger'
  onClick: () => void
  active: boolean
}

function StatCard({ label, value, variant, onClick, active }: StatCardProps) {
  const variantStyles = {
    warning: 'border-warning/30 hover:border-warning/50',
    info: 'border-info/30 hover:border-info/50',
    success: 'border-success/30 hover:border-success/50',
    danger: 'border-error/30 hover:border-error/50',
  }

  const iconBgStyles = {
    warning: 'bg-warning-bg',
    info: 'bg-info-bg',
    success: 'bg-success-bg',
    danger: 'bg-error-bg',
  }

  const textStyles = {
    warning: 'text-warning',
    info: 'text-info',
    success: 'text-success',
    danger: 'text-error',
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`
        bg-surface rounded-xl border shadow-card p-4
        transition-all cursor-pointer text-left
        ${variantStyles[variant]}
        ${active ? 'ring-2 ring-brand ring-offset-2' : ''}
      `}
    >
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBgStyles[variant]}`}>
          <span className={`text-heading-md font-bold ${textStyles[variant]}`}>{value}</span>
        </div>
        <span className="text-label-md text-fg-muted">{label}</span>
      </div>
    </button>
  )
}

// ============================================================================
// Application Row Component
// ============================================================================

interface ApplicationRowProps {
  application: Application
  index: number
}

function ApplicationRow({ application, index }: ApplicationRowProps) {
  const config = statusConfig[application.status]

  return (
    <li
      className="p-4 hover:bg-surface-hover transition-colors animate-fade-up"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <Link
        href={`/student/applications/${application.id}`}
        className="flex items-center gap-4"
        aria-label={`View application to ${application.universityId}`}
      >
        {/* University Icon */}
        <div className="w-12 h-12 rounded-xl bg-brand/10 flex items-center justify-center flex-shrink-0">
          <UniversityIcon className="w-6 h-6 text-brand" />
        </div>

        {/* Application Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-label-md text-fg font-medium truncate">
              {application.statusLabel}
            </p>
            <Badge variant={config.variant} size="sm">
              {config.label}
            </Badge>
          </div>
          <p className="text-body-sm text-fg-muted truncate">Program ID: {application.programId}</p>
          <div className="flex items-center gap-4 mt-1 text-body-xs text-fg-placeholder">
            {application.submittedAt && (
              <span>Submitted: {formatDate(new Date(application.submittedAt))}</span>
            )}
            {application.decidedAt && (
              <span>Decided: {formatDate(new Date(application.decidedAt))}</span>
            )}
          </div>
        </div>

        {/* Arrow */}
        <ChevronRightIcon className="w-5 h-5 text-fg-muted flex-shrink-0" />
      </Link>
    </li>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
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

function UniversityIcon({ className }: { className?: string }) {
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
        d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5"
      />
    </svg>
  )
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
  )
}
