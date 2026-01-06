'use client'

/**
 * ApplicationCard Component
 *
 * Displays a student application with:
 * - Student info and program
 * - Application status
 * - Document verification progress
 * - Selection checkbox for bulk actions
 */

import Link from 'next/link'
import { Badge } from '@/interface/components/ui'
import type { CSSProperties } from 'react'

// ============================================================================
// Types
// ============================================================================

export type ApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected'

export interface ApplicationDocument {
  id: string
  type: string
  name: string
  status: 'pending' | 'verified' | 'rejected'
}

export interface Application {
  id: string
  studentName: string
  studentEmail: string
  program: string
  faculty: string
  status: ApplicationStatus
  documents: ApplicationDocument[]
  submittedAt: Date
  jambScore?: number
  oLevelGrades?: string
}

export interface ApplicationCardProps {
  application: Application
  isSelected?: boolean
  onSelect?: () => void
  className?: string
  style?: CSSProperties
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

function getStatusConfig(status: ApplicationStatus) {
  const config = {
    pending: { variant: 'secondary' as const, label: 'Pending' },
    under_review: { variant: 'info' as const, label: 'Under Review' },
    approved: { variant: 'success' as const, label: 'Approved' },
    rejected: { variant: 'danger' as const, label: 'Rejected' },
  }
  return config[status]
}

function getDocStatusConfig(status: 'pending' | 'verified' | 'rejected') {
  const config = {
    pending: { color: 'bg-warning', label: 'Pending' },
    verified: { color: 'bg-success', label: 'Verified' },
    rejected: { color: 'bg-error', label: 'Rejected' },
  }
  return config[status]
}

// ============================================================================
// ApplicationCard Component
// ============================================================================

export function ApplicationCard({
  application,
  isSelected = false,
  onSelect,
  className = '',
  style,
}: ApplicationCardProps) {
  const statusConfig = getStatusConfig(application.status)
  const verifiedCount = application.documents.filter((d) => d.status === 'verified').length
  const pendingCount = application.documents.filter((d) => d.status === 'pending').length
  const rejectedCount = application.documents.filter((d) => d.status === 'rejected').length
  const verificationProgress = (verifiedCount / application.documents.length) * 100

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

      <Link href={`/university/applications/${application.id}`} className="block p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className={`flex-1 min-w-0 ${onSelect ? 'pl-7' : ''}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-label-xs text-fg-muted font-mono">{application.id}</span>
            </div>
            <h3 className="text-label-md text-fg font-medium truncate group-hover:text-brand transition-colors">
              {application.studentName}
            </h3>
            <p className="text-body-sm text-fg-muted truncate">{application.studentEmail}</p>
          </div>
          <Badge variant={statusConfig.variant} size="sm">
            {statusConfig.label}
          </Badge>
        </div>

        {/* Program Info */}
        <div className="mb-4 p-3 bg-surface-tertiary rounded-lg">
          <p className="text-label-sm text-fg">{application.program}</p>
          <p className="text-body-xs text-fg-muted">{application.faculty}</p>
          {application.jambScore && (
            <div className="flex items-center gap-4 mt-2 text-body-xs">
              <span className="text-fg-muted">
                JAMB: <span className="text-fg font-medium">{application.jambScore}</span>
              </span>
              {application.oLevelGrades && (
                <span className="text-fg-muted truncate">
                  O-Level: <span className="text-fg font-medium">{application.oLevelGrades}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Document Status */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-body-xs">
            <span className="text-fg-muted">Documents</span>
            <div className="flex items-center gap-3">
              {verifiedCount > 0 && (
                <span className="flex items-center gap-1 text-success">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  {verifiedCount} verified
                </span>
              )}
              {pendingCount > 0 && (
                <span className="flex items-center gap-1 text-warning">
                  <span className="w-2 h-2 rounded-full bg-warning" />
                  {pendingCount} pending
                </span>
              )}
              {rejectedCount > 0 && (
                <span className="flex items-center gap-1 text-error">
                  <span className="w-2 h-2 rounded-full bg-error" />
                  {rejectedCount} rejected
                </span>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
            <div
              className="h-full bg-brand rounded-full transition-all duration-300"
              style={{ width: `${verificationProgress}%` }}
            />
          </div>

          {/* Document Pills */}
          <div className="flex flex-wrap gap-1">
            {application.documents.slice(0, 5).map((doc) => {
              const docConfig = getDocStatusConfig(doc.status)
              return (
                <span
                  key={doc.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-surface-tertiary rounded text-body-xs text-fg-muted"
                  title={`${doc.type}: ${docConfig.label}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${docConfig.color}`} />
                  {doc.type}
                </span>
              )
            })}
            {application.documents.length > 5 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-surface-tertiary rounded text-body-xs text-fg-muted">
                +{application.documents.length - 5} more
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-border-light">
          <span className="text-body-xs text-fg-placeholder">
            Submitted {formatRelativeTime(application.submittedAt)}
          </span>
          <span className="text-label-xs text-brand opacity-0 group-hover:opacity-100 transition-opacity">
            View Details →
          </span>
        </div>
      </Link>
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

export default ApplicationCard
