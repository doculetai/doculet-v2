'use client'

/**
 * University Applications Page
 *
 * Student application management with real API integration:
 * - Application cards with student info, program, status
 * - Filter by status (pending, approved, rejected, under_review)
 * - Bulk actions with API mutations
 * - Loading skeletons and error states
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Input, Card } from '@/interface/components/ui'
import { ApplicationCard } from '@/interface/components/university'
import {
  useApplications,
  useBulkReviewApplications,
  type ApplicationFilters,
} from '@/lib/react-query/hooks/index'

// Type alias defined locally (not exported from hooks)
type ApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected'

// ============================================================================
// Status Filters Configuration
// ============================================================================

const statusFilters: { value: ApplicationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All Applications' },
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

// ============================================================================
// Loading Skeletons
// ============================================================================

function ApplicationCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Header */}
      <div className="flex items-start gap-4 mb-4">
        <div className="w-5 h-5 bg-surface-raised rounded animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <div className="h-5 w-36 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-20 bg-surface-raised rounded-full animate-pulse" />
          </div>
          <div className="h-4 w-48 bg-surface-raised rounded animate-pulse" />
        </div>
      </div>

      {/* Details */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="space-y-1">
          <div className="h-3 w-16 bg-surface-raised rounded animate-pulse" />
          <div className="h-4 w-28 bg-surface-raised rounded animate-pulse" />
        </div>
        <div className="space-y-1">
          <div className="h-3 w-16 bg-surface-raised rounded animate-pulse" />
          <div className="h-4 w-24 bg-surface-raised rounded animate-pulse" />
        </div>
      </div>

      {/* Documents progress */}
      <div className="space-y-2">
        <div className="flex justify-between">
          <div className="h-3 w-24 bg-surface-raised rounded animate-pulse" />
          <div className="h-3 w-12 bg-surface-raised rounded animate-pulse" />
        </div>
        <div className="h-2 w-full bg-surface-raised rounded-full animate-pulse" />
      </div>

      {/* Shimmer */}
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  )
}

// ============================================================================
// Error State
// ============================================================================

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <ExclamationIcon className="w-8 h-8 text-danger" />
      </div>
      <h3 className="text-heading-md text-fg mb-2">Failed to load applications</h3>
      <p className="text-body-md text-fg-muted mb-6">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

// ============================================================================
// Applications Page Component
// ============================================================================

