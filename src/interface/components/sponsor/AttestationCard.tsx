'use client'

/**
 * AttestationCard Component
 *
 * Card showing attestation information with:
 * - Document name and type
 * - Status badge (pending, signed, approved, rejected, flagged)
 * - Student/sponsor info
 * - Signature status
 * - Action buttons (sign, approve, reject)
 */

import Link from 'next/link'
import { Badge, Button } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type AttestationStatus = 'pending' | 'signed' | 'approved' | 'rejected' | 'flagged' | 'expired'

export interface AttestationCardProps {
  id: string
  sponsorshipId: string
  documentId: string
  documentName: string
  documentType?: string
  status: AttestationStatus
  studentName?: string
  sponsorName?: string
  signedAt?: Date
  expiresAt?: Date
  createdAt: Date
  isFlagged?: boolean
  flagReasons?: string[]
  onSign?: () => void
  onApprove?: () => void
  onReject?: () => void
  href?: string
  className?: string
  style?: React.CSSProperties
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
// AttestationCard Component
// ============================================================================

export function AttestationCard({
  id: _id,
  sponsorshipId: _sponsorshipId,
  documentId: _documentId,
  documentName,
  documentType,
  status,
  studentName,
  sponsorName,
  signedAt,
  expiresAt,
  createdAt,
  isFlagged = false,
  flagReasons = [],
  onSign,
  onApprove,
  onReject,
  href,
  className = '',
  style,
}: AttestationCardProps) {
  const statusInfo = statusConfig[status]
  const isPending = status === 'pending'
  const isSigned = status === 'signed'
  const canSign = isPending && onSign
  const canReview = (isSigned || isFlagged) && (onApprove || onReject)
  const isExpiringSoon = isPending && expiresAt && (expiresAt.getTime() - new Date().getTime()) < 1000 * 60 * 60 * 24 * 2

  const cardContent = (
    <>
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          {/* Left side */}
          <div className="flex items-start gap-3 min-w-0">
            {/* Document Icon */}
            <div className={`
              w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
              ${status === 'approved' ? 'bg-success-bg' :
                status === 'rejected' ? 'bg-error-bg' :
                isFlagged ? 'bg-warning-bg' : 'bg-brand-primary-subtle'}
            `}>
              {status === 'approved' ? (
                <CheckIcon className="w-5 h-5 text-success" />
              ) : status === 'rejected' ? (
                <XIcon className="w-5 h-5 text-error" />
              ) : isFlagged ? (
                <FlagIcon className="w-5 h-5 text-warning" />
              ) : (
                <DocumentIcon className="w-5 h-5 text-brand" />
              )}
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-label-md text-fg font-medium truncate">
                  {documentName}
                </h3>
                <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
              </div>

              {documentType && (
                <p className="text-body-sm text-fg-muted">{documentType}</p>
              )}

              <div className="flex items-center gap-3 mt-2 text-body-sm text-fg-muted">
                {studentName && (
                  <span>Student: {studentName}</span>
                )}
                {sponsorName && (
                  <>
                    {studentName && <span className="text-fg-placeholder">|</span>}
                    <span>Sponsor: {sponsorName}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 mt-1 text-body-xs text-fg-placeholder">
                <span>Created {formatRelativeTime(createdAt)}</span>
                {signedAt && (
                  <>
                    <span>|</span>
                    <span className="text-success">Signed {formatRelativeTime(signedAt)}</span>
                  </>
                )}
                {isPending && expiresAt && (
                  <>
                    <span>|</span>
                    <span className={isExpiringSoon ? 'text-warning' : ''}>
                      Expires {formatRelativeTime(expiresAt)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right side - Status icon */}
          <div className="flex-shrink-0">
            {isPending && (
              <div className="p-2 rounded-full bg-warning-bg">
                <PenIcon className="w-4 h-4 text-warning" />
              </div>
            )}
            {isSigned && !isFlagged && (
              <div className="p-2 rounded-full bg-info-bg">
                <SignedIcon className="w-4 h-4 text-info" />
              </div>
            )}
          </div>
        </div>

        {/* Flag reasons */}
        {isFlagged && flagReasons.length > 0 && (
          <div className="mt-4 px-3 py-2 bg-warning-bg rounded-lg">
            <p className="text-body-xs text-warning font-medium mb-1">Flagged for review:</p>
            <ul className="text-body-sm text-warning">
              {flagReasons.map((reason, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-warning">-</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Actions footer */}
      {(canSign || canReview) && (
        <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light flex items-center justify-end gap-2">
          {canSign && (
            <Button variant="primary" size="sm" onClick={onSign}>
              <PenIcon className="w-4 h-4 mr-1" />
              Sign Attestation
            </Button>
          )}
          {canReview && (
            <>
              {onReject && (
                <Button variant="danger" size="sm" onClick={onReject}>
                  <XIcon className="w-4 h-4 mr-1" />
                  Reject
                </Button>
              )}
              {onApprove && (
                <Button variant="success" size="sm" onClick={onApprove}>
                  <CheckIcon className="w-4 h-4 mr-1" />
                  Approve
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </>
  )

  const cardClassName = `
    bg-surface rounded-xl border border-border-light shadow-card
    overflow-hidden
    ${href ? 'hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200' : ''}
    ${className}
  `

  if (href) {
    return (
      <Link href={href} className={cardClassName} style={style}>
        {cardContent}
      </Link>
    )
  }

  return (
    <div className={cardClassName} style={style}>
      {cardContent}
    </div>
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

function SignedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

export default AttestationCard
