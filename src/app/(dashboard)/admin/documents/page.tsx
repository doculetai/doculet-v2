'use client'

/**
 * Admin Documents Management Page
 *
 * Document management dashboard with:
 * - All documents across platform
 * - Filter by type, status, user
 * - Document actions (view, verify, flag, delete)
 */

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Badge, Input, DataTable, Modal, ModalFooter, useToast, type ColumnDef, type RowAction } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useAdminDocuments,
  useAdminDocumentStats,
  useVerifyDocument,
  useRejectDocument,
  useFlagDocument,
  type AdminDocumentListFilters,
} from '@/lib/react-query/hooks'
import { useDeleteDocument as useDeleteAdminDocument } from '@/lib/react-query/hooks/admin-documents'
import { formatRelativeTime } from '@/lib/utils'
import type { DocumentSummaryDTO } from '@/application/document/dto'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'

// ============================================================================
// Types
// ============================================================================

type DocumentType = 'transcript' | 'bank_statement' | 'employment_letter' | 'certificate' | 'payslip' | 'id_document' | 'other'
type DocumentStatus = 'pending' | 'processing' | 'verified' | 'rejected' | 'expired' | 'uploaded' | 'analyzed'

// ============================================================================
// Configuration
// ============================================================================

const typeConfig: Record<string, { label: string; variant: Intent }> = {
  bank_statement: { label: 'Bank Statement', variant: 'brand' },
  transcript: { label: 'Transcript', variant: 'info' },
  id_document: { label: 'ID Document', variant: 'primary' },
  employment_letter: { label: 'Employment Letter', variant: 'success' },
  certificate: { label: 'Certificate', variant: 'warning' },
  payslip: { label: 'Payslip', variant: 'secondary' },
  other: { label: 'Other', variant: 'secondary' },
}

