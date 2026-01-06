'use client'

/**
 * StudentCard Component
 *
 * Displays a student summary card with:
 * - Student info and avatar
 * - Current enrollment/program
 * - Document verification status
 * - Quick actions
 */

import Link from 'next/link'
import Image from 'next/image'
import { Badge, Button } from '@/interface/components/ui'
import type { CSSProperties } from 'react'

// ============================================================================
// Types
// ============================================================================

export type StudentStatus = 'active' | 'graduated' | 'suspended' | 'deferred' | 'withdrawn'

export interface VerifiedDocument {
  id: string
  type: string
  verifiedAt: Date
}

export interface Student {
  id: string
  name: string
  email: string
  avatarUrl?: string
  matricNumber?: string
  program: string
  programCode: string
  faculty: string
  level?: number
  status: StudentStatus
  enrolledAt: Date
  verifiedDocuments: VerifiedDocument[]
  cgpa?: number
  lastActivity?: Date
}

export interface StudentCardProps {
  student: Student
  onViewDocuments?: () => void
  onMessage?: () => void
  isSelected?: boolean
  onSelect?: () => void
  showDocumentCount?: boolean
  className?: string
  style?: CSSProperties
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

function getStatusConfig(status: StudentStatus) {
  const config = {
    active: { variant: 'success' as const, label: 'Active' },
    graduated: { variant: 'info' as const, label: 'Graduated' },
    suspended: { variant: 'danger' as const, label: 'Suspended' },
    deferred: { variant: 'warning' as const, label: 'Deferred' },
    withdrawn: { variant: 'secondary' as const, label: 'Withdrawn' },
  }
  return config[status]
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function getCgpaColor(cgpa: number): string {
  if (cgpa >= 4.5) return 'text-success'
  if (cgpa >= 3.5) return 'text-brand'
  if (cgpa >= 2.5) return 'text-fg'
  return 'text-warning'
}

// ============================================================================
// StudentCard Component
// ============================================================================

export function StudentCard({
  student,
  onViewDocuments,
  onMessage,
  isSelected = false,
  onSelect,
  showDocumentCount = true,
  className = '',
  style,
}: StudentCardProps) {
  const statusConfig = getStatusConfig(student.status)
  const isActiveStudent = student.status === 'active'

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
        ${student.status === 'suspended' ? 'border-l-4 border-l-error' : ''}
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

      <Link href={`/university/students/${student.id}`} className="block p-5">
        {/* Header with Avatar */}
        <div className="flex items-start gap-4 mb-4">
          {/* Avatar */}
          <div className="flex-shrink-0">
            {student.avatarUrl ? (
              <Image
                src={student.avatarUrl}
                alt={student.name}
                width={48}
                height={48}
                className="w-12 h-12 rounded-full object-cover"
                unoptimized
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-brand-primary-subtle flex items-center justify-center text-brand text-label-md font-medium">
                {getInitials(student.name)}
              </div>
            )}
          </div>

          {/* Student Info */}
          <div className={`flex-1 min-w-0 ${onSelect ? 'pl-3' : ''}`}>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-label-md text-fg font-medium truncate group-hover:text-brand transition-colors">
                {student.name}
              </h3>
              <Badge variant={statusConfig.variant} size="sm">
                {statusConfig.label}
              </Badge>
            </div>
            <p className="text-body-sm text-fg-muted truncate">{student.email}</p>
            {student.matricNumber && (
              <p className="text-body-xs text-fg-placeholder font-mono mt-0.5">
                {student.matricNumber}
              </p>
            )}
          </div>
        </div>

        {/* Program Info */}
        <div className="mb-4 p-3 bg-surface-tertiary rounded-lg">
          <div className="flex items-center justify-between mb-1">
            <p className="text-label-sm text-fg truncate">{student.program}</p>
            {student.level && (
              <span className="text-label-xs text-fg-muted">{student.level}L</span>
            )}
          </div>
          <div className="flex items-center justify-between text-body-xs text-fg-muted">
            <span>{student.faculty}</span>
            <span className="font-mono">{student.programCode}</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex items-center justify-between gap-4 mb-4">
          {/* CGPA */}
          {student.cgpa !== undefined && (
            <div className="flex items-center gap-2">
              <span className="text-body-xs text-fg-muted">CGPA</span>
              <span className={`text-label-sm font-medium ${getCgpaColor(student.cgpa)}`}>
                {student.cgpa.toFixed(2)}
              </span>
            </div>
          )}

          {/* Document Count */}
          {showDocumentCount && (
            <div className="flex items-center gap-2">
              <DocumentIcon className="w-4 h-4 text-fg-muted" />
              <span className="text-body-xs text-fg-muted">
                {student.verifiedDocuments.length} verified
              </span>
            </div>
          )}
        </div>

        {/* Enrolled Date & Last Activity */}
        <div className="flex items-center justify-between text-body-xs text-fg-muted">
          <div className="flex items-center gap-1">
            <CalendarIcon className="w-3.5 h-3.5" />
            Enrolled {formatDate(student.enrolledAt)}
          </div>
          {student.lastActivity && (
            <span>Active {formatRelativeTime(student.lastActivity)}</span>
          )}
        </div>
      </Link>

      {/* Actions */}
      {isActiveStudent && (onViewDocuments || onMessage) && (
        <div className="px-5 py-3 border-t border-border-light bg-surface-tertiary flex items-center justify-end gap-2">
          {onViewDocuments && (
            <Button variant="secondary" size="sm" onClick={onViewDocuments}>
              <DocumentIcon className="w-4 h-4 mr-1" />
              Documents
            </Button>
          )}
          {onMessage && (
            <Button variant="secondary" size="sm" onClick={onMessage}>
              <MessageIcon className="w-4 h-4 mr-1" />
              Message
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

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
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

function MessageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  )
}

export default StudentCard