export default function ApplicationsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all')
  const [selectedApplications, setSelectedApplications] = useState<string[]>([])
  const [page, setPage] = useState(1)

  // Build filters for API
  const filters: ApplicationFilters = useMemo(() => {
    const f: ApplicationFilters = {}
    if (statusFilter !== 'all') f.status = statusFilter
    if (searchQuery) f.search = searchQuery
    return f
  }, [statusFilter, searchQuery])

  // Fetch applications from API
  const { data, isLoading, error, refetch } = useApplications(filters, page, 20)

  // Mutations
  const bulkReviewMutation = useBulkReviewApplications()

  const applications = data?.items ?? []
  const hasMore = data?.hasMore ?? false

  // Toggle selection
  const toggleSelection = (id: string) => {
    setSelectedApplications((prev) =>
      prev.includes(id) ? prev.filter((appId) => appId !== id) : [...prev, id]
    )
  }

  // Select all
  const toggleSelectAll = () => {
    if (selectedApplications.length === applications.length) {
      setSelectedApplications([])
    } else {
      setSelectedApplications(applications.map((app) => app.id))
    }
  }

  // Bulk approve
  const handleBulkApprove = async () => {
    if (selectedApplications.length === 0) return
    try {
      await bulkReviewMutation.mutateAsync({
        applicationIds: selectedApplications,
        status: 'approved',
      })
      setSelectedApplications([])
    } catch (err) {
      console.error('Bulk approve failed:', err)
    }
  }

  // Bulk reject
  const handleBulkReject = async () => {
    if (selectedApplications.length === 0) return
    try {
      await bulkReviewMutation.mutateAsync({
        applicationIds: selectedApplications,
        status: 'rejected',
      })
      setSelectedApplications([])
    } catch (err) {
      console.error('Bulk reject failed:', err)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-56 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-72 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
          <div className="h-8 w-32 bg-surface-raised rounded-full animate-pulse" />
        </div>
        {/* Filter skeleton */}
        <Card padding="md">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 h-10 bg-surface-raised rounded-lg animate-pulse" />
            <div className="flex gap-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-8 w-24 bg-surface-raised rounded-lg animate-pulse" />
              ))}
            </div>
          </div>
        </Card>
        {/* Grid skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <ApplicationCardSkeleton key={i} delay={i * 50} />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'An unexpected error occurred'}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Decorative background */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-brand-primary-subtle/20 via-transparent to-transparent pointer-events-none -z-10" />

      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand to-success rounded-full" />
              <h1 className="text-heading-xl text-fg">Student Applications</h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Review and manage student admission applications
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" size="md">
              {data?.total ?? 0} applications
            </Badge>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <Card padding="md">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <Input
                placeholder="Search by name, program, or application ID..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                startIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Status Filter */}
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(filter.value)
                    setPage(1)
                  }}
                  className={`
                    px-3 py-1.5 rounded-lg text-label-sm font-medium
                    transition-all duration-150
                    ${
                      statusFilter === filter.value
                        ? 'bg-brand text-white shadow-sm'
                        : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }
                  `}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </section>

      {/* Bulk Actions Bar */}
      {selectedApplications.length > 0 && (
        <section className="animate-fade-up">
          <div className="bg-brand-primary-subtle rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <span className="text-label-md text-brand">
              {selectedApplications.length} application(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="sm" onClick={() => setSelectedApplications([])}>
                Clear Selection
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleBulkApprove}
                disabled={bulkReviewMutation.isPending}
              >
                <CheckIcon className="w-4 h-4 mr-1" />
                {bulkReviewMutation.isPending ? 'Processing...' : 'Approve Selected'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleBulkReject}
                disabled={bulkReviewMutation.isPending}
              >
                <XIcon className="w-4 h-4 mr-1" />
                Reject Selected
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Select All */}
      {applications.length > 0 && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="flex items-center gap-2 text-label-sm text-fg-muted hover:text-fg transition-colors"
          >
            <span
              className={`
                w-5 h-5 rounded border-2 flex items-center justify-center transition-colors
                ${
                  selectedApplications.length === applications.length
                    ? 'bg-brand border-brand'
                    : 'border-border hover:border-brand'
                }
              `}
            >
              {selectedApplications.length === applications.length && (
                <CheckIcon className="w-3 h-3 text-white" />
              )}
            </span>
            Select all ({applications.length})
          </button>
        </div>
      )}

      {/* Applications Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {applications.map((application, index) => (
          <ApplicationCard
            key={application.id}
            application={{
              id: application.id,
              studentName: `Student ${application.studentId.slice(0, 8)}`,
              studentEmail: '',
              program: `Program ${application.programId.slice(0, 8)}`,
              faculty: application.intake.label,
              status: application.status as 'pending' | 'under_review' | 'approved' | 'rejected',
              documents: [],
              submittedAt: application.submittedAt ? new Date(application.submittedAt) : new Date(application.createdAt),
            }}
            isSelected={selectedApplications.includes(application.id)}
            onSelect={() => toggleSelection(application.id)}
            className="animate-fade-up"
            style={{ animationDelay: `${(index % 6) * 50}ms` }}
          />
        ))}
      </section>

      {/* Empty State */}
      {applications.length === 0 && (
        <div className="text-center py-12 animate-fade-up">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
            <ApplicationsIcon className="w-8 h-8 text-fg-muted" />
          </div>
          <h3 className="text-heading-md text-fg mb-2">No applications found</h3>
          <p className="text-body-md text-fg-muted">
            {searchQuery || statusFilter !== 'all'
              ? 'Try adjusting your search or filter criteria'
              : 'No student applications have been submitted yet'}
          </p>
        </div>
      )}

      {/* Pagination */}
      {applications.length > 0 && (
        <div className="flex items-center justify-between border-t border-border-light pt-4">
          <p className="text-body-sm text-fg-muted">
            Showing {applications.length} of {data?.total ?? 0} applications
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-label-sm text-fg-muted px-2">Page {page}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasMore}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function ApplicationsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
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
