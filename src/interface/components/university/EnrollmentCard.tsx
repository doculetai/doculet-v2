'use client'

/**
 * EnrollmentCard Component
 *
 * Displays a student enrollment with:
 * - Student and program info
 * - Enrollment status
 * - Funding verification status
 * - Quick actions
 */

import Link from 'next/link'
import { Badge, Button } from '@/interface/components/ui'
import type { CSSProperties } from 'react'

// ============================================================================
// Types
// ============================================================================

export type EnrollmentStatus =
  | 'pending'
  | 'active'
  | 'completed'
  | 'withdrawn'
  | 'deferred'
  | 'suspended'

export interface FundingVerification {
  termCovered: string
  verifiedAmountCents: number
  requiredAmountCents: number
  verifiedAt: Date
}

export interface Enrollment {
  id: string
  studentId: string
  studentName: string
  studentEmail: string
  program: string
  programCode: string
  faculty: string
  intake: string
  status: EnrollmentStatus
  activatedAt: Date | null
  expectedGraduationDate: Date | null
  fundingVerifications: FundingVerification[]
  deferredTo?: string
  suspensionReason?: string
}

export interface EnrollmentCardProps {
  enrollment: Enrollment
  onActivate?: () => void
  onDefer?: () => void
  onSuspend?: () => void
  isSelected?: boolean
  onSelect?: () => void
  className?: string
  style?: CSSProperties
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date | null): string {
  if (!date) return 'N/A'
  return date.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

function getStatusConfig(status: EnrollmentStatus) {
  const config = {
    pending: { variant: 'warning' as const, label: 'Pending Activation' },
    active: { variant: 'success' as const, label: 'Active' },
    completed: { variant: 'info' as const, label: 'Completed' },
    withdrawn: { variant: 'danger' as const, label: 'Withdrawn' },
    deferred: { variant: 'secondary' as const, label: 'Deferred' },
    suspended: { variant: 'danger' as const, label: 'Suspended' },
  }
  return config[status]
}

// ============================================================================
// EnrollmentCard Component
// ============================================================================

export function EnrollmentCard({
  enrollment,
  onActivate,
  onDefer,
  onSuspend,
  isSelected = false,
  onSelect,
  className = '',
  style,
}: EnrollmentCardProps) {
  const statusConfig = getStatusConfig(enrollment.status)
  const isPending = enrollment.status === 'pending'
  const isActive = enrollment.status === 'active'

  // Calculate funding coverage
  const totalVerified = enrollment.fundingVerifications.reduce(
    (sum, v) => sum + v.verifiedAmountCents,
    0
  )
  const totalRequired = enrollment.fundingVerifications.reduce(
    (sum, v) => sum + v.requiredAmountCents,
    0
  )
  const fundingCoverage = totalRequired > 0 ? (totalVerified / totalRequired) * 100 : 0

  return (
    <article
      className={`
        group relative
        bg-surface rounded-xl
        border border-border-light
        shadow-card
        overflow-hidden
        transition-all duration-200 ease-smooth
        hover:shadow-card-hover
        ${isSelected ? 'ring-2 ring-brand border-brand' : ''}
        ${enrollment.status === 'suspended' ? 'border-l-4 border-l-error' : ''}
        ${enrollment.status === 'deferred' ? 'border-l-4 border-l-warning' : ''}
        ${className}
      `}
      style={style}
    >
      {/* Selection Checkbox */}
      {onSelect && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onSelect()
          }}
          className="absolute top-4 left-4 z-10"
        >
          <span
            className={`
              w-5 h-5 rounded border-2 flex items-center justify-center transition-colors
              ${isSelected ? 'bg-brand border-brand' : 'border-border-light bg-surface hover:border-brand'}
            `}
          >
            {isSelected && <CheckIcon className="w-3 h-3 text-white" />}
          </span>
        </button>
      )}

      <Link href={`/university/students/${enrollment.studentId}`} className="block p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className={`flex-1 min-w-0 ${onSelect ? 'pl-7' : ''}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-label-xs text-fg-muted font-mono">{enrollment.id}</span>
            </div>
            <h3 className="text-label-md text-fg font-medium truncate group-hover:text-brand transition-colors">
              {enrollment.studentName}
            </h3>
            <p className="text-body-sm text-fg-muted truncate">{enrollment.studentEmail}</p>
          </div>
          <Badge variant={statusConfig.variant} size="sm">
            {statusConfig.label}
          </Badge>
        </div>

        {/* Program Info */}
        <div className="mb-4 p-3 bg-surface-tertiary rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex-1 min-w-0">
              <p className="text-label-sm text-fg truncate">{enrollment.program}</p>
              <p className="text-body-xs text-fg-muted">{enrollment.faculty}</p>
            </div>
            <span className="text-label-xs text-fg-muted font-mono">{enrollment.programCode}</span>
          </div>
          <div className="flex items-center gap-4 text-body-xs text-fg-muted">
            <span>Intake: <span className="text-fg font-medium">{enrollment.intake}</span></span>
            {enrollment.expectedGraduationDate && (
              <span>Graduation: <span className="text-fg font-medium">{formatDate(enrollment.expectedGraduationDate)}</span></span>
            )}
          </div>
        </div>

        {/* Funding Status */}
        {enrollment.fundingVerifications.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-body-xs mb-2">
              <span className="text-fg-muted">Funding Verification</span>
              <span className="text-fg font-medium">
                {formatCurrency(totalVerified)} / {formatCurrency(totalRequired)}
              </span>
            </div>
            <div className="h-2 bg-surface-tertiary rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  fundingCoverage >= 100 ? 'bg-success' : fundingCoverage >= 75 ? 'bg-brand' : 'bg-warning'
                }`}
                style={{ width: `${Math.min(fundingCoverage, 100)}%` }}
              />
            </div>
            <p className="text-body-xs text-fg-muted mt-1">
              {fundingCoverage >= 100 ? 'Fully funded' : `${Math.round(fundingCoverage)}% funded`}
            </p>
          </div>
        )}

        {/* Status-specific Info */}
        {enrollment.status === 'deferred' && enrollment.deferredTo && (
          <div className="mb-4 p-2 bg-warning-bg rounded-lg">
            <p className="text-body-xs text-warning">
              <span className="font-medium">Deferred to:</span> {enrollment.deferredTo}
            </p>
          </div>
        )}

        {enrollment.status === 'suspended' && enrollment.suspensionReason && (
          <div className="mb-4 p-2 bg-error-bg rounded-lg">
            <p className="text-body-xs text-error">
              <span className="font-medium">Reason:</span> {enrollment.suspensionReason}
            </p>
          </div>
        )}

        {/* Activation Date */}
        {enrollment.activatedAt && (
          <div className="flex items-center gap-2 text-body-xs text-fg-muted">
            <CalendarIcon className="w-3.5 h-3.5" />
            Activated on {formatDate(enrollment.activatedAt)}
          </div>
        )}
      </Link>

      {/* Actions */}
      {(isPending || isActive) && (onActivate || onDefer || onSuspend) && (
        <div className="px-5 py-3 border-t border-border-light bg-surface-tertiary flex items-center justify-end gap-2">
          {isPending && onActivate && (
            <Button variant="primary" size="sm" onClick={onActivate}>
              <ActivateIcon className="w-4 h-4 mr-1" />
              Activate
            </Button>
          )}
          {isActive && onDefer && (
            <Button variant="secondary" size="sm" onClick={onDefer}>
              Defer
            </Button>
          )}
          {isActive && onSuspend && (
            <Button variant="secondary" size="sm" onClick={onSuspend}>
              Suspend
            </Button>
          )}
        </div>
      )}
    </article>
  )
}

// ============================================================================
// Icons
// ============================================================================

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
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

function ActivateIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
    </svg>
  )
}

export default EnrollmentCard
