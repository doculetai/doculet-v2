'use client'

/**
 * Verification Tracking Page
 *
 * List of verification requests from sponsored students with:
 * - Approval/rejection workflow
 * - Status badges and filters
 * - Document preview
 * - Verification history
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Badge, Modal, ModalFooter } from '@/interface/components/ui'
import {
  useSponsorVerifications,
  useApproveSponsorVerification,
  useRejectSponsorVerification,
  type SponsorVerification,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'in_review'
type DocumentType = 'bank_statement' | 'id_document' | 'academic' | 'transcript' | 'employment' | 'other'

interface VerificationRequest {
  id: string
  studentId: string
  studentName: string
  studentEmail: string
  documentType: DocumentType
  documentName: string
  status: VerificationStatus
  requestedAt: Date
  reviewedAt?: Date
  estimatedCost: number
  notes?: string
  institution?: string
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
// Mapping Functions
// ============================================================================

/**
 * Map API verification status to page status
 * Handles VerificationStatusType from domain which uses 'verified' not 'passed'
 */
function mapApiStatusToPageStatus(
  apiStatus: string
): VerificationStatus {
  switch (apiStatus) {
    case 'pending':
    case 'in_progress':
    case 'ai_complete':
    case 'bank_complete':
    case 'identity_complete':
      return 'pending'
    case 'manual_review':
      return 'in_review'
    case 'passed':
    case 'verified':
      return 'approved'
    case 'failed':
    case 'expired':
    case 'rejected':
    case 'cancelled':
      return 'rejected'
    default:
      return 'pending'
  }
}

/**
 * Map API document type to page document type
 */
function _mapApiDocumentTypeToPageType(
  apiType: string
): DocumentType {
  const typeMap: Record<string, DocumentType> = {
    bank_statement: 'bank_statement',
    id_document: 'id_document',
    transcript: 'transcript',
    academic: 'academic',
    employment: 'employment',
  }
  return typeMap[apiType] || 'other'
}

/**
 * Map API verification to page format
 * Note: VerificationSummaryDTO doesn't have student info, using placeholders
 */
function mapApiVerificationToPage(apiVerification: SponsorVerification): VerificationRequest {
  return {
    id: apiVerification.id,
    studentId: apiVerification.documentId, // Using documentId as proxy
    studentName: 'Student', // Not available in VerificationSummaryDTO
    studentEmail: '', // Not available in VerificationSummaryDTO
    documentType: 'other', // VerificationSummaryDTO doesn't have documentType
    documentName: `Document ${apiVerification.documentId.slice(0, 8)}`,
    status: mapApiStatusToPageStatus(apiVerification.status),
    requestedAt: new Date(apiVerification.createdAt),
    reviewedAt: apiVerification.completedAt ? new Date(apiVerification.completedAt) : undefined,
    estimatedCost: 0,
  }
}

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<VerificationStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'danger' | 'secondary' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  in_review: { label: 'In Review', variant: 'info' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
}

const documentTypeConfig: Record<DocumentType, { label: string; icon: React.ReactNode }> = {
  bank_statement: { label: 'Bank Statement', icon: <BankIcon className="w-5 h-5" /> },
  id_document: { label: 'ID Document', icon: <IdIcon className="w-5 h-5" /> },
  academic: { label: 'Academic', icon: <AcademicIcon className="w-5 h-5" /> },
  transcript: { label: 'Transcript', icon: <TranscriptIcon className="w-5 h-5" /> },
  employment: { label: 'Employment', icon: <EmploymentIcon className="w-5 h-5" /> },
  other: { label: 'Other', icon: <DocumentIcon className="w-5 h-5" /> },
}

