'use client'

/**
 * University Verification Queue Page
 *
 * Document verification management with:
 * - Documents awaiting verification
 * - Quick verify/reject actions
 * - Batch verification
 */

import { useState, useMemo } from 'react'
import _Link from 'next/link'
import { Button, Badge, Input, Card, Modal, ErrorState } from '@/interface/components/ui'
import { VerificationQueueItem } from '@/interface/components/university'
import { useVerificationQueue } from '@/lib/react-query/hooks'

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

// ============================================================================
// Constants
// ============================================================================

const statusFilters: { value: VerificationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_review', label: 'In Review' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
]

const priorityFilters: { value: DocumentPriority | 'all'; label: string }[] = [
  { value: 'all', label: 'All Priorities' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
]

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

// ============================================================================
// Verify Page Component
// ============================================================================

export default function VerifyPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | 'all'>('pending')
  const [priorityFilter, setPriorityFilter] = useState<DocumentPriority | 'all'>('all')
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([])
  const [viewingDocument, setViewingDocument] = useState<QueueDocument | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false)
  const [documentToReject, setDocumentToReject] = useState<string | null>(null)

  // Fetch verification queue from API
  const {
    data: queueData,
    isLoading,
    error,
  } = useVerificationQueue()

  // Map API verifications to page format
  const queueDocuments: QueueDocument[] = useMemo(() => {
    if (!queueData?.items) return []
    return queueData.items.map((verification: any): QueueDocument => ({
      id: verification.id,
      studentId: verification.studentId || '',
      studentName: verification.student?.name || 'Unknown Student',
      studentEmail: verification.student?.email || '',
      applicationId: verification.applicationId || '',
      program: verification.program?.name || 'Unknown Program',
      documentType: verification.documentType || 'Unknown',
      documentName: verification.documentName || 'Unknown Document',
      uploadedAt: new Date(verification.createdAt),
      status: verification.status === 'pending' ? 'pending'
        : verification.status === 'in_progress' ? 'in_review'
        : verification.status === 'passed' ? 'verified'
        : verification.status === 'failed' ? 'rejected'
        : 'pending',
      priority: 'normal', // Not in API DTO - default to normal
      fileUrl: verification.documentUrl || '#',
    }))
  }, [queueData])

  // Filter documents by search query and priority
  const filteredDocuments = useMemo(() => {
    return queueDocuments.filter((doc) => {
      const matchesSearch =
        searchQuery === '' ||
        doc.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.documentType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.program.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || doc.status === statusFilter
      const matchesPriority = priorityFilter === 'all' || doc.priority === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [queueDocuments, searchQuery, statusFilter, priorityFilter])

  // Sort by priority and upload time
  const sortedDocuments = useMemo(() => {
    return [...filteredDocuments].sort((a, b) => {
      const priorityOrder = { urgent: 0, high: 1, normal: 2 }
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority]
      }
      return a.uploadedAt.getTime() - b.uploadedAt.getTime()
    })
  }, [filteredDocuments])

  // Toggle selection
  const toggleSelection = (id: string) => {
    setSelectedDocuments((prev) =>
      prev.includes(id) ? prev.filter((docId) => docId !== id) : [...prev, id]
    )
  }

  // Select all
  const toggleSelectAll = () => {
    if (selectedDocuments.length === sortedDocuments.length) {
      setSelectedDocuments([])
    } else {
      setSelectedDocuments(sortedDocuments.map((doc) => doc.id))
    }
  }

  // Batch verify
  const handleBatchVerify = () => {
    console.warn('Batch verify:', selectedDocuments)
    setSelectedDocuments([])
  }

  // Quick verify
  const handleQuickVerify = (id: string) => {
    console.warn('Quick verify:', id)
  }

  // Quick reject
  const handleQuickReject = (id: string) => {
    setDocumentToReject(id)
    setIsRejectModalOpen(true)
  }

  // Confirm reject
  const handleConfirmReject = () => {
    console.warn('Reject:', documentToReject, 'Reason:', rejectReason)
    setIsRejectModalOpen(false)
    setDocumentToReject(null)
    setRejectReason('')
  }

  // Stats
  const pendingCount = queueDocuments.filter((d) => d.status === 'pending').length
  const urgentCount = queueDocuments.filter(
    (d) => d.priority === 'urgent' && d.status === 'pending'
  ).length

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-surface-raised rounded w-48 mb-4" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-surface-raised rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-12 text-center">
        <ErrorState
          title="Failed to load verification queue"
          message={error instanceof Error ? error.message : 'An error occurred'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">Verification Queue</h1>
            <p className="text-body-md text-fg-muted mt-1">
              Review and verify student documents
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="warning" size="md" dot pulse={urgentCount > 0}>
              {urgentCount} urgent
            </Badge>
            <Badge variant="secondary" size="md">
              {pendingCount} pending
            </Badge>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-fade-up" style={{ animationDelay: '50ms' }}>
        <Card padding="md" className="text-center">
          <p className="text-display-sm text-fg font-semibold">{pendingCount}</p>
          <p className="text-label-sm text-fg-muted">Pending</p>
        </Card>
        <Card padding="md" className="text-center">
          <p className="text-display-sm text-fg font-semibold">
            {queueDocuments.filter((d) => d.status === 'in_review').length}
          </p>
          <p className="text-label-sm text-fg-muted">In Review</p>
        </Card>
        <Card padding="md" className="text-center">
          <p className="text-display-sm text-success font-semibold">
            {queueDocuments.filter((d) => d.status === 'verified').length}
          </p>
          <p className="text-label-sm text-fg-muted">Verified Today</p>
        </Card>
        <Card padding="md" className="text-center">
          <p className="text-display-sm text-error font-semibold">
            {queueDocuments.filter((d) => d.status === 'rejected').length}
          </p>
          <p className="text-label-sm text-fg-muted">Rejected Today</p>
        </Card>
      </section>

      {/* Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <Card padding="md">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <Input
                placeholder="Search by student name, document type, or program..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                startIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Status Filter */}
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  className={`
                    px-3 py-1.5 rounded-lg text-label-sm font-medium
                    transition-all duration-150
                    ${
                      statusFilter === filter.value
                        ? 'bg-brand text-white'
                        : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }
                  `}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as DocumentPriority | 'all')}
              className="
                px-3 py-2 rounded-lg
                bg-surface border border-border-light
                text-body-sm text-fg
                focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                transition-colors
              "
            >
              {priorityFilters.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
          </div>
        </Card>
      </section>

      {/* Bulk Actions Bar */}
      {selectedDocuments.length > 0 && (
        <section className="animate-fade-up">
          <div className="bg-brand-primary-subtle rounded-xl p-4 flex items-center justify-between">
            <span className="text-label-md text-brand">
              {selectedDocuments.length} document(s) selected
            </span>
            <div className="flex items-center gap-3">
              <Button variant="secondary" size="sm" onClick={() => setSelectedDocuments([])}>
                Clear Selection
              </Button>
              <Button variant="primary" size="sm" onClick={handleBatchVerify}>
                <VerifyIcon className="w-4 h-4 mr-1" />
                Verify All Selected
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Select All */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={toggleSelectAll}
          className="flex items-center gap-2 text-label-sm text-fg-muted hover:text-fg transition-colors"
        >
          <span
            className={`
              w-5 h-5 rounded border-2 flex items-center justify-center transition-colors
              ${
                selectedDocuments.length === sortedDocuments.length && sortedDocuments.length > 0
                  ? 'bg-brand border-brand'
                  : 'border-border hover:border-brand'
              }
            `}
          >
            {selectedDocuments.length === sortedDocuments.length && sortedDocuments.length > 0 && (
              <CheckIcon className="w-3 h-3 text-white" />
            )}
          </span>
          Select all
        </button>
        <span className="text-body-sm text-fg-muted">
          {sortedDocuments.length} documents
        </span>
      </div>

      {/* Document Queue */}
      <section className="space-y-3">
        {sortedDocuments.map((document, index) => (
          <VerificationQueueItem
            key={document.id}
            document={document}
            isSelected={selectedDocuments.includes(document.id)}
            onSelect={() => toggleSelection(document.id)}
            onVerify={() => handleQuickVerify(document.id)}
            onReject={() => handleQuickReject(document.id)}
            onView={() => setViewingDocument(document)}
            className="animate-fade-up"
            style={{ animationDelay: `${(index + 3) * 30}ms` }}
          />
        ))}
      </section>

      {/* Empty State */}
      {sortedDocuments.length === 0 && (
        <div className="text-center py-12 animate-fade-up">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-success-bg flex items-center justify-center">
            <VerifiedIcon className="w-8 h-8 text-success" />
          </div>
          <h3 className="text-heading-md text-fg mb-2">Queue is clear!</h3>
          <p className="text-body-md text-fg-muted">
            No documents matching your filters. Great job!
          </p>
        </div>
      )}

      {/* Document Preview Modal */}
      {viewingDocument && (
        <Modal
          isOpen={!!viewingDocument}
          onClose={() => setViewingDocument(null)}
          title="Document Preview"
          size="lg"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-fg-muted">Student</p>
                <p className="text-fg font-medium">{viewingDocument.studentName}</p>
              </div>
              <div>
                <p className="text-fg-muted">Program</p>
                <p className="text-fg font-medium">{viewingDocument.program}</p>
              </div>
              <div>
                <p className="text-fg-muted">Document Type</p>
                <p className="text-fg font-medium">{viewingDocument.documentType}</p>
              </div>
              <div>
                <p className="text-fg-muted">Uploaded</p>
                <p className="text-fg font-medium">
                  {formatRelativeTime(viewingDocument.uploadedAt)}
                </p>
              </div>
            </div>

            {/* Document Preview Placeholder */}
            <div className="aspect-[4/3] bg-surface-tertiary rounded-xl flex items-center justify-center">
              <div className="text-center">
                <DocumentIcon className="w-12 h-12 text-fg-muted mx-auto mb-2" />
                <p className="text-body-sm text-fg-muted">{viewingDocument.documentName}</p>
                <Button variant="secondary" size="sm" className="mt-3">
                  <DownloadIcon className="w-4 h-4 mr-1" />
                  Download Original
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-label-sm text-fg mb-2">Verification Notes</label>
              <textarea
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-light text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
                rows={3}
                placeholder="Add notes about this document..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border-light mt-4">
            <Button
              variant="secondary"
              onClick={() => {
                setViewingDocument(null)
                handleQuickReject(viewingDocument.id)
              }}
            >
              <XIcon className="w-4 h-4 mr-1" />
              Reject
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                handleQuickVerify(viewingDocument.id)
                setViewingDocument(null)
              }}
            >
              <VerifyIcon className="w-4 h-4 mr-1" />
              Verify Document
            </Button>
          </div>
        </Modal>
      )}

      {/* Reject Reason Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => {
          setIsRejectModalOpen(false)
          setDocumentToReject(null)
          setRejectReason('')
        }}
        title="Reject Document"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-body-md text-fg-muted">
            Please provide a reason for rejecting this document. The student will be notified.
          </p>
          <div>
            <label className="block text-label-sm text-fg mb-2">Rejection Reason</label>
            <textarea
              className="w-full px-3 py-2 rounded-lg bg-surface border border-border-light text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              rows={3}
              placeholder="e.g., Document is illegible, incorrect document type, expired document..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-border-light mt-4">
          <Button
            variant="secondary"
            onClick={() => {
              setIsRejectModalOpen(false)
              setDocumentToReject(null)
              setRejectReason('')
            }}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleConfirmReject}
            disabled={!rejectReason.trim()}
          >
            Confirm Rejection
          </Button>
        </div>
      </Modal>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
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

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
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

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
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
