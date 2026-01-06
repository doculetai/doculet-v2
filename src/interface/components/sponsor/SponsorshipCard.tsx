'use client'

/**
 * SponsorshipCard Component
 *
 * Card showing sponsorship relationship information with:
 * - Student/sponsor names and avatar
 * - Relationship type badge
 * - Status indicator
 * - Commitment details
 * - Quick actions (terminate, view details)
 */

import Link from 'next/link'
import { Badge, Button } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type SponsorshipStatus = 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired'
export type SponsorRelationship =
  | 'parent'
  | 'grandparent'
  | 'sibling'
  | 'uncle_aunt'
  | 'cousin'
  | 'spouse'
  | 'employer'
  | 'scholarship'
  | 'government'
  | 'organization'
  | 'friend'
  | 'self'
  | 'other'

export interface SponsorshipCardProps {
  id: string
  studentId: string
  studentName: string
  studentEmail?: string
  sponsorId: string
  sponsorName: string
  sponsorEmail?: string
  relationship: SponsorRelationship
  status: SponsorshipStatus
  commitmentAmountCents?: number
  commitmentCurrency?: string
  commitmentPeriod?: 'one_time' | 'monthly' | 'semester' | 'annual'
  isFlagged?: boolean
  createdAt: Date
  lastActivityAt?: Date
  onTerminate?: () => void
  onViewDetails?: () => void
  href?: string
  viewAs?: 'student' | 'sponsor' | 'admin'
  className?: string
  style?: React.CSSProperties
}

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<SponsorshipStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'secondary' | 'danger' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  accepted: { label: 'Active', variant: 'success' },
  declined: { label: 'Declined', variant: 'secondary' },
  revoked: { label: 'Terminated', variant: 'danger' },
  expired: { label: 'Expired', variant: 'secondary' },
}

const relationshipLabels: Record<SponsorRelationship, string> = {
  parent: 'Parent',
  grandparent: 'Grandparent',
  sibling: 'Sibling',
  uncle_aunt: 'Uncle/Aunt',
  cousin: 'Cousin',
  spouse: 'Spouse',
  employer: 'Employer',
  scholarship: 'Scholarship',
  government: 'Government',
  organization: 'Organization',
  friend: 'Family Friend',
  self: 'Self',
  other: 'Other',
}

const periodLabels: Record<string, string> = {
  one_time: 'One-time',
  monthly: 'Monthly',
  semester: 'Per Semester',
  annual: 'Annually',
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatCurrency(amountCents: number, currency: string = 'NGN'): string {
  const amount = amountCents / 100
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: currency,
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
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' })
}

// ============================================================================
// SponsorshipCard Component
// ============================================================================

export function SponsorshipCard({
  id: _id,
  studentId: _studentId,
  studentName,
  studentEmail,
  sponsorId: _sponsorId,
  sponsorName,
  sponsorEmail,
  relationship,
  status,
  commitmentAmountCents,
  commitmentCurrency = 'NGN',
  commitmentPeriod,
  isFlagged = false,
  createdAt,
  lastActivityAt,
  onTerminate,
  onViewDetails,
  href,
  viewAs = 'student',
  className = '',
  style,
}: SponsorshipCardProps) {
  const statusInfo = statusConfig[status]
  const relationshipLabel = relationshipLabels[relationship]
  const isActive = status === 'accepted'
  const canTerminate = isActive && onTerminate

  // Determine what to display based on viewAs
  const primaryName = viewAs === 'sponsor' ? studentName : sponsorName
  const primaryEmail = viewAs === 'sponsor' ? studentEmail : sponsorEmail
  const primaryLabel = viewAs === 'sponsor' ? 'Student' : 'Sponsor'
  const initials = primaryName.split(' ').map(n => n[0]).join('')

  const cardContent = (
    <>
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          {/* Left side */}
          <div className="flex items-start gap-3 min-w-0">
            {/* Avatar */}
            <div className={`
              w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0
              ${isFlagged ? 'bg-warning-bg' : 'bg-brand-primary-subtle'}
            `}>
              {isFlagged ? (
                <FlagIcon className="w-6 h-6 text-warning" />
              ) : (
                <span className="text-label-lg text-brand font-medium">{initials}</span>
              )}
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="text-label-md text-fg font-medium truncate">{primaryName}</h3>
                <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
                {isFlagged && (
                  <Badge variant="warning" size="sm">Flagged</Badge>
                )}
              </div>

              {primaryEmail && (
                <p className="text-body-sm text-fg-muted truncate">{primaryEmail}</p>
              )}

              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <Badge variant="secondary" size="sm">{relationshipLabel}</Badge>
                <span className="text-body-xs text-fg-placeholder">
                  {primaryLabel} since {formatRelativeTime(createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Right side - Commitment */}
          {commitmentAmountCents && commitmentAmountCents > 0 && (
            <div className="text-right flex-shrink-0">
              <p className="text-label-md text-fg font-semibold tabular-nums">
                {formatCurrency(commitmentAmountCents, commitmentCurrency)}
              </p>
              {commitmentPeriod && (
                <p className="text-body-xs text-fg-muted">
                  {periodLabels[commitmentPeriod]}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Last activity */}
        {lastActivityAt && (
          <div className="mt-3 pt-3 border-t border-border-light">
            <p className="text-body-xs text-fg-placeholder">
              Last activity: {formatRelativeTime(lastActivityAt)}
            </p>
          </div>
        )}
      </div>

      {/* Actions footer */}
      {(canTerminate || onViewDetails) && (
        <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light flex items-center justify-end gap-2">
          {canTerminate && (
            <Button variant="danger" size="sm" onClick={(e) => { e.preventDefault(); onTerminate(); }}>
              Terminate
            </Button>
          )}
          {onViewDetails && (
            <Button variant="secondary" size="sm" onClick={(e) => { e.preventDefault(); onViewDetails(); }}>
              View Details
              <ChevronRightIcon className="w-4 h-4 ml-1" />
            </Button>
          )}
        </div>
      )}
    </>
  )

  const cardClassName = `
    bg-surface rounded-xl border border-border-light shadow-card
    overflow-hidden
    ${href ? 'block hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200' : ''}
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

function FlagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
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

export default SponsorshipCard
