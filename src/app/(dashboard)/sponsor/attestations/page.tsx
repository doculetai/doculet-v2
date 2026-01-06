'use client'

/**
 * Attestations Management Page
 *
 * List of attestation requests for sponsors with:
 * - Pending attestations requiring signature
 * - Signed attestations awaiting approval
 * - Approved/rejected attestations history
 * - Sign and view actions
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Modal, ModalFooter } from '@/interface/components/ui'
import { useSponsorAttestations, useSignAttestation } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type AttestationStatus = 'pending' | 'signed' | 'approved' | 'rejected' | 'flagged' | 'expired'

interface Attestation {
  id: string
  sponsorshipId: string
  documentId: string
  documentName: string
  documentType: string
  studentId: string
  studentName: string
  studentEmail: string
  status: AttestationStatus
  isFlagged: boolean
  flagReasons?: string[]
  createdAt: Date
  signedAt?: Date
  expiresAt: Date
  reviewedAt?: Date
  reviewNotes?: string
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

  if (diffMins < 0) {
    const futureDays = Math.abs(diffDays)
    if (futureDays === 0) return 'today'
    if (futureDays === 1) return 'tomorrow'
    if (futureDays < 7) return `in ${futureDays} days`
    return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
  }

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<AttestationStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'secondary' | 'danger' }> = {
  pending: { label: 'Pending Signature', variant: 'warning' },
  signed: { label: 'Signed', variant: 'info' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  flagged: { label: 'Under Review', variant: 'warning' },
  expired: { label: 'Expired', variant: 'secondary' },
}

const statusFilters: { value: AttestationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'signed', label: 'Signed' },
  { value: 'approved', label: 'Approved' },
  { value: 'flagged', label: 'Flagged' },
  { value: 'rejected', label: 'Rejected' },
]

// ============================================================================
// Attestations Page
// ============================================================================

export default function AttestationsPage() {
  const [statusFilter, setStatusFilter] = useState<AttestationStatus | 'all'>('all')
  const [selectedAttestation, setSelectedAttestation] = useState<Attestation | null>(null)
  const [isSignModalOpen, setIsSignModalOpen] = useState(false)
  const [page, setPage] = useState(1)
  const limit = 20

  // Map page status filter to API status
  const apiStatusFilter = useMemo(() => {
    if (statusFilter === 'all') return undefined
    return statusFilter as 'pending' | 'signed' | 'approved' | 'rejected' | 'flagged' | 'expired'
  }, [statusFilter])

  // Fetch attestations from API
  const {
    data: attestationsData,
    isLoading: attestationsLoading,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    error: attestationsError,
  } = useSponsorAttestations(
    {
      status: apiStatusFilter,
    },
    page,
    limit
  )

  // Sign mutation
  const signMutation = useSignAttestation()

  // Map API data to page format
  const attestations = useMemo(() => {
    if (!attestationsData?.items) return []
    return attestationsData.items.map((apiAttestation: any) => ({
      id: apiAttestation.id,
      sponsorshipId: apiAttestation.sponsorshipId,
      documentId: apiAttestation.documentId,
      documentName: apiAttestation.documentTitle || 'Unknown Document',
      documentType: apiAttestation.documentType || 'other',
      studentId: apiAttestation.studentId,
      studentName: apiAttestation.studentName,
      studentEmail: apiAttestation.studentEmail,
      status: apiAttestation.status as AttestationStatus,
      isFlagged: apiAttestation.isFlagged || false,
      createdAt: new Date(apiAttestation.createdAt),
      signedAt: apiAttestation.signedAt ? new Date(apiAttestation.signedAt) : undefined,
      expiresAt: apiAttestation.expiresAt ? new Date(apiAttestation.expiresAt) : new Date(),
      reviewedAt: undefined, // Not in summary DTO
      reviewNotes: undefined, // Not in summary DTO
    }))
  }, [attestationsData])

  // Filter attestations (already filtered by API, but keep for consistency)
  const filteredAttestations = attestations

  // Stats
  const stats = useMemo(() => {
    const allAttestations = attestationsData?.items || []
    return {
      pending: allAttestations.filter((a: any) => a.status === 'pending').length,
      signed: allAttestations.filter((a: any) => a.status === 'signed').length,
      approved: allAttestations.filter((a: any) => a.status === 'approved').length,
      flagged: allAttestations.filter((a: any) => a.status === 'flagged').length,
    }
  }, [attestationsData])

  // Handlers
  const handleSign = async () => {
    if (!selectedAttestation) return

    try {
      await signMutation.mutateAsync({
        id: selectedAttestation.id,
        data: {},
      })
      setIsSignModalOpen(false)
      setSelectedAttestation(null)
    } catch (error) {
      // Error is handled by React Query
      console.error('Failed to sign attestation:', error)
    }
  }

  const openSignModal = (attestation: Attestation) => {
    setSelectedAttestation(attestation)
    setIsSignModalOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">Attestations</h1>
            <p className="text-body-md text-fg-muted mt-1">
              {stats.pending} attestations awaiting your signature
            </p>
          </div>

          {/* Summary Card */}
          <div className="flex items-center gap-4 px-4 py-3 bg-surface rounded-xl border border-border-light">
            <div className="text-center px-3 border-r border-border-light">
              <p className="text-heading-md text-warning font-semibold">{stats.pending}</p>
              <p className="text-label-xs text-fg-muted">Pending</p>
            </div>
            <div className="text-center px-3 border-r border-border-light">
              <p className="text-heading-md text-info font-semibold">{stats.signed}</p>
              <p className="text-label-xs text-fg-muted">Signed</p>
            </div>
            <div className="text-center px-3">
              <p className="text-heading-md text-success font-semibold">{stats.approved}</p>
              <p className="text-label-xs text-fg-muted">Approved</p>
            </div>
          </div>
        </div>
      </section>

      {/* Status Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {statusFilters.map((filter) => {
            const allAttestations = attestationsData?.items || []
            const count = filter.value === 'all'
              ? allAttestations.length
              : allAttestations.filter((a: any) => a.status === filter.value).length

            return (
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
                <span className={`ml-2 ${statusFilter === filter.value ? 'text-white/70' : 'text-fg-placeholder'}`}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Attestations List */}
      <section className="space-y-4">
        {filteredAttestations.map((attestation, index) => (
          <AttestationCard
            key={attestation.id}
            attestation={attestation}
            onSign={() => openSignModal(attestation)}
            className="animate-fade-up"
            style={{ animationDelay: `${(index + 2) * 50}ms` }}
          />
        ))}

        {filteredAttestations.length === 0 && !attestationsLoading && (
          <div className="py-12 text-center bg-surface rounded-xl border border-border-light">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
              <AttestationIcon className="w-8 h-8 text-fg-muted" />
            </div>
            <h3 className="text-label-lg text-fg mb-2">No attestations found</h3>
            <p className="text-body-md text-fg-muted">
              {statusFilter !== 'all'
                ? `No ${statusConfig[statusFilter as AttestationStatus]?.label.toLowerCase()} attestations`
                : 'Attestation requests from your students will appear here'
              }
            </p>
          </div>
        )}
      </section>

      {/* Pagination */}
      {attestationsData && attestationsData.hasMore && (
        <section className="flex justify-center">
          <Button
            variant="secondary"
            onClick={() => setPage(p => p + 1)}
            disabled={attestationsLoading}
          >
            Load More
          </Button>
        </section>
      )}

      {/* Sign Modal */}
      <Modal
        isOpen={isSignModalOpen}
        onClose={() => setIsSignModalOpen(false)}
        title="Sign Attestation"
        description="By signing, you confirm the information is accurate and complete"
      >
        {selectedAttestation && (
          <div className="space-y-4">
            <div className="p-4 bg-surface-tertiary rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-surface rounded-lg">
                  <DocumentIcon className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <p className="text-label-md text-fg font-medium">{selectedAttestation.documentName}</p>
                  <p className="text-body-sm text-fg-muted">{selectedAttestation.studentName}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-border-light">
                <p className="text-body-sm text-fg-muted">
                  <span className="font-medium">Document Type:</span> {selectedAttestation.documentType}
                </p>
              </div>
            </div>

            <div className="p-3 bg-info-bg rounded-lg flex items-start gap-2">
              <InfoIcon className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
              <p className="text-body-sm text-info">
                Your signature will be securely recorded with a timestamp and IP address for verification purposes.
              </p>
            </div>

            <div className="p-3 bg-warning-bg rounded-lg flex items-start gap-2">
              <WarningIcon className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
              <p className="text-body-sm text-warning">
                By signing, you attest that all information provided is true and accurate to the best of your knowledge.
              </p>
            </div>
          </div>
        )}

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => setIsSignModalOpen(false)}
            disabled={signMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSign}
            loading={signMutation.isPending}
            loadingText="Signing..."
          >
            <PenIcon className="w-4 h-4 mr-1" />
            Sign Attestation
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Attestation Card Component
// ============================================================================

