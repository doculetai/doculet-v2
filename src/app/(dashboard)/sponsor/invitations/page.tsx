'use client'

/**
 * Invitations Management Page
 *
 * Manage student sponsorship invitations with:
 * - Create new invitation form
 * - Pending invitations list
 * - Invitation status tracking
 * - Resend/Cancel actions
 */

import { useState, useMemo } from 'react'
import { Button, Badge } from '@/interface/components/ui'
import { useSponsorInvitations } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled'

interface Invitation {
  id: string
  studentId: string
  studentName: string
  studentEmail: string
  creditsAllocated: number
  status: InvitationStatus
  createdAt: Date
  expiresAt: Date
  acceptedAt?: Date
  relationship?: string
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

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    const futureDays = Math.abs(diffDays)
    if (futureDays === 0) return 'today'
    if (futureDays === 1) return 'tomorrow'
    if (futureDays < 7) return `in ${futureDays} days`
    return formatDate(date)
  }

  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  return formatDate(date)
}

// ============================================================================
// Status Configuration
// ============================================================================

const statusConfig: Record<InvitationStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'secondary' | 'danger' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  accepted: { label: 'Accepted', variant: 'success' },
  declined: { label: 'Declined', variant: 'secondary' },
  expired: { label: 'Expired', variant: 'secondary' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
}

const statusFilters: { value: InvitationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
]

// ============================================================================
// Invitations Page
// ============================================================================