const statusConfig: Record<string, { label: string; variant: Intent }> = {
  pending: { label: 'Pending', variant: 'secondary' },
  processing: { label: 'Processing', variant: 'warning' },
  uploaded: { label: 'Uploaded', variant: 'info' },
  analyzed: { label: 'Analyzed', variant: 'info' },
  verified: { label: 'Verified', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  expired: { label: 'Expired', variant: 'secondary' },
}

// ============================================================================
// Documents Page
// ============================================================================

export default function AdminDocumentsPage() {
  const router = useRouter()
  const { success, error: showError } = useToast()

  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<DocumentType | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'all'>('all')
  const [actionModal, setActionModal] = useState<{
    type: 'verify' | 'reject' | 'flag' | 'delete' | null
    document: DocumentSummaryDTO | null
  }>({ type: null, document: null })
  const [actionReason, setActionReason] = useState('')

  // Build filters for API
  const filters: AdminDocumentListFilters = useMemo(
    () => ({
      type: typeFilter !== 'all' ? (typeFilter as DocumentTypeValue) : undefined,
      status: statusFilter !== 'all' ? (statusFilter as DocumentStatusType) : undefined,
      search: searchQuery || undefined,
      page: 1,
      limit: 50,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    }),
    [searchQuery, typeFilter, statusFilter]
  )

  // Fetch documents and stats
  const { data: documentsData, isLoading, error, refetch } = useAdminDocuments(filters)
  const { data: statsData, isLoading: statsLoading } = useAdminDocumentStats()

  // Mutations
  const verifyDocument = useVerifyDocument()
  const rejectDocument = useRejectDocument()
  const flagDocument = useFlagDocument()
  const deleteDocument = useDeleteAdminDocument()

  const documents = documentsData?.items ?? []

  // Stats
  const documentStats: StatItem[] = useMemo(() => {
    if (!statsData) return []

    return [
      {
        label: 'Total Documents',
        value: statsData.totalDocuments.toLocaleString(),
        icon: <DocumentIcon className="w-5 h-5" />,
        change: { value: 0, type: 'increase', period: 'this month' },
      },
      {
        label: 'Verified',
        value: statsData.verifiedDocuments.toLocaleString(),
        icon: <VerifiedIcon className="w-5 h-5" />,
        change: { value: 0, type: 'increase', period: 'this month' },
      },
      {
        label: 'Pending Review',
        value: statsData.pendingVerification.toLocaleString(),
        icon: <PendingIcon className="w-5 h-5" />,
        change: { value: 0, type: 'decrease', period: 'vs yesterday' },
      },
      {
        label: 'Flagged',
        value: statsData.flaggedDocuments.toLocaleString(),
        icon: <FlaggedIcon className="w-5 h-5" />,
        change: { value: 0, type: 'increase', period: 'this week' },
      },
    ]
  }, [statsData])

  // Handle verify
  const handleVerify = async (document: DocumentSummaryDTO, reason?: string) => {
    try {
      await verifyDocument.mutateAsync({ documentId: document.id, reason })
      success('Document verified', `${document.name || document.fileName} has been verified successfully`)
      setActionModal({ type: null, document: null })
      setActionReason('')
    } catch (err) {
      showError('Failed to verify document', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle reject
  const handleReject = async (document: DocumentSummaryDTO, reason: string) => {
    try {
      await rejectDocument.mutateAsync({ documentId: document.id, reason })
      success('Document rejected', `${document.name || document.fileName} has been rejected`)
      setActionModal({ type: null, document: null })
      setActionReason('')
    } catch (err) {
      showError('Failed to reject document', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle flag
  const handleFlag = async (document: DocumentSummaryDTO, reason: string) => {
    try {
      await flagDocument.mutateAsync({ documentId: document.id, reason })
      success('Document flagged', `${document.name || document.fileName} has been flagged for review`)
      setActionModal({ type: null, document: null })
      setActionReason('')
    } catch (err) {
      showError('Failed to flag document', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle delete
  const handleDelete = async (document: DocumentSummaryDTO) => {
    try {
      await deleteDocument.mutateAsync({ documentId: document.id })
      success('Document deleted', `${document.name || document.fileName} has been deleted`)
      setActionModal({ type: null, document: null })
    } catch (err) {
      showError('Failed to delete document', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Table columns
  const columns: ColumnDef<DocumentSummaryDTO>[] = [
    {
      id: 'document',
      header: 'Document',
      cell: ({ row }) => {
        const doc = row
        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-tertiary flex items-center justify-center">
              <DocumentIcon className="w-5 h-5 text-fg-muted" />
            </div>
            <div>
              <p className="text-label-sm text-fg font-medium">{doc.name || doc.fileName}</p>
              <p className="text-body-xs text-fg-muted">
                {formatFileSize(doc.fileSize)} • {doc.mimeType}
              </p>
            </div>
          </div>
        )
      },
      sortable: true,
    },
    {
      id: 'type',
      header: 'Type',
      cell: ({ row }) => {
        const type = row.documentType as string
        return (
          <Badge variant={typeConfig[type]?.variant || 'secondary'} size="sm">
            {typeConfig[type]?.label || type}
          </Badge>
        )
      },
      sortable: true,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.status as string
        return (
          <Badge variant={statusConfig[status]?.variant || 'secondary'} size="sm" dot>
            {statusConfig[status]?.label || status}
          </Badge>
        )
      },
      sortable: true,
    },
    {
      id: 'verification',
      header: 'Verification',
      cell: ({ row }) => {
        const doc = row
        return (
          <div className="text-body-sm">
            {doc.hasVerification ? (
              <span className="text-success">Verified</span>
            ) : (
              <span className="text-fg-muted">Not verified</span>
            )}
            {doc.hasCertificate && (
              <p className="text-body-xs text-fg-muted">Has certificate</p>
            )}
          </div>
        )
      },
    },
    {
      id: 'createdAt',
      header: 'Uploaded',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">{formatRelativeTime(row.createdAt)}</span>
      ),
      sortable: true,
    },
  ]

  // Row actions
  const rowActions: RowAction<DocumentSummaryDTO>[] = [
    {
      id: 'view',
      label: 'View Document',
      onClick: (doc) => router.push(`/admin/documents/${doc.id}`),
    },
    {
      id: 'verify',
      label: 'Verify Document',
      onClick: (doc) => setActionModal({ type: 'verify', document: doc }),
      hidden: (doc) => doc.status === 'verified',
      variant: 'default',
    },
    {
      id: 'flag',
      label: 'Flag for Review',
      onClick: (doc) => setActionModal({ type: 'flag', document: doc }),
      hidden: (doc) => doc.status === 'rejected',
      variant: 'default',
    },
    {
      id: 'reject',
      label: 'Reject Document',
      onClick: (doc) => setActionModal({ type: 'reject', document: doc }),
      variant: 'danger',
      hidden: (doc) => doc.status === 'rejected',
    },
    {
      id: 'delete',
      label: 'Delete Document',
      onClick: (doc) => setActionModal({ type: 'delete', document: doc }),
      variant: 'danger',
    },
  ]

  // Loading state
  if (isLoading && !documentsData) {
    return (
      <div className="space-y-8">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-tertiary rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-96 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Document Management</h1>
          <p className="text-body-md text-fg-muted">Review and manage all platform documents</p>
        </div>
        <div className="bg-surface rounded-xl border border-status-error p-6">
          <div className="flex items-center gap-3 text-status-error">
            <DocumentIcon className="w-5 h-5" />
            <p className="text-body-sm">
              {error instanceof Error ? error.message : 'Failed to load documents'}
            </p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Document <span className="text-brand">Management</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Review and manage all platform documents
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="secondary" size="md" disabled>
              <ExportIcon className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button variant="secondary" size="md" disabled>
              <BulkIcon className="w-4 h-4 mr-2" />
              Bulk Actions
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      {!statsLoading && documentStats.length > 0 && (
        <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
          <StatsGrid stats={documentStats} columns={4} />
        </section>
      )}

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <Input
              placeholder="Search documents by title or user..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as DocumentType | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Types</option>
              <option value="bank_statement">Bank Statement</option>
              <option value="transcript">Transcript</option>
              <option value="id_document">ID Document</option>
              <option value="employment_letter">Employment Letter</option>
              <option value="certificate">Certificate</option>
              <option value="payslip">Payslip</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DocumentStatus | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="uploaded">Uploaded</option>
              <option value="analyzed">Analyzed</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Active filters summary */}
        {(typeFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className="text-body-sm text-fg-muted">Filters:</span>
            {searchQuery && (
              <Badge variant="secondary" size="sm">
                Search: {searchQuery}
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="ml-1 hover:text-error"
                >
                  ×
                </button>
              </Badge>
            )}
            {typeFilter !== 'all' && (
              <Badge variant={typeConfig[typeFilter]?.variant || 'secondary'} size="sm">
                {typeConfig[typeFilter]?.label}
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  ×
                </button>
              </Badge>
            )}
            {statusFilter !== 'all' && (
              <Badge variant={statusConfig[statusFilter]?.variant || 'secondary'} size="sm">
                {statusConfig[statusFilter]?.label}
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  ×
                </button>
              </Badge>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setTypeFilter('all')
                setStatusFilter('all')
              }}
              className="text-label-sm text-brand hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </section>

      {/* Documents Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <DataTable
          data={documents}
          columns={columns}
          getRowId={(row) => row.id}
          rowActions={rowActions}
          selectable
          hoverable
          emptyMessage="No documents found matching your criteria"
          emptyIcon={<DocumentIcon className="w-12 h-12" />}
          onRowClick={(row) => router.push(`/admin/documents/${row.id}`)}
        />

        {/* Results count */}
        {documentsData && (
          <div className="mt-4 text-body-sm text-fg-muted">
            Showing {documents.length} of {documentsData.total} documents
            {documentsData.hasMore && ' (more available)'}
          </div>
        )}
      </section>

      {/* Verify Modal */}
      {actionModal.type === 'verify' && actionModal.document && (
        <Modal
          open={true}
          onClose={() => {
            setActionModal({ type: null, document: null })
            setActionReason('')
          }}
          title="Verify Document"
        >
          <div className="space-y-4">
            <p className="text-body-md text-fg">
              Are you sure you want to verify <strong>{actionModal.document.name || actionModal.document.fileName}</strong>?
            </p>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">
                Reason (optional)
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                rows={3}
                placeholder="Add a reason for verification..."
              />
            </div>
          </div>
          <ModalFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setActionModal({ type: null, document: null })
                setActionReason('')
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => handleVerify(actionModal.document!, actionReason || undefined)}
              disabled={verifyDocument.isPending}
            >
              {verifyDocument.isPending ? 'Verifying...' : 'Verify Document'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* Reject Modal */}
      {actionModal.type === 'reject' && actionModal.document && (
        <Modal
          open={true}
          onClose={() => {
            setActionModal({ type: null, document: null })
            setActionReason('')
          }}
          title="Reject Document"
        >
          <div className="space-y-4">
            <p className="text-body-md text-fg">
              Are you sure you want to reject <strong>{actionModal.document.name || actionModal.document.fileName}</strong>?
            </p>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">
                Reason <span className="text-status-error">*</span>
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                rows={3}
                placeholder="Please provide a reason for rejection..."
                required
              />
            </div>
          </div>
          <ModalFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setActionModal({ type: null, document: null })
                setActionReason('')
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => handleReject(actionModal.document!, actionReason)}
              disabled={rejectDocument.isPending || !actionReason.trim()}
            >
              {rejectDocument.isPending ? 'Rejecting...' : 'Reject Document'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* Flag Modal */}
      {actionModal.type === 'flag' && actionModal.document && (
        <Modal
          open={true}
          onClose={() => {
            setActionModal({ type: null, document: null })
            setActionReason('')
          }}
          title="Flag Document for Review"
        >
          <div className="space-y-4">
            <p className="text-body-md text-fg">
              Flag <strong>{actionModal.document.name || actionModal.document.fileName}</strong> for review?
            </p>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">
                Reason <span className="text-status-error">*</span>
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                rows={3}
                placeholder="Why is this document being flagged?"
                required
              />
            </div>
          </div>
          <ModalFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setActionModal({ type: null, document: null })
                setActionReason('')
              }}
            >
              Cancel
            </Button>
            <Button
              variant="warning"
              onClick={() => handleFlag(actionModal.document!, actionReason)}
              disabled={flagDocument.isPending || !actionReason.trim()}
            >
              {flagDocument.isPending ? 'Flagging...' : 'Flag Document'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* Delete Modal */}
      {actionModal.type === 'delete' && actionModal.document && (
        <Modal
          open={true}
          onClose={() => setActionModal({ type: null, document: null })}
          title="Delete Document"
        >
          <p className="text-body-md text-fg mb-4">
            Are you sure you want to delete <strong>{actionModal.document.name || actionModal.document.fileName}</strong>?
            This action cannot be undone.
          </p>
          <ModalFooter>
            <Button
              variant="secondary"
              onClick={() => setActionModal({ type: null, document: null })}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => handleDelete(actionModal.document!)}
              disabled={deleteDocument.isPending}
            >
              {deleteDocument.isPending ? 'Deleting...' : 'Delete Document'}
            </Button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// ============================================================================
// Icons
// ============================================================================

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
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

function FlaggedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function ExportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function BulkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  )
}
