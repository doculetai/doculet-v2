'use client'

/**
 * Share Links Page
 *
 * Manage secure share links for verified documents:
 * - Create new share links
 * - View active/expired links
 * - Copy links, revoke access
 * - Track views and downloads
 */

import { useState, useMemo } from 'react'
import { Button, Badge } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'

// ============================================================================
// Types
// ============================================================================

type ShareLinkStatus = 'active' | 'expired' | 'revoked'

interface ShareLink {
  id: string
  documentId: string
  documentTitle: string
  documentType: string
  url: string
  recipientEmail?: string
  recipientName?: string
  status: ShareLinkStatus
  createdAt: Date
  expiresAt: Date
  viewCount: number
  downloadCount: number
  lastAccessedAt?: Date
}

// ============================================================================
// Mock Data
// ============================================================================

const mockShareLinks: ShareLink[] = [
  {
    id: '1',
    documentId: '1',
    documentTitle: 'GTBank Statement - December 2024',
    documentType: 'Bank Statement',
    url: 'https://doculet.ng/share/abc123xyz',
    recipientName: 'University of Lagos',
    recipientEmail: 'admissions@unilag.edu.ng',
    status: 'active',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 27),
    viewCount: 5,
    downloadCount: 2,
    lastAccessedAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
  },
  {
    id: '2',
    documentId: '2',
    documentTitle: 'National ID Card',
    documentType: 'ID Document',
    url: 'https://doculet.ng/share/def456uvw',
    recipientName: 'Dangote Foundation',
    status: 'active',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 23),
    viewCount: 12,
    downloadCount: 1,
    lastAccessedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
  },
  {
    id: '3',
    documentId: '7',
    documentTitle: 'JAMB Result 2023',
    documentType: 'Academic Document',
    url: 'https://doculet.ng/share/ghi789rst',
    recipientEmail: 'hr@company.ng',
    status: 'expired',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 45),
    expiresAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15),
    viewCount: 3,
    downloadCount: 1,
  },
  {
    id: '4',
    documentId: '5',
    documentTitle: 'First Bank Statement - November 2024',
    documentType: 'Bank Statement',
    url: 'https://doculet.ng/share/jkl012mno',
    recipientName: 'Visa Application',
    status: 'revoked',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20),
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 10),
    viewCount: 8,
    downloadCount: 3,
  },
]

// ============================================================================
// Status Configuration
// ============================================================================

const statusConfig: Record<ShareLinkStatus, { label: string; variant: 'success' | 'secondary' | 'danger' }> = {
  active: { label: 'Active', variant: 'success' },
  expired: { label: 'Expired', variant: 'secondary' },
  revoked: { label: 'Revoked', variant: 'danger' },
}

type FilterStatus = 'all' | ShareLinkStatus

// ============================================================================
// Share Links Page Component
// ============================================================================

