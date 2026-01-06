'use client'

/**
 * DocumentCard Component
 *
 * Visual card for displaying documents with thumbnails, status badges, and quick actions.
 * Special variants for Bank Statements and ID Documents.
 */

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Badge } from '@/interface/components/ui'

// ============================================================================
// Types
// ============================================================================

export type DocumentType =
  | 'bank_statement'
  | 'identity_document'
  | 'academic_transcript'
  | 'utility_bill'
  | 'employment_letter'
  | 'other'
  | 'id_document'
  | 'transcript'
  | 'academic'

export type DocumentStatus =
  | 'uploaded'
  | 'processing'
  | 'verified'
  | 'rejected'
  | 'expired'
  | 'pending'
  | 'in_review'

export interface DocumentCardProps {
  id: string
  name?: string
  title?: string
  type: DocumentType
  status: DocumentStatus
  uploadedAt: Date
  thumbnailUrl?: string
  verifiedAt?: Date
  expiresAt?: Date
  issuer?: string
  onView?: () => void
  onShare?: () => void
  onDelete?: () => void
  onDownload?: () => void
  className?: string
  href?: string
  style?: React.CSSProperties
}

// ============================================================================
// Type Configurations
// ============================================================================

const typeConfig: Record<DocumentType, { label: string; icon: ReactNode; accent: string }> = {
  bank_statement: {
    label: 'Bank Statement',
    icon: <BankIcon />,
    accent: 'from-emerald-500/20 to-teal-500/20',
  },
  identity_document: {
    label: 'ID Document',
    icon: <IdCardIcon />,
    accent: 'from-blue-500/20 to-indigo-500/20',
  },
  id_document: {
    label: 'ID Document',
    icon: <IdCardIcon />,
    accent: 'from-blue-500/20 to-indigo-500/20',
  },
  academic_transcript: {
    label: 'Transcript',
    icon: <AcademicIcon />,
    accent: 'from-purple-500/20 to-pink-500/20',
  },
  transcript: {
    label: 'Transcript',
    icon: <AcademicIcon />,
    accent: 'from-purple-500/20 to-pink-500/20',
  },
  academic: {
    label: 'Academic',
    icon: <AcademicIcon />,
    accent: 'from-purple-500/20 to-pink-500/20',
  },
  utility_bill: {
    label: 'Utility Bill',
    icon: <UtilityIcon />,
    accent: 'from-orange-500/20 to-amber-500/20',
  },
  employment_letter: {
    label: 'Employment',
    icon: <BriefcaseIcon />,
    accent: 'from-slate-500/20 to-zinc-500/20',
  },
  other: {
    label: 'Document',
    icon: <DocumentIcon />,
    accent: 'from-zinc-500/20 to-slate-500/20',
  },
}

const statusConfig: Record<DocumentStatus, { label: string; intent: 'warning' | 'info' | 'success' | 'danger' | 'secondary' }> = {
  uploaded: { label: 'Uploaded', intent: 'secondary' },
  processing: { label: 'Processing', intent: 'info' },
  verified: { label: 'Verified', intent: 'success' },
  rejected: { label: 'Rejected', intent: 'danger' },
  expired: { label: 'Expired', intent: 'warning' },
  pending: { label: 'Pending', intent: 'secondary' },
  in_review: { label: 'In Review', intent: 'info' },
}

// ============================================================================
// DocumentCard Component
// ============================================================================