interface AttestationCardProps {
  attestation: Attestation
  onSign: () => void
  className?: string
  style?: React.CSSProperties
}

function AttestationCard({
  attestation,
  onSign,
  className = '',
  style
}: AttestationCardProps) {
  const statusInfo = statusConfig[attestation.status]
  const isPending = attestation.status === 'pending'
  const now = new Date()
  const expiresIn = attestation.expiresAt.getTime() - now.getTime()
  const isExpiringSoon = isPending && expiresIn < 1000 * 60 * 60 * 24 * 2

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
          <div className="flex items-start gap-4 min-w-0">
            {/* Document icon */}
            <div className={`
              p-3 rounded-xl flex-shrink-0
              ${attestation.isFlagged ? 'bg-warning-bg' :
                attestation.status === 'approved' ? 'bg-success-bg' :
                attestation.status === 'rejected' ? 'bg-error-bg' : 'bg-brand-primary-subtle'}
            `}>
              {attestation.isFlagged ? (
                <FlagIcon className="w-5 h-5 text-warning" />
              ) : attestation.status === 'approved' ? (
                <CheckIcon className="w-5 h-5 text-success" />
              ) : attestation.status === 'rejected' ? (
                <XIcon className="w-5 h-5 text-error" />
              ) : (
                <DocumentIcon className="w-5 h-5 text-brand" />
              )}
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="text-label-md text-fg font-medium truncate">
                  {attestation.documentName}
                </h3>
                <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
              </div>

              <p className="text-body-sm text-fg-muted">
                {attestation.studentName} - {attestation.documentType}
              </p>

              <div className="flex items-center gap-3 mt-2 text-body-sm text-fg-placeholder">
                <span>Created {formatRelativeTime(attestation.createdAt)}</span>
                {attestation.signedAt && (
                  <>
                    <span>|</span>
                    <span className="text-success">Signed {formatRelativeTime(attestation.signedAt)}</span>
                  </>
                )}
                {isPending && (
                  <>
                    <span>|</span>
                    <span className={isExpiringSoon ? 'text-warning' : ''}>
                      Expires {formatRelativeTime(attestation.expiresAt)}
                    </span>
                  </>
                )}
              </div>

              {/* Flag reasons */}
              {attestation.isFlagged && attestation.flagReasons && attestation.flagReasons.length > 0 && (
                <div className="mt-3 px-3 py-2 bg-warning-bg rounded-lg">
                  <p className="text-body-xs text-warning font-medium mb-1">Flagged for review:</p>
                  <ul className="text-body-sm text-warning">
                    {attestation.flagReasons.map((reason, index) => (
                      <li key={index}>- {reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Rejection notes */}
              {attestation.status === 'rejected' && attestation.reviewNotes && (
                <div className="mt-3 px-3 py-2 bg-error-bg rounded-lg">
                  <p className="text-body-sm text-error">{attestation.reviewNotes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right side */}
          <div className="flex-shrink-0">
            {isPending && (
              <div className="p-2 rounded-full bg-warning-bg">
                <PenIcon className="w-4 h-4 text-warning" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actions footer */}
      {isPending && (
        <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light flex items-center justify-end gap-2">
          <Button variant="primary" size="sm" onClick={onSign}>
            <PenIcon className="w-4 h-4 mr-1" />
            Sign Attestation
          </Button>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function AttestationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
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

function FlagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
    </svg>
  )
}

function PenIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
    </svg>
  )
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  )
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
