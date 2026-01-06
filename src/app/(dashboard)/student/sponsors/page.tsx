'use client'

/**
 * Sponsor Management Page
 *
 * Displays a student's sponsors with:
 * - Pending invitations with accept/decline actions
 * - Active sponsorships list
 * - Sponsor details (name, relationship, status)
 * - Request new sponsor functionality
 * - Empty state for no sponsors
 */

import { useState, useMemo } from 'react'
import { Button, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useSponsorships,
  useAcceptSponsorship,
  useRejectSponsorship,
  type SponsorshipFilters,
  type SponsorshipSummaryDTO,
} from '@/lib/react-query/hooks/index'

// ============================================================================
// Types
// ============================================================================

// Sponsorship status type (matches SponsorshipSummaryDTO)
type SponsorshipStatus = 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired'

// Type alias for backwards compatibility
type Sponsorship = SponsorshipSummaryDTO

type FilterStatus = 'all' | 'pending' | 'accepted'

// ============================================================================
// Status Configuration
// ============================================================================

const statusConfig: Record<SponsorshipStatus, { label: string; variant: 'warning' | 'success' | 'secondary' | 'danger' | 'info' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  accepted: { label: 'Active', variant: 'success' },
  declined: { label: 'Declined', variant: 'secondary' },
  revoked: { label: 'Revoked', variant: 'danger' },
  expired: { label: 'Expired', variant: 'info' },
}

// ============================================================================
// Sponsors Page Component
// ============================================================================

