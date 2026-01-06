'use client'

/**
 * VerificationQueueItem Component
 *
 * Displays a document in the verification queue with:
 * - Document info and student details
 * - Priority indicator
 * - Quick verify/reject actions
 * - Selection checkbox for batch operations
 */

import { Badge, Button } from '@/interface/components/ui'
import type { CSSProperties } from 'react'

// ============================================================================
// Types
// ============================================================================

export type VerificationStatus = 'pending' | 'in_review' | 'verified' | 'rejected'
export type DocumentPriority = 'normal' | 'high' | 'urgent'

export interface QueueDocument {
  id: string
  studentId: string
  studentName: string
  studentEmail: string
  applicationId: string
  program: string
  documentType: string
  documentName: string
  uploadedAt: Date
  status: VerificationStatus
  priority: DocumentPriority
  fileUrl: string
  notes?: string
}

export interface VerificationQueueItemProps {
  document: QueueDocument
  isSelected?: boolean
  onSelect?: () => void
  onVerify?: () => void
  onReject?: () => void
  onView?: () => void
  className?: string
  style?: CSSProperties
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${Math.floor(diffHours / 24)}d ago`
}

function getStatusConfig(status: VerificationStatus) {
  const config = {
    pending: { variant: 'warning' as const, label: 'Pending' },
    in_review: { variant: 'info' as const, label: 'In Review' },
    verified: { variant: 'success' as const, label: 'Verified' },
    rejected: { variant: 'danger' as const, label: 'Rejected' },
  }
  return config[status]
}

function getPriorityConfig(priority: DocumentPriority) {
  const config = {
    normal: { color: 'bg-fg-muted', label: 'Normal' },
    high: { color: 'bg-warning', label: 'High' },
    urgent: { color: 'bg-error', label: 'Urgent' },
  }
  return config[priority]
}

// ============================================================================
// VerificationQueueItem Component
// ============================================================================

export function VerificationQueueItem({
  document,
  isSelected = false,
  onSelect,
  onVerify,
  onReject,
  onView,
  className = '',
  style,
}: VerificationQueueItemProps) {
  const statusConfig = getStatusConfig(document.status)
  const priorityConfig = getPriorityConfig(document.priority)
  const isPending = document.status === 'pending' || document.status === 'in_review'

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
        ${document.priority === 'urgent' ? 'border-l-4 border-l-error' : ''}
        ${document.priority === 'high' ? 'border-l-4 border-l-warning' : ''}
        ${className}
      `}
      style={style}
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-4">
          {/* Selection Checkbox */}
          {onSelect && (
            <button
              type="button"
              onClick={onSelect}
              className="flex-shrink-0 mt-1"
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

          {/* Document Icon */}
          <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-surface-tertiary flex items-center justify-center">
            <DocumentIcon className="w-6 h-6 text-fg-muted" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                {/* Document Type & Priority */}
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-label-md text-fg font-medium truncate">
                    {document.documentType}
                  </h3>
                  {document.priority !== 'normal' && (
                    <Badge
                      variant={document.priority === 'urgent' ? 'danger' : 'warning'}
                      size="sm"
                      dot
                      pulse={document.priority === 'urgent'}
                    >
                      {priorityConfig.label}
                    </Badge>
                  )}
                </div>

                {/* Student Info */}
                <p className="text-body-sm text-fg-muted truncate">
                  {document.studentName} - {document.program}
                </p>

                {/* File Name */}
                <p className="text-body-xs text-fg-placeholder truncate mt-1">
                  {document.documentName}
                </p>
              </div>

              {/* Status Badge */}
              <Badge variant={statusConfig.variant} size="sm">
                {statusConfig.label}
              </Badge>
            </div>

            {/* Meta Info */}
            <div className="flex items-center gap-4 mt-3 text-body-xs text-fg-muted">
              <span className="flex items-center gap-1">
                <ClockIcon className="w-3.5 h-3.5" />
                {formatRelativeTime(document.uploadedAt)}
              </span>
              <span className="flex items-center gap-1">
                <ApplicationIcon className="w-3.5 h-3.5" />
                {document.applicationId}
              </span>
            </div>
          </div>

          {/* Actions */}
          {isPending && (
            <div className="flex-shrink-0 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              {onView && (
                <Button variant="secondary" size="sm" onClick={onView}>
                  <ViewIcon className="w-4 h-4" />
                </Button>
              )}
              {onReject && (
                <Button variant="secondary" size="sm" onClick={onReject}>
                  <XIcon className="w-4 h-4 text-error" />
                </Button>
              )}
              {onVerify && (
                <Button variant="primary" size="sm" onClick={onVerify}>
                  <VerifyIcon className="w-4 h-4 mr-1" />
                  Verify
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Notes if any */}
        {document.notes && (
          <div className="mt-3 p-2 bg-surface-tertiary rounded-lg">
            <p className="text-body-xs text-fg-muted">
              <span className="font-medium">Note:</span> {document.notes}
            </p>
          </div>
        )}
      </div>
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

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ApplicationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
    </svg>
  )
}

function ViewIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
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

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

export default VerificationQueueItem