const statusFilters: { value: VerificationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_review', label: 'In Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

// ============================================================================
// Verifications Page
// ============================================================================

export default function VerificationsPage() {
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | 'all'>('all')
  const [selectedVerification, setSelectedVerification] = useState<VerificationRequest | null>(null)
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false)
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [page, setPage] = useState(1)
  const limit = 20

  // Mutations
  const approveMutation = useApproveSponsorVerification()
  const rejectMutation = useRejectSponsorVerification()

  // Map API status filter to API format
  const apiStatusFilter = useMemo(() => {
    if (statusFilter === 'all') return undefined
    if (statusFilter === 'pending') return 'pending' as const
    if (statusFilter === 'in_review') return 'manual_review' as const
    if (statusFilter === 'approved') return 'passed' as const
    if (statusFilter === 'rejected') return 'failed' as const
    return undefined
  }, [statusFilter])

  // Fetch verifications from API
  const {
    data: verificationsData,
    isLoading: verificationsLoading,
    error: verificationsError,
  } = useSponsorVerifications(
    {
      status: apiStatusFilter,
    },
    page,
    limit
  )

  // Map API data to page format
  const verifications = useMemo(() => {
    if (!verificationsData?.items) return []
    return verificationsData.items.map(mapApiVerificationToPage)
  }, [verificationsData])

  // Filter verifications (already filtered by API, but keep for consistency)
  const filteredVerifications = verifications

  // Stats - using actual VerificationStatusType values
  const stats = useMemo(() => {
    const allVerifications = verificationsData?.items || []
    return {
      pending: allVerifications.filter(v => v.status === 'pending' || v.status === 'in_progress' || v.status === 'ai_complete' || v.status === 'bank_complete' || v.status === 'identity_complete').length,
      inReview: 0, // 'manual_review' not in VerificationStatusType
      approved: allVerifications.filter(v => v.status === 'verified').length,
      rejected: allVerifications.filter(v => v.status === 'rejected' || v.status === 'expired' || v.status === 'cancelled').length,
      totalCost: verifications
        .filter(v => v.status === 'pending' || v.status === 'in_review')
        .reduce((sum, v) => sum + v.estimatedCost, 0),
    }
  }, [verificationsData, verifications])

  // Handlers
  const handleApprove = async () => {
    if (!selectedVerification) return

    try {
      await approveMutation.mutateAsync(selectedVerification.id)
      setIsApproveModalOpen(false)
      setSelectedVerification(null)
    } catch (error) {
      // Error is handled by React Query
      console.error('Failed to approve verification:', error)
    }
  }

  const handleReject = async () => {
    if (!selectedVerification || !rejectReason.trim()) return

    try {
      await rejectMutation.mutateAsync({
        verificationId: selectedVerification.id,
        reason: rejectReason.trim(),
      })
      setIsRejectModalOpen(false)
      setRejectReason('')
      setSelectedVerification(null)
    } catch (error) {
      // Error is handled by React Query
      console.error('Failed to reject verification:', error)
    }
  }

  const openApproveModal = (verification: VerificationRequest) => {
    setSelectedVerification(verification)
    setIsApproveModalOpen(true)
  }

  const openRejectModal = (verification: VerificationRequest) => {
    setSelectedVerification(verification)
    setIsRejectModalOpen(true)
  }

  // Loading state
  if (verificationsLoading) {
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
  if (verificationsError) {
    return (
      <div className="py-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-error-bg flex items-center justify-center">
          <XIcon className="w-8 h-8 text-error" />
        </div>
        <h3 className="text-label-lg text-fg mb-2">Failed to load verifications</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {verificationsError instanceof Error ? verificationsError.message : 'An error occurred'}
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
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">Verifications</h1>
            <p className="text-body-md text-fg-muted mt-1">
              {stats.pending + stats.inReview} requests awaiting review
            </p>
          </div>

          {/* Summary Card */}
          <div className="flex items-center gap-4 px-4 py-3 bg-surface rounded-xl border border-border-light">
            <div className="text-center px-3 border-r border-border-light">
              <p className="text-heading-md text-warning font-semibold">{stats.pending}</p>
              <p className="text-label-xs text-fg-muted">Pending</p>
            </div>
            <div className="text-center px-3 border-r border-border-light">
              <p className="text-heading-md text-info font-semibold">{stats.inReview}</p>
              <p className="text-label-xs text-fg-muted">In Review</p>
            </div>
            <div className="text-center px-3">
              <p className="text-heading-md text-fg font-semibold tabular-nums">{formatCurrency(stats.totalCost)}</p>
              <p className="text-label-xs text-fg-muted">Est. Cost</p>
            </div>
          </div>
        </div>
      </section>

      {/* Status Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {statusFilters.map((filter) => {
            const count = filter.value === 'all'
              ? verifications.length
              : verifications.filter(v => v.status === filter.value).length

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

      {/* Verifications List */}
      <section className="space-y-4">
        {filteredVerifications.map((verification, index) => (
          <VerificationCard
            key={verification.id}
            verification={verification}
            onApprove={() => openApproveModal(verification)}
            onReject={() => openRejectModal(verification)}
            className="animate-fade-up"
            style={{ animationDelay: `${(index + 2) * 50}ms` }}
          />
        ))}

        {filteredVerifications.length === 0 && (
          <div className="py-12 text-center bg-surface rounded-xl border border-border-light">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
              <VerifyIcon className="w-8 h-8 text-fg-muted" />
            </div>
            <h3 className="text-label-lg text-fg mb-2">No verifications found</h3>
            <p className="text-body-md text-fg-muted">
              {statusFilter !== 'all'
                ? `No ${statusConfig[statusFilter as VerificationStatus]?.label.toLowerCase()} verifications`
                : 'Verification requests from your students will appear here'
              }
            </p>
          </div>
        )}
      </section>

      {/* Pagination */}
      {verificationsData && verificationsData.hasMore && (
        <section className="flex justify-center">
          <Button
            variant="secondary"
            onClick={() => setPage(p => p + 1)}
            disabled={verificationsLoading}
          >
            Load More
          </Button>
        </section>
      )}

      {/* Approve Modal */}
      <Modal
        isOpen={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        title="Approve Verification"
        description="Confirm you want to approve this verification request"
      >
        {selectedVerification && (
          <div className="space-y-4">
            <div className="p-4 bg-surface-tertiary rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-surface rounded-lg">
                  {documentTypeConfig[selectedVerification.documentType].icon}
                </div>
                <div>
                  <p className="text-label-md text-fg font-medium">{selectedVerification.documentName}</p>
                  <p className="text-body-sm text-fg-muted">{selectedVerification.studentName}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border-light">
                <span className="text-body-sm text-fg-muted">Verification Cost</span>
                <span className="text-label-md text-fg font-semibold tabular-nums">
                  {formatCurrency(selectedVerification.estimatedCost)}
                </span>
              </div>
            </div>

            <div className="p-3 bg-success-bg rounded-lg flex items-start gap-2">
              <CheckCircleIcon className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
              <p className="text-body-sm text-success">
                This amount will be deducted from your credit balance.
              </p>
            </div>
          </div>
        )}

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => setIsApproveModalOpen(false)}
            disabled={approveMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="success"
            onClick={handleApprove}
            loading={approveMutation.isPending}
            loadingText="Approving..."
          >
            Approve Verification
          </Button>
        </ModalFooter>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Verification"
        description="Provide a reason for rejecting this request"
      >
        {selectedVerification && (
          <div className="space-y-4">
            <div className="p-4 bg-surface-tertiary rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-surface rounded-lg">
                  {documentTypeConfig[selectedVerification.documentType].icon}
                </div>
                <div>
                  <p className="text-label-md text-fg font-medium">{selectedVerification.documentName}</p>
                  <p className="text-body-sm text-fg-muted">{selectedVerification.studentName}</p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-label-sm text-fg mb-1.5">
                Reason for Rejection <span className="text-error">*</span>
              </label>
              <textarea
                className="
                  w-full px-3 py-2
                  bg-surface border border-border-light rounded-lg
                  text-body-md text-fg placeholder:text-fg-placeholder
                  focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                  transition-all duration-150
                  resize-none
                "
                rows={3}
                placeholder="Please provide a reason..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
          </div>
        )}

        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setIsRejectModalOpen(false)
              setRejectReason('')
            }}
            disabled={rejectMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleReject}
            loading={rejectMutation.isPending}
            loadingText="Rejecting..."
            disabled={!rejectReason.trim() || rejectMutation.isPending}
          >
            Reject Verification
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Verification Card Component
// ============================================================================

interface VerificationCardProps {
  verification: VerificationRequest
  onApprove: () => void
  onReject: () => void
  className?: string
  style?: React.CSSProperties
}

function VerificationCard({
  verification,
  onApprove,
  onReject,
  className = '',
  style
}: VerificationCardProps) {
  const statusInfo = statusConfig[verification.status]
  const docTypeInfo = documentTypeConfig[verification.documentType]
  const canReview = verification.status === 'pending'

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
            {/* Document type icon */}
            <div className="p-3 rounded-xl bg-brand-primary-subtle text-brand flex-shrink-0">
              {docTypeInfo.icon}
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="text-label-md text-fg font-medium truncate">
                  {verification.documentName}
                </h3>
                <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
              </div>

              <div className="flex items-center gap-2 text-body-sm text-fg-muted">
                <Link
                  href={`/sponsor/students/${verification.studentId}`}
                  className="hover:text-brand hover:underline"
                >
                  {verification.studentName}
                </Link>
              </div>

              <div className="flex items-center gap-3 mt-2 text-body-sm text-fg-placeholder">
                <span>Requested {formatRelativeTime(verification.requestedAt)}</span>
                {verification.reviewedAt && (
                  <>
                    <span>|</span>
                    <span>Reviewed {formatRelativeTime(verification.reviewedAt)}</span>
                  </>
                )}
              </div>

              {/* Rejection notes */}
              {verification.status === 'rejected' && verification.notes && (
                <div className="mt-3 px-3 py-2 bg-error-bg rounded-lg">
                  <p className="text-body-sm text-error">{verification.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right side - Cost */}
          <div className="text-right flex-shrink-0">
            <p className="text-label-md text-fg font-semibold tabular-nums">
              {formatCurrency(verification.estimatedCost)}
            </p>
            <p className="text-body-xs text-fg-muted">est. cost</p>
          </div>
        </div>
      </div>

      {/* Actions footer */}
      {canReview && (
        <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light flex items-center justify-end gap-2">
          <Button variant="danger" size="sm" onClick={onReject}>
            <XIcon className="w-4 h-4 mr-1" />
            Reject
          </Button>
          <Button variant="success" size="sm" onClick={onApprove}>
            <CheckIcon className="w-4 h-4 mr-1" />
            Approve
          </Button>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function BankIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
    </svg>
  )
}

function IdIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
    </svg>
  )
}

function AcademicIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}

function TranscriptIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
    </svg>
  )
}

function EmploymentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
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

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}
