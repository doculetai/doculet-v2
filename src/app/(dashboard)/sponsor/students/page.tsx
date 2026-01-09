'use client'

/**
 * Sponsored Students List Page
 *
 * Full list of sponsored students with:
 * - Filter by status
 * - Search functionality
 * - Student cards with details
 * - Invite new student CTA
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Badge, Input } from '@/interface/components/ui'
import {
  useSponsorships,
  type SponsorshipFilters,
} from '@/lib/react-query/hooks/index'

// ============================================================================
// Types
// ============================================================================

// API filter status (what the API accepts)
type SponsorshipFilterStatus = 'pending' | 'active' | 'suspended' | 'terminated' | 'expired'
type FilterStatus = 'all' | SponsorshipFilterStatus

// ============================================================================
// Helper Functions
// ============================================================================

function _formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

// ============================================================================
// Status Configuration
// ============================================================================

const statusConfig: Record<SponsorshipFilterStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'secondary' }> = {
  active: { label: 'Active', variant: 'success' },
  pending: { label: 'Pending', variant: 'warning' },
  expired: { label: 'Expired', variant: 'info' },
  suspended: { label: 'Suspended', variant: 'secondary' },
  terminated: { label: 'Terminated', variant: 'secondary' },
}

const statusFilters: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All Students' },
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'expired', label: 'Expired' },
  { value: 'terminated', label: 'Terminated' },
]

// ============================================================================
// Sponsored Students Page
// ============================================================================

export default function SponsoredStudentsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [page, setPage] = useState(1)

  // Build filters for API
  const filters: SponsorshipFilters = useMemo(() => {
    const f: SponsorshipFilters = {}
    if (statusFilter !== 'all') f.status = statusFilter
    if (searchQuery) f.search = searchQuery
    return f
  }, [statusFilter, searchQuery])

  // Fetch sponsorships from API
  const { data, isLoading, error } = useSponsorships(filters, page, 20)

  const sponsorships = data?.items ?? []
  const hasMore = data?.hasMore ?? false

  // Stats from API data
  // Note: In the domain, 'accepted' = active
  const stats = useMemo(() => {
    if (!data?.items) return { total: 0, active: 0, pending: 0 }
    return {
      total: data.total,
      active: data.items.filter(s => s.status === 'accepted').length,
      pending: data.items.filter(s => s.status === 'pending').length,
    }
  }, [data])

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
          <div className="h-10 w-40 bg-surface-raised rounded animate-pulse" />
        </div>
        {/* Grid skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-64 bg-surface-raised rounded-xl animate-pulse"
              style={{ animationDelay: `${i * 50}ms` }}
            />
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
        <h3 className="text-heading-md text-fg mb-2">Failed to load students</h3>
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
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">Sponsored Students</h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage your {stats.total} sponsored students ({stats.active} active, {stats.pending} pending)
            </p>
          </div>

          <Link href="/sponsor/invitations">
            <Button variant="primary" size="lg">
              <InviteIcon className="w-4 h-4 mr-2" />
              Invite New Student
            </Button>
          </Link>
        </div>
      </section>

      {/* Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 max-w-md">
            <Input
              type="search"
              placeholder="Search by name, email, or institution..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {statusFilters.map((filter) => (
              <button
                key={filter.value}
                onClick={() => {
                  setStatusFilter(filter.value)
                  setPage(1)
                }}
                className={`
                  px-4 py-2 rounded-lg text-label-sm font-medium whitespace-nowrap
                  transition-all duration-150
                  ${statusFilter === filter.value
                    ? 'bg-brand text-white'
                    : 'bg-surface border border-border-light text-fg-muted hover:bg-surface-hover hover:text-fg'
                  }
                `}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Students Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sponsorships.map((sponsorship, index) => (
          <StudentCard
            key={sponsorship.id}
            sponsorship={sponsorship}
            className="animate-fade-up"
            style={{ animationDelay: `${(index + 2) * 50}ms` }}
          />
        ))}

        {sponsorships.length === 0 && (
          <div className="col-span-full py-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
              <SearchIcon className="w-8 h-8 text-fg-muted" />
            </div>
            <h3 className="text-label-lg text-fg mb-2">No students found</h3>
            <p className="text-body-md text-fg-muted">
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your search or filter criteria'
                : 'Invite your first student to get started'
              }
            </p>
            <Link href="/sponsor/invitations" className="inline-block mt-4">
              <Button variant="primary">Invite Student</Button>
            </Link>
          </div>
        )}
      </section>

      {/* Pagination */}
      {sponsorships.length > 0 && (
        <div className="flex items-center justify-between border-t border-border-light pt-4">
          <p className="text-body-sm text-fg-muted">
            Showing {sponsorships.length} of {data?.total ?? 0} students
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
// Student Card Component
// ============================================================================

interface StudentCardProps {
  sponsorship: {
    id: string
    studentId: string
    status: 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired'
    statusLabel: string
    statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'
    relationship: string
    relationshipLabel: string
    commitment: {
      formatted: string
    } | null
    createdAt: string
    isActive: boolean
  }
  className?: string
  style?: React.CSSProperties
}

function StudentCard({ sponsorship, className = '', style }: StudentCardProps) {
  // Map domain status to filter status for config lookup
  const displayStatus = sponsorship.status === 'accepted' ? 'active' :
                        sponsorship.status === 'revoked' ? 'terminated' :
                        sponsorship.status as SponsorshipFilterStatus
  const statusInfo = statusConfig[displayStatus] ?? { label: sponsorship.statusLabel, variant: 'secondary' as const }

  // Generate placeholder student info from studentId
  const name = `Student ${sponsorship.studentId.slice(0, 8)}`
  const initials = 'S'

  return (
    <Link
      href={`/sponsor/students/${sponsorship.studentId}`}
      className={`
        block bg-surface rounded-xl border border-border-light shadow-card
        hover:shadow-card-hover hover:-translate-y-1
        transition-all duration-200
        overflow-hidden
        ${className}
      `}
      style={style}
    >
      {/* Header */}
      <div className="p-5 pb-4">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="w-12 h-12 rounded-full bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
            <span className="text-label-lg text-brand font-medium">
              {initials}
            </span>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-label-md text-fg font-medium truncate">{name}</h3>
              <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
            </div>
            <p className="text-body-sm text-fg-muted truncate">{sponsorship.relationshipLabel}</p>
          </div>
        </div>

        {/* Joined date */}
        <div className="mt-3 flex items-center gap-2 text-body-sm text-fg-muted">
          <CalendarIcon className="w-4 h-4 flex-shrink-0" />
          <span>Sponsored since {formatDate(new Date(sponsorship.createdAt))}</span>
        </div>
      </div>

      {/* Commitment */}
      <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light">
        <div className="flex items-center justify-between">
          <span className="text-label-xs text-fg-muted">Commitment</span>
          <span className="text-label-sm text-fg">{sponsorship.commitment?.formatted ?? 'No commitment'}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-border-light flex items-center justify-between">
        <div className="text-body-sm text-fg-muted">
          View details
        </div>
        <ChevronRightIcon className="w-5 h-5 text-fg-muted" />
      </div>
    </Link>
  )
}

// ============================================================================
// Icons
// ============================================================================

function InviteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  )
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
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
