'use client'

/**
 * SponsorCard Component
 *
 * Displays sponsor information including name, credits, and attestation status.
 * Premium visual treatment with gold accents.
 */

import Image from 'next/image'
import { Badge } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type AttestationStatus = 'not_requested' | 'pending' | 'approved' | 'rejected'

export interface SponsorCardProps {
  sponsorName: string
  sponsorType: 'individual' | 'organization'
  remainingCredits: number
  totalCredits: number
  attestationStatus: AttestationStatus
  sponsorAvatarUrl?: string
  sponsorInitials?: string
  onRequestAttestation?: () => void
  onViewDetails?: () => void
  className?: string
}

// ============================================================================
// Status Configuration
// ============================================================================

const attestationConfig: Record<AttestationStatus, { label: string; intent: 'secondary' | 'warning' | 'success' | 'danger' }> = {
  not_requested: { label: 'Not Requested', intent: 'secondary' },
  pending: { label: 'Pending', intent: 'warning' },
  approved: { label: 'Approved', intent: 'success' },
  rejected: { label: 'Rejected', intent: 'danger' },
}

// ============================================================================
// SponsorCard Component
// ============================================================================

export function SponsorCard({
  sponsorName,
  sponsorType,
  remainingCredits,
  totalCredits,
  attestationStatus,
  sponsorAvatarUrl,
  sponsorInitials,
  onRequestAttestation,
  onViewDetails,
  className = '',
}: SponsorCardProps) {
  const creditPercentage = (remainingCredits / totalCredits) * 100
  const isLowCredits = creditPercentage < 20
  const statusInfo = attestationConfig[attestationStatus]

  return (
    <article
      className={`
        relative overflow-hidden
        bg-surface rounded-xl
        border border-border-light
        shadow-card
        ${className}
      `}
    >
      {/* Gold accent gradient at top */}
      <div className="h-1.5 bg-gradient-to-r from-brand-gold via-amber-400 to-brand-gold" />

      {/* Content */}
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start gap-4 mb-5">
          {/* Avatar */}
          {sponsorAvatarUrl ? (
            <Image
              src={sponsorAvatarUrl}
              alt={`${sponsorName} avatar`}
              width={48}
              height={48}
              className="w-12 h-12 rounded-xl object-cover ring-2 ring-brand-gold/20"
              loading="lazy"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-gold/20 to-amber-500/20 flex items-center justify-center ring-2 ring-brand-gold/20">
              {sponsorType === 'organization' ? (
                <BuildingIcon className="w-6 h-6 text-brand-gold" />
              ) : (
                <span className="text-label-lg text-brand-gold font-semibold">
                  {sponsorInitials ?? sponsorName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          )}

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-label-md text-fg font-semibold truncate">
                {sponsorName}
              </h3>
              <SponsorBadge />
            </div>
            <p className="text-body-sm text-fg-muted capitalize">
              {sponsorType === 'organization' ? 'Organization' : 'Individual Sponsor'}
            </p>
          </div>
        </div>

        {/* Credits section */}
        <div className="mb-5">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-label-sm text-fg-muted">Remaining Credits</span>
            <div className="flex items-baseline gap-1">
              <span className={`text-heading-md font-semibold tabular-nums ${isLowCredits ? 'text-warning' : 'text-fg'}`}>
                {formatCurrency(remainingCredits)}
              </span>
              <span className="text-body-sm text-fg-muted">
                / {formatCurrency(totalCredits)}
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="relative h-2 bg-surface-tertiary rounded-full overflow-hidden">
            <div
              className={`
                absolute inset-y-0 left-0 rounded-full transition-all duration-500
                ${isLowCredits ? 'bg-warning' : 'bg-gradient-to-r from-brand-gold to-amber-400'}
              `}
              style={{ width: `${creditPercentage}%` }}
            />
          </div>

          {isLowCredits && (
            <p className="mt-2 text-body-xs text-warning flex items-center gap-1">
              <WarningIcon className="w-3.5 h-3.5" />
              Credits running low
            </p>
          )}
        </div>

        {/* Attestation status */}
        <div className="flex items-center justify-between py-3 border-t border-border-light">
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Attestation</span>
            <Badge variant={statusInfo.intent} size="sm">
              {statusInfo.label}
            </Badge>
          </div>

          {attestationStatus === 'not_requested' && onRequestAttestation && (
            <button
              onClick={onRequestAttestation}
              className="text-label-sm text-brand hover:underline"
            >
              Request
            </button>
          )}

          {attestationStatus === 'approved' && (
            <VerifiedIcon className="w-5 h-5 text-success" />
          )}
        </div>

        {/* View details link */}
        {onViewDetails && (
          <button
            onClick={onViewDetails}
            className="
              mt-3 w-full py-2.5
              text-label-sm text-brand
              bg-brand-primary-subtle hover:bg-brand-primary-subtle/70
              rounded-lg
              transition-colors duration-150
              flex items-center justify-center gap-2
            "
          >
            View Sponsorship Details
            <ArrowRightIcon className="w-4 h-4" />
          </button>
        )}
      </div>
    </article>
  )
}

// ============================================================================
// Sponsor Badge
// ============================================================================

function SponsorBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-brand-gold/10 text-brand-gold text-label-xs rounded">
      <StarIcon className="w-3 h-3" />
      Sponsor
    </span>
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

// ============================================================================
// Icons
// ============================================================================

function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
    </svg>
  )
}

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" clipRule="evenodd" />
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

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M16.403 12.652a3 3 0 000-5.304 3 3 0 00-3.75-3.751 3 3 0 00-5.305 0 3 3 0 00-3.751 3.75 3 3 0 000 5.305 3 3 0 003.75 3.751 3 3 0 005.305 0 3 3 0 003.751-3.75zm-2.546-4.46a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  )
}

export default SponsorCard