export default function ShareLinksPage() {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Filter links
  const filteredLinks = useMemo(() => {
    if (statusFilter === 'all') return mockShareLinks
    return mockShareLinks.filter((link) => link.status === statusFilter)
  }, [statusFilter])

  // Stats
  const stats = useMemo(() => ({
    total: mockShareLinks.length,
    active: mockShareLinks.filter((l) => l.status === 'active').length,
    totalViews: mockShareLinks.reduce((sum, l) => sum + l.viewCount, 0),
    totalDownloads: mockShareLinks.reduce((sum, l) => sum + l.downloadCount, 0),
  }), [])

  const handleCopyLink = async (link: ShareLink) => {
    await navigator.clipboard.writeText(link.url)
    setCopiedId(link.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-fg">Share Links</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Securely share your verified documents
          </p>
        </div>
        <Button variant="primary" size="lg" onClick={() => setShowCreateModal(true)}>
          <PlusIcon className="w-4 h-4 mr-2" />
          Create Share Link
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          label="Total Links"
          value={stats.total}
          icon={<LinkIcon className="w-5 h-5" />}
        />
        <StatCard
          label="Active"
          value={stats.active}
          icon={<CheckCircleIcon className="w-5 h-5" />}
        />
        <StatCard
          label="Total Views"
          value={stats.totalViews}
          icon={<EyeIcon className="w-5 h-5" />}
        />
        <StatCard
          label="Downloads"
          value={stats.totalDownloads}
          icon={<DownloadIcon className="w-5 h-5" />}
        />
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <div className="flex rounded-lg border border-border-light overflow-hidden">
          {(['all', 'active', 'expired', 'revoked'] as FilterStatus[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`
                px-4 py-2 text-label-sm font-medium capitalize
                transition-colors
                ${statusFilter === status
                  ? 'bg-brand text-white'
                  : 'bg-surface text-fg-muted hover:bg-surface-hover'
                }
              `}
            >
              {status === 'all' ? 'All' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Share Links List */}
      {filteredLinks.length > 0 ? (
        <div className="space-y-4">
          {filteredLinks.map((link, index) => {
            const statusInfo = statusConfig[link.status]
            const now = new Date()
            const daysUntilExpiry = Math.ceil((link.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
            const isExpiringSoon = link.status === 'active' && daysUntilExpiry <= 7

            return (
              <article
                key={link.id}
                className="bg-surface rounded-xl border border-border-light shadow-card p-5 animate-fade-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Document Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-label-md text-fg font-medium truncate">
                        {link.documentTitle}
                      </h3>
                      <Badge variant={statusInfo.variant} size="sm">
                        {statusInfo.label}
                      </Badge>
                      {isExpiringSoon && (
                        <Badge variant="warning" size="sm">
                          Expires in {daysUntilExpiry}d
                        </Badge>
                      )}
                    </div>
                    <p className="text-body-sm text-fg-muted mb-3">
                      {link.documentType}
                      {link.recipientName && ` · Shared with ${link.recipientName}`}
                      {link.recipientEmail && !link.recipientName && ` · ${link.recipientEmail}`}
                    </p>

                    {/* Stats Row */}
                    <div className="flex flex-wrap items-center gap-4 text-body-sm text-fg-muted">
                      <span className="flex items-center gap-1">
                        <EyeIcon className="w-4 h-4" />
                        {link.viewCount} views
                      </span>
                      <span className="flex items-center gap-1">
                        <DownloadIcon className="w-4 h-4" />
                        {link.downloadCount} downloads
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="w-4 h-4" />
                        Created {formatRelativeTime(link.createdAt)}
                      </span>
                      {link.lastAccessedAt && (
                        <span className="flex items-center gap-1">
                          <ClockIcon className="w-4 h-4" />
                          Last accessed {formatRelativeTime(link.lastAccessedAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {link.status === 'active' && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleCopyLink(link)}
                          className="min-w-[100px]"
                        >
                          {copiedId === link.id ? (
                            <>
                              <CheckIcon className="w-4 h-4 mr-2" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <CopyIcon className="w-4 h-4 mr-2" />
                              Copy Link
                            </>
                          )}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="text-error hover:bg-error-bg"
                          onClick={() => console.warn('Revoke', link.id)}
                        >
                          <XIcon className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                    {link.status === 'expired' && (
                      <Button variant="secondary" size="sm">
                        <RefreshIcon className="w-4 h-4 mr-2" />
                        Renew
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          variant="share"
          actionLabel="Create your first share link"
          onAction={() => setShowCreateModal(true)}
        />
      )}

      {/* Create Modal Placeholder */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-surface rounded-xl shadow-xl p-6 max-w-md w-full mx-4 animate-fade-up">
            <h2 className="text-heading-md text-fg mb-4">Create Share Link</h2>
            <p className="text-body-md text-fg-muted mb-6">
              Select a verified document to create a secure share link.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setShowCreateModal(false)}>
                Continue
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Stat Card Component
// ============================================================================

interface StatCardProps {
  label: string
  value: number
  icon: React.ReactNode
}

function StatCard({ label, value, icon }: StatCardProps) {
  return (
    <div className="p-4 bg-surface rounded-xl border border-border-light shadow-card">
      <div className="flex items-center gap-3">
        <span className="p-2 rounded-lg bg-brand-primary-subtle text-brand">
          {icon}
        </span>
        <div>
          <p className="text-display-sm text-fg font-semibold">{value}</p>
          <p className="text-label-xs text-fg-muted">{label}</p>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function LinkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function EyeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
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

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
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

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}
