'use client'

/**
 * StudentCard Component
 *
 * Card showing sponsored student information with:
 * - Student name, email, and avatar
 * - Status badge (active, pending, completed, suspended)
 * - Credit usage progress
 * - Institution and program info
 * - Quick stats (verifications completed/pending)
 */

import Link from 'next/link'
import Image from 'next/image'
import { Badge } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type StudentStatus = 'active' | 'pending' | 'completed' | 'suspended'

export interface StudentCardProps {
  id: string
  name: string
  email: string
  status: StudentStatus
  creditsUsed: number
  creditsAllocated: number
  avatarUrl?: string
  institution?: string
  program?: string
  verificationsCompleted?: number
  verificationsPending?: number
  lastActivity?: Date
  href?: string
  onClick?: () => void
  className?: string
  style?: React.CSSProperties
}

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<StudentStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'secondary' }> = {
  active: { label: 'Active', variant: 'success' },
  pending: { label: 'Pending', variant: 'warning' },
  completed: { label: 'Completed', variant: 'info' },
  suspended: { label: 'Suspended', variant: 'secondary' },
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
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

// ============================================================================
// StudentCard Component
// ============================================================================

export function StudentCard({
  id: _id,
  name,
  email,
  status,
  creditsUsed,
  creditsAllocated,
  avatarUrl,
  institution,
  program,
  verificationsCompleted = 0,
  verificationsPending = 0,
  lastActivity,
  href,
  onClick,
  className = '',
  style,
}: StudentCardProps) {
  const statusInfo = statusConfig[status]
  const usagePercentage = Math.round((creditsUsed / creditsAllocated) * 100)
  const initials = name.split(' ').map(n => n[0]).join('')

  const cardContent = (
    <>
      {/* Header */}
      <div className="p-5 pb-4">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="w-12 h-12 rounded-full bg-brand-primary-subtle flex items-center justify-center flex-shrink-0 overflow-hidden">
            {avatarUrl ? (
              <Image src={avatarUrl} alt={name} width={48} height={48} className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <span className="text-label-lg text-brand font-medium">{initials}</span>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-label-md text-fg font-medium truncate">{name}</h3>
              <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
            </div>
            <p className="text-body-sm text-fg-muted truncate">{email}</p>
          </div>
        </div>

        {/* Institution & Program */}
        {institution && (
          <div className="mt-3 flex items-center gap-2 text-body-sm text-fg-muted">
            <InstitutionIcon className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{institution}</span>
            {program && (
              <>
                <span className="text-fg-placeholder">|</span>
                <span className="truncate">{program}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="px-5 py-3 bg-surface-tertiary border-t border-border-light">
        <div className="flex items-center justify-between mb-2">
          <span className="text-label-xs text-fg-muted">Credits Used</span>
          <span className="text-label-sm text-fg tabular-nums">{formatCurrency(creditsUsed)}</span>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 bg-surface rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              usagePercentage >= 90 ? 'bg-warning' : 'bg-brand'
            }`}
            style={{ width: `${usagePercentage}%` }}
          />
        </div>

        <div className="flex items-center justify-between mt-2 text-body-xs text-fg-placeholder">
          <span>{usagePercentage}% of {formatCurrency(creditsAllocated)}</span>
          {lastActivity && (
            <span>Active {formatRelativeTime(lastActivity)}</span>
          )}
        </div>
      </div>

      {/* Footer Stats */}
      <div className="px-5 py-3 border-t border-border-light flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-body-sm">
            <VerifiedIcon className="w-4 h-4 text-success" />
            <span className="text-fg">{verificationsCompleted}</span>
            <span className="text-fg-muted">verified</span>
          </div>
          {verificationsPending > 0 && (
            <div className="flex items-center gap-1.5 text-body-sm">
              <PendingIcon className="w-4 h-4 text-warning" />
              <span className="text-fg">{verificationsPending}</span>
              <span className="text-fg-muted">pending</span>
            </div>
          )}
        </div>

        <ChevronRightIcon className="w-5 h-5 text-fg-muted" />
      </div>
    </>
  )

  const cardClassName = `
    block bg-surface rounded-xl border border-border-light shadow-card
    hover:shadow-card-hover hover:-translate-y-1
    transition-all duration-200
    overflow-hidden
    ${className}
  `

  if (href) {
    return (
      <Link href={href} className={cardClassName} style={style}>
        {cardContent}
      </Link>
    )
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClassName} style={style}>
        {cardContent}
      </button>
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

function InstitutionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function PendingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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

export default StudentCard