export default function SponsorsPage() {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [page, setPage] = useState(1)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [processingId, setProcessingId] = useState<string | null>(null)

  // Build filters for API
  // Note: API filter uses different status values than DTO
  const filters: SponsorshipFilters = useMemo(() => {
    const f: SponsorshipFilters = {}
    if (statusFilter === 'pending') f.status = 'pending'
    else if (statusFilter === 'accepted') f.status = 'active'
    return f
  }, [statusFilter])

  // Fetch sponsorships from API
  const {
    data: sponsorshipsData,
    isLoading,
    error,
  } = useSponsorships(filters, page, 20)

  // Mutations for accept/reject
  const acceptSponsorship = useAcceptSponsorship()
  const rejectSponsorship = useRejectSponsorship()

  const sponsorships = useMemo(
    () => sponsorshipsData?.items ?? [],
    [sponsorshipsData?.items]
  )
  const hasMore = sponsorshipsData?.hasMore ?? false
  const total = sponsorshipsData?.total ?? 0

  // Separate pending and active sponsorships
  const { pendingInvitations, activeSponsorships } = useMemo(() => {
    const pending = sponsorships.filter((s) => s.status === 'pending')
    const active = sponsorships.filter((s) => s.status === 'accepted')
    return { pendingInvitations: pending, activeSponsorships: active }
  }, [sponsorships])

  // Calculate total commitment amount
  const totalCreditsAvailable = useMemo(() => {
    return activeSponsorships.reduce((sum, s) => sum + (s.commitment?.amountCents ?? 0), 0) / 100
  }, [activeSponsorships])

  // Handle accept sponsorship
  const handleAccept = async (sponsorshipId: string) => {
    setProcessingId(sponsorshipId)
    try {
      await acceptSponsorship.mutateAsync(sponsorshipId)
    } catch (err) {
      console.error('Failed to accept sponsorship:', err)
    } finally {
      setProcessingId(null)
    }
  }

  // Handle reject sponsorship
  const handleReject = async (sponsorshipId: string) => {
    setProcessingId(sponsorshipId)
    try {
      await rejectSponsorship.mutateAsync({ sponsorshipId })
    } catch (err) {
      console.error('Failed to decline sponsorship:', err)
    } finally {
      setProcessingId(null)
    }
  }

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
        {/* Sponsorships list skeleton */}
        <div className="bg-surface rounded-xl border border-border-light p-4">
          {[...Array(4)].map((_, i) => (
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
        <h3 className="text-heading-md text-fg mb-2">Failed to load sponsors</h3>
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
          <h1 className="text-heading-xl text-fg">Sponsors</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Manage your sponsorships and invitations
          </p>
        </div>
        <Button variant="primary" size="lg" onClick={() => setShowRequestModal(true)}>
          <PlusIcon className="w-4 h-4 mr-2" />
          Request Sponsor
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Active Sponsors */}
        <div className="bg-surface rounded-xl border border-border-light shadow-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success-bg flex items-center justify-center">
              <UsersIcon className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-label-sm text-fg-muted">Active Sponsors</p>
              <p className="text-heading-lg text-fg font-bold">{activeSponsorships.length}</p>
            </div>
          </div>
        </div>

        {/* Pending Invitations */}
        <div className="bg-surface rounded-xl border border-border-light shadow-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-warning-bg flex items-center justify-center">
              <EnvelopeIcon className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-label-sm text-fg-muted">Pending Invitations</p>
              <p className="text-heading-lg text-fg font-bold">{pendingInvitations.length}</p>
            </div>
          </div>
        </div>

        {/* Total Credits Available */}
        <div className="bg-surface rounded-xl border border-border-light shadow-card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center">
              <CreditIcon className="w-5 h-5 text-brand" />
            </div>
            <div>
              <p className="text-label-sm text-fg-muted">Credits Available</p>
              <p className="text-heading-lg text-fg font-bold">{formatCurrency(totalCreditsAvailable)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Invitations Section */}
      {pendingInvitations.length > 0 && (
        <section aria-labelledby="pending-heading">
          <h2 id="pending-heading" className="text-heading-md text-fg mb-4">
            Pending Invitations
          </h2>
          <div className="bg-surface rounded-xl border border-warning/30 shadow-card overflow-hidden">
            <ul className="divide-y divide-border-light" role="list" aria-label="Pending sponsorship invitations">
              {pendingInvitations.map((sponsorship, index) => (
                <PendingInvitationRow
                  key={sponsorship.id}
                  sponsorship={sponsorship}
                  index={index}
                  onAccept={handleAccept}
                  onReject={handleReject}
                  isProcessing={processingId === sponsorship.id}
                />
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Active Sponsors Section */}
      <section aria-labelledby="sponsors-heading">
        <div className="flex items-center justify-between mb-4">
          <h2 id="sponsors-heading" className="text-heading-md text-fg">
            {statusFilter === 'all' ? 'All Sponsors' : statusFilter === 'pending' ? 'Pending' : 'Active Sponsors'}
          </h2>
          <div className="flex rounded-lg border border-border-light overflow-hidden">
            {(['all', 'pending', 'accepted'] as FilterStatus[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status)
                  setPage(1)
                }}
                aria-pressed={statusFilter === status}
                aria-label={`Filter by ${status === 'all' ? 'all statuses' : status}`}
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
                {status === 'all' ? 'All' : status === 'accepted' ? 'Active' : status}
              </button>
            ))}
          </div>
        </div>

        {sponsorships.length > 0 ? (
          <>
            <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
              <ul className="divide-y divide-border-light" role="list" aria-label="Sponsors list">
                {sponsorships.map((sponsorship, index) => (
                  <SponsorRow
                    key={sponsorship.id}
                    sponsorship={sponsorship}
                    index={index}
                  />
                ))}
              </ul>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-body-sm text-fg-muted">
                Showing {sponsorships.length} of {total} sponsors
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
            title="No sponsors yet"
            description="You don't have any sponsors yet. Request a sponsor to help fund your document verifications."
            actionLabel="Request Sponsor"
            onAction={() => setShowRequestModal(true)}
          />
        )}
      </section>

      {/* Request Sponsor Modal */}
      {showRequestModal && (
        <RequestSponsorModal onClose={() => setShowRequestModal(false)} />
      )}
    </div>
  )
}

// ============================================================================
// Pending Invitation Row Component
// ============================================================================

interface PendingInvitationRowProps {
  sponsorship: Sponsorship
  index: number
  onAccept: (id: string) => void
  onReject: (id: string) => void
  isProcessing: boolean
}

function PendingInvitationRow({
  sponsorship,
  index,
  onAccept,
  onReject,
  isProcessing,
}: PendingInvitationRowProps) {
  return (
    <li
      className="p-4 bg-warning-bg/30 animate-fade-up"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Sponsor Avatar */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-full bg-warning/20 flex items-center justify-center flex-shrink-0">
            <UserIcon className="w-6 h-6 text-warning" />
          </div>
          <div className="min-w-0">
            <p className="text-label-md text-fg font-medium truncate">
              {sponsorship.relationshipLabel}
            </p>
            <p className="text-body-sm text-fg-muted truncate">
              Sponsorship Invitation
            </p>
            {sponsorship.commitment && (
              <p className="text-body-xs text-fg-placeholder">
                {sponsorship.commitment.formatted} commitment
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            variant="secondary"
            size="sm"
            disabled={isProcessing}
            onClick={() => onReject(sponsorship.id)}
            aria-label={`Decline sponsorship invitation`}
          >
            Decline
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isProcessing}
            loading={isProcessing}
            onClick={() => onAccept(sponsorship.id)}
            aria-label={`Accept sponsorship invitation`}
          >
            Accept
          </Button>
        </div>
      </div>
    </li>
  )
}

// ============================================================================
// Sponsor Row Component
// ============================================================================

interface SponsorRowProps {
  sponsorship: Sponsorship
  index: number
}

function SponsorRow({ sponsorship, index }: SponsorRowProps) {
  const config = statusConfig[sponsorship.status]

  return (
    <li
      className="p-4 hover:bg-surface-hover transition-colors animate-fade-up"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className="flex items-center gap-4">
        {/* Sponsor Avatar */}
        <div className="w-12 h-12 rounded-full bg-surface-tertiary flex items-center justify-center flex-shrink-0">
          <UserIcon className="w-6 h-6 text-fg-muted" />
        </div>

        {/* Sponsor Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-label-md text-fg font-medium truncate">
              {sponsorship.relationshipLabel}
            </p>
            <Badge variant={config.variant} size="sm">
              {config.label}
            </Badge>
          </div>
          <div className="flex items-center gap-4 mt-1 text-body-xs text-fg-placeholder">
            <span>Since: {formatDate(new Date(sponsorship.createdAt))}</span>
            {sponsorship.commitment && (
              <span>
                Commitment: {sponsorship.commitment.formattedWithPeriod}
              </span>
            )}
          </div>
        </div>

        {/* Commitment Info */}
        {sponsorship.commitment && (
          <div className="text-right flex-shrink-0">
            <p className="text-label-md text-fg font-medium">
              {sponsorship.commitment.formatted}
            </p>
            <p className="text-body-xs text-fg-placeholder">
              {sponsorship.commitment.periodLabel}
            </p>
          </div>
        )}
      </div>
    </li>
  )
}

// ============================================================================
// Request Sponsor Modal Component
// ============================================================================

interface RequestSponsorModalProps {
  onClose: () => void
}

function RequestSponsorModal({ onClose }: RequestSponsorModalProps) {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Implement sponsor request functionality
    // eslint-disable-next-line no-console
    console.log('Request sponsor:', { email, message })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-sponsor-title"
    >
      <div className="bg-surface rounded-xl shadow-xl p-6 max-w-md w-full animate-fade-up">
        <div className="flex items-center justify-between mb-6">
          <h2 id="request-sponsor-title" className="text-heading-md text-fg">
            Request a Sponsor
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-hover transition-colors"
            aria-label="Close modal"
          >
            <XIcon className="w-5 h-5 text-fg-muted" />
          </button>
        </div>

        <p className="text-body-md text-fg-muted mb-6">
          Enter the email address of someone you would like to sponsor your document verifications.
          They will receive an invitation to become your sponsor.
        </p>

        <form onSubmit={handleSubmit}>
          {/* Email Input */}
          <div className="mb-4">
            <label htmlFor="sponsor-email" className="block text-label-sm text-fg mb-2">
              Sponsor Email
            </label>
            <input
              id="sponsor-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sponsor@example.com"
              required
              className="
                w-full px-4 py-3
                bg-surface text-fg
                border border-border-light rounded-xl
                placeholder:text-fg-placeholder
                focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                transition-colors
              "
            />
          </div>

          {/* Message Input */}
          <div className="mb-6">
            <label htmlFor="sponsor-message" className="block text-label-sm text-fg mb-2">
              Personal Message (Optional)
            </label>
            <textarea
              id="sponsor-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi, I would like you to sponsor my document verifications..."
              rows={3}
              className="
                w-full px-4 py-3
                bg-surface text-fg
                border border-border-light rounded-xl
                placeholder:text-fg-placeholder
                focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                transition-colors resize-none
              "
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" className="flex-1" type="submit" disabled={!email}>
              Send Request
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ============================================================================
// Helpers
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

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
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

function UsersIcon({ className }: { className?: string }) {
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
        d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
      />
    </svg>
  )
}

function UserIcon({ className }: { className?: string }) {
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
        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
      />
    </svg>
  )
}

function EnvelopeIcon({ className }: { className?: string }) {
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
        d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
      />
    </svg>
  )
}

function CreditIcon({ className }: { className?: string }) {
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
        d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"
      />
    </svg>
  )
}