export function DocumentCard({
  id,
  name,
  title,
  type,
  status,
  uploadedAt,
  thumbnailUrl,
  verifiedAt,
  expiresAt,
  issuer,
  onView: _onView,
  onShare,
  onDelete,
  onDownload: _onDownload,
  className = '',
  href,
  style,
}: DocumentCardProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [showActions, setShowActions] = useState(false)

  const displayName = title || name || 'Untitled Document'
  const typeInfo = typeConfig[type]
  const statusInfo = statusConfig[status]
  const isSpecialType = type === 'bank_statement' || type === 'identity_document' || type === 'id_document'

  const content = (
    <article
      className={`
        group relative
        bg-surface rounded-xl
        border border-border-light
        shadow-card
        overflow-hidden
        transition-all duration-300 ease-smooth
        hover:shadow-card-hover hover:-translate-y-1
        ${className}
      `}
      style={style}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false)
        setShowActions(false)
      }}
    >
      {/* Special type accent gradient */}
      {isSpecialType && (
        <div
          className={`
            absolute inset-0 opacity-0 group-hover:opacity-100
            bg-gradient-to-br ${typeInfo.accent}
            transition-opacity duration-300
            pointer-events-none
          `}
        />
      )}

      {/* Thumbnail / Preview area */}
      <div className="relative aspect-[4/3] bg-surface-tertiary overflow-hidden">
        {thumbnailUrl ? (
          <Image
            src={thumbnailUrl}
            alt={`Preview of ${displayName}`}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className={`
                w-16 h-16 rounded-2xl
                bg-gradient-to-br ${typeInfo.accent}
                flex items-center justify-center
                text-fg-muted
                transition-transform duration-300 group-hover:scale-110
              `}
            >
              <span className="w-8 h-8">{typeInfo.icon}</span>
            </div>
          </div>
        )}

        {/* Status badge overlay */}
        <div className="absolute top-3 left-3">
          <Badge variant={statusInfo.intent} size="sm">
            {status === 'verified' && <VerifiedCheckIcon className="w-3 h-3 mr-1" />}
            {statusInfo.label}
          </Badge>
        </div>

        {/* Verified stamp for verified documents */}
        {status === 'verified' && (
          <div
            className={`
              absolute bottom-3 right-3
              w-12 h-12 rounded-full
              bg-success/10 border-2 border-success/30
              flex items-center justify-center
              transform rotate-[-15deg]
              opacity-80
            `}
          >
            <VerifiedStampIcon className="w-6 h-6 text-success" />
          </div>
        )}

        {/* Quick actions overlay */}
        <div
          className={`
            absolute inset-0
            bg-gradient-to-t from-black/60 via-black/20 to-transparent
            flex items-end justify-center gap-2 p-3
            transition-opacity duration-200
            ${isHovered ? 'opacity-100' : 'opacity-0'}
          `}
        >
          <Link
            href={`/student/documents/${id}`}
            className="px-3 py-1.5 bg-white/90 hover:bg-white text-fg text-label-sm rounded-lg transition-colors"
          >
            View
          </Link>
          {status === 'verified' && onShare && (
            <button
              onClick={onShare}
              className="px-3 py-1.5 bg-white/90 hover:bg-white text-fg text-label-sm rounded-lg transition-colors"
            >
              Share
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="relative p-4">
        {/* Document type label */}
        <div className="flex items-center gap-2 mb-2">
          <span className="w-4 h-4 text-fg-muted">{typeInfo.icon}</span>
          <span className="text-label-xs text-fg-muted uppercase tracking-wider">
            {typeInfo.label}
          </span>
        </div>

        {/* Document name */}
        <h3 className="text-label-md text-fg font-medium line-clamp-1 mb-1">
          {displayName}
        </h3>

        {/* Issuer if available */}
        {issuer && (
          <p className="text-body-sm text-fg-muted line-clamp-1 mb-2">
            {issuer}
          </p>
        )}

        {/* Metadata row */}
        <div className="flex items-center justify-between text-body-xs text-fg-placeholder">
          <span>Uploaded {formatRelativeDate(uploadedAt)}</span>
          {verifiedAt && status === 'verified' && (
            <span className="text-success">
              Verified {formatRelativeDate(verifiedAt)}
            </span>
          )}
        </div>

        {/* Expiry warning */}
        {expiresAt && isExpiringSoon(expiresAt) && (
          <div className="mt-3 px-2 py-1.5 bg-warning-bg rounded-lg flex items-center gap-2">
            <WarningIcon className="w-4 h-4 text-warning" />
            <span className="text-label-xs text-warning">
              Expires {formatRelativeDate(expiresAt)}
            </span>
          </div>
        )}

        {/* More actions menu */}
        <div className="absolute top-3 right-3">
          <button
            onClick={() => setShowActions(!showActions)}
            className={`
              p-1.5 rounded-lg
              transition-all duration-150
              ${showActions ? 'bg-surface-tertiary text-fg' : 'text-fg-muted hover:bg-surface-hover hover:text-fg'}
              ${isHovered ? 'opacity-100' : 'opacity-0'}
            `}
          >
            <MoreIcon className="w-4 h-4" />
          </button>

          {/* Dropdown menu */}
          {showActions && (
            <div
              className="
                absolute right-0 mt-1 w-36
                bg-surface-elevated rounded-lg
                border border-border-light shadow-dropdown
                py-1 z-10
                animate-fade-up
              "
            >
              <Link
                href={`/student/documents/${id}`}
                className="flex items-center gap-2 px-3 py-2 text-body-sm text-fg hover:bg-surface-hover transition-colors"
              >
                <ViewIcon className="w-4 h-4" />
                View Details
              </Link>
              {status === 'verified' && (
                <button
                  onClick={onShare}
                  className="flex items-center gap-2 w-full px-3 py-2 text-body-sm text-fg hover:bg-surface-hover transition-colors text-left"
                >
                  <ShareIcon className="w-4 h-4" />
                  Share
                </button>
              )}
              {status !== 'processing' && (
                <button
                  onClick={onDelete}
                  className="flex items-center gap-2 w-full px-3 py-2 text-body-sm text-error hover:bg-error-bg transition-colors text-left"
                >
                  <TrashIcon className="w-4 h-4" />
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }

  return content
}

// ============================================================================
// Helpers
// ============================================================================

function formatRelativeDate(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    // Future date
    const futureDays = Math.abs(diffDays)
    if (futureDays === 0) return 'today'
    if (futureDays === 1) return 'tomorrow'
    if (futureDays < 7) return `in ${futureDays} days`
    if (futureDays < 30) return `in ${Math.ceil(futureDays / 7)} weeks`
    return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
  }

  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

function isExpiringSoon(date: Date): boolean {
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  return diffDays <= 30 && diffDays > 0
}

// ============================================================================
// Icons
// ============================================================================

function BankIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
    </svg>
  )
}

function IdCardIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
    </svg>
  )
}

function AcademicIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}

function UtilityIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
    </svg>
  )
}

function BriefcaseIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
    </svg>
  )
}

function DocumentIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function VerifiedCheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
    </svg>
  )
}

function VerifiedStampIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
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

function MoreIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z" />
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

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

export default DocumentCard
