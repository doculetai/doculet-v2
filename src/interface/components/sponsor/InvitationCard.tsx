'use client'

/**
 * InvitationCard Component
 *
 * Card showing pending invitation with:
 * - Student email/name
 * - Status badge
 * - Credits allocated
 * - Sent/expiry dates
 * - Optional message preview
 * - Action buttons (resend/cancel)
 */

import { Badge, Button } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'cancelled'

export interface InvitationCardProps {
  id: string
  email: string
  name?: string
  creditsAllocated: number
  status: InvitationStatus
  sentAt: Date
  expiresAt: Date
  acceptedAt?: Date
  message?: string
  onResend?: () => void
  onCancel?: () => void
  className?: string
  style?: React.CSSProperties
}

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<InvitationStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'secondary' | 'danger' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  accepted: { label: 'Accepted', variant: 'success' },
  expired: { label: 'Expired', variant: 'secondary' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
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
// InvitationCard Component
// ============================================================================

export function InvitationCard({
  id: _id,
  email,
  name,
  creditsAllocated,
  status,
  sentAt,
  expiresAt,
  acceptedAt,
  message,
  onResend,
  onCancel,
  className = '',
  style,
}: InvitationCardProps) {
  const statusInfo = statusConfig[status]
  const isPending = status === 'pending'
  const isExpired = status === 'expired'
  const now = new Date()
  const expiresIn = expiresAt.getTime() - now.getTime()
  const isExpiringSoon = isPending && expiresIn < 1000 * 60 * 60 * 24 * 2 // 2 days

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
              ${status === 'accepted' ? 'bg-success-bg' : 'bg-brand-primary-subtle'}
            `}>
              {status === 'accepted' ? (
                <CheckIcon className="w-5 h-5 text-success" />
              ) : (
                <MailIcon className="w-5 h-5 text-brand" />
              )}
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-label-md text-fg font-medium truncate">
                  {name || email}
                </p>
                <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
              </div>
              {name && (
                <p className="text-body-sm text-fg-muted truncate">{email}</p>
              )}
              <div className="flex items-center gap-3 mt-2 text-body-sm text-fg-muted">
                <span>Sent {formatRelativeTime(sentAt)}</span>
                {isPending && (
                  <>
                    <span className="text-fg-placeholder">|</span>
                    <span className={isExpiringSoon ? 'text-warning' : ''}>
                      Expires {formatRelativeTime(expiresAt)}
                    </span>
                  </>
                )}
                {acceptedAt && (
                  <>
                    <span className="text-fg-placeholder">|</span>
                    <span className="text-success">Accepted {formatRelativeTime(acceptedAt)}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right side - Credits */}
          <div className="text-right flex-shrink-0">
            <p className="text-label-md text-fg font-medium tabular-nums">
              {formatCurrency(creditsAllocated)}
            </p>
            <p className="text-body-xs text-fg-muted">allocated</p>
          </div>
        </div>

        {/* Message preview */}
        {message && (
          <div className="mt-4 px-3 py-2 bg-surface-tertiary rounded-lg">
            <p className="text-body-sm text-fg-muted italic">"{message}"</p>
          </div>
        )}
      </div>

      {/* Actions footer */}
      {(isPending || isExpired) && (onResend || onCancel) && (
        <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light flex items-center justify-end gap-2">
          {isExpired && onResend && (
            <Button variant="primary" size="sm" onClick={onResend}>
              <ResendIcon className="w-4 h-4 mr-1" />
              Resend
            </Button>
          )}
          {isPending && (
            <>
              {onResend && (
                <Button variant="secondary" size="sm" onClick={onResend}>
                  <ResendIcon className="w-4 h-4 mr-1" />
                  Resend
                </Button>
              )}
              {onCancel && (
                <Button variant="ghost" size="sm" onClick={onCancel}>
                  Cancel
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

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

function ResendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

export default InvitationCard