export default function InvitationsPage() {
  const [statusFilter, setStatusFilter] = useState<InvitationStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const limit = 20

  // Map page status filter to API status
  const apiStatusFilter = useMemo(() => {
    if (statusFilter === 'all') return undefined
    // 'cancelled' is not supported by the API filter, so we skip it
    if (statusFilter === 'cancelled') return undefined
    return statusFilter as 'pending' | 'accepted' | 'declined' | 'expired'
  }, [statusFilter])

  // Fetch invitations from API
  const {
    data: invitationsData,
    isLoading: invitationsLoading,
    error: invitationsError,
  } = useSponsorInvitations(
    {
      status: apiStatusFilter,
    },
    page,
    limit
  )

  // Map API data to page format
  const invitations = useMemo(() => {
    if (!invitationsData?.items) return []
    return invitationsData.items.map((apiInvitation: any) => ({
      id: apiInvitation.id,
      studentId: apiInvitation.studentId,
      studentName: apiInvitation.studentName || 'Unknown Student',
      studentEmail: apiInvitation.studentEmail || '',
      creditsAllocated: apiInvitation.creditsAllocated || 0,
      status: apiInvitation.status as InvitationStatus,
      createdAt: new Date(apiInvitation.createdAt),
      expiresAt: new Date(apiInvitation.expiresAt),
      acceptedAt: undefined, // Not in summary DTO
      relationship: apiInvitation.relationshipLabel || apiInvitation.relationship,
    }))
  }, [invitationsData])

  // Filter invitations (already filtered by API, but keep for consistency)
  const filteredInvitations = invitations

  // Stats
  const stats = useMemo(() => {
    const allInvitations = invitationsData?.items || []
    return {
      total: allInvitations.length,
      pending: allInvitations.filter((i: any) => i.status === 'pending').length,
      accepted: allInvitations.filter((i: any) => i.status === 'accepted').length,
    }
  }, [invitationsData])

  // Loading state
  if (invitationsLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-surface-raised rounded w-48 mb-4" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-surface-raised rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (invitationsError) {
    return (
      <div className="py-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-error-bg flex items-center justify-center">
          <XIcon className="w-8 h-8 text-error" />
        </div>
        <h3 className="text-label-lg text-fg mb-2">Failed to load invitations</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {invitationsError instanceof Error ? invitationsError.message : 'An error occurred'}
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
            <h1 className="text-heading-xl text-fg">Invitations</h1>
            <p className="text-body-md text-fg-muted mt-1">
              {stats.pending} pending invitations, {stats.accepted} accepted
            </p>
          </div>

        </div>
      </section>

      {/* Status Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value)}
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
              {(() => {
                const allInvitations = invitationsData?.items || []
                const count = filter.value === 'all'
                  ? allInvitations.length
                  : allInvitations.filter((i: any) => i.status === filter.value).length
                return count > 0 && (
                  <span className={`ml-2 px-1.5 py-0.5 rounded text-label-xs ${
                    statusFilter === filter.value ? 'bg-white/20' : 'bg-surface-tertiary'
                  }`}>
                    {count}
                  </span>
                )
              })()}
            </button>
          ))}
        </div>
      </section>

      {/* Invitations List */}
      <section className="space-y-4">
        {filteredInvitations.map((invitation, index) => (
          <InvitationCard
            key={invitation.id}
            invitation={invitation}
            className="animate-fade-up"
            style={{ animationDelay: `${(index + 2) * 50}ms` }}
          />
        ))}

        {filteredInvitations.length === 0 && !invitationsLoading && (
          <div className="py-12 text-center bg-surface rounded-xl border border-border-light">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
              <InviteIcon className="w-8 h-8 text-fg-muted" />
            </div>
            <h3 className="text-label-lg text-fg mb-2">No invitations found</h3>
            <p className="text-body-md text-fg-muted">
              {statusFilter !== 'all'
                ? `No ${statusConfig[statusFilter as InvitationStatus]?.label.toLowerCase()} invitations`
                : 'Invitations from students will appear here'
              }
            </p>
          </div>
        )}
      </section>

      {/* Pagination */}
      {invitationsData && invitationsData.hasMore && (
        <section className="flex justify-center">
          <Button
            variant="secondary"
            onClick={() => setPage(p => p + 1)}
            disabled={invitationsLoading}
          >
            Load More
          </Button>
        </section>
      )}

      {/* Create Invitation Modal - Removed for sponsors */}
      {/* This modal is disabled for sponsors - invitations are created by students */}
    </div>
  )
}

// ============================================================================
// Invitation Card Component
// ============================================================================

interface InvitationCardProps {
  invitation: Invitation
  className?: string
  style?: React.CSSProperties
}

function InvitationCard({ invitation, className = '', style }: InvitationCardProps) {
  const statusInfo = statusConfig[invitation.status]
  const isPending = invitation.status === 'pending'
  // const isExpired = invitation.status === 'expired' // Unused - kept for potential future use

  return (
    <div
      className={`
        bg-surface rounded-xl border border-border-light shadow-card
        overflow-hidden
        ${className}
      `}
      style={style}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          {/* Left side */}
          <div className="flex items-start gap-3 min-w-0">
            {/* Avatar/Icon */}
            <div className={`
              w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
              ${invitation.status === 'accepted' ? 'bg-success-bg' : 'bg-brand-primary-subtle'}
            `}>
              {invitation.status === 'accepted' ? (
                <CheckIcon className="w-5 h-5 text-success" />
              ) : (
                <MailIcon className="w-5 h-5 text-brand" />
              )}
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-label-md text-fg font-medium truncate">
                  {invitation.studentName}
                </p>
                <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
              </div>
              <p className="text-body-sm text-fg-muted truncate">{invitation.studentEmail}</p>
              {invitation.relationship && (
                <p className="text-body-xs text-fg-muted mt-0.5">{invitation.relationship}</p>
              )}
              <div className="flex items-center gap-3 mt-2 text-body-sm text-fg-muted">
                <span>Received {formatRelativeTime(invitation.createdAt)}</span>
                {isPending && (
                  <>
                    <span className="text-fg-placeholder">|</span>
                    <span className={invitation.expiresAt.getTime() - new Date().getTime() < 1000 * 60 * 60 * 24 * 2 ? 'text-warning' : ''}>
                      Expires {formatRelativeTime(invitation.expiresAt)}
                    </span>
                  </>
                )}
                {invitation.acceptedAt && (
                  <>
                    <span className="text-fg-placeholder">|</span>
                    <span className="text-success">Accepted {formatRelativeTime(invitation.acceptedAt)}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right side - Credits */}
          <div className="text-right flex-shrink-0">
            <p className="text-label-md text-fg font-medium tabular-nums">
              {formatCurrency(invitation.creditsAllocated)}
            </p>
            <p className="text-body-xs text-fg-muted">allocated</p>
          </div>
        </div>

        {/* Message preview - removed as message is not part of Invitation interface */}
      </div>

      {/* Actions footer - Sponsors view invitations but actions are handled via invitation links */}
      {isPending && (
        <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light">
          <p className="text-body-sm text-fg-muted text-center">
            Check your email for the invitation link to accept or decline
          </p>
        </div>
      )}
    </div>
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

function MailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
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

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function ResendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}
