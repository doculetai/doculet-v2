'use client'

/**
 * Documents Page Client Component
 *
 * Handles client-side interactivity for the documents page:
 * - Filtering by status and type
 * - Search functionality
 * - Pagination
 * - Quick actions (share, delete)
 *
 * Receives initial data from the server component for fast first render.
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Input } from '@/interface/components/ui'
import {
  DocumentCard,
  EmptyState,
  type DocumentStatus,
  type DocumentType,
} from '@/interface/components/student'
import {
  useDocuments,
  useDeleteDocument,
  useCreateShareLink,
  type DocumentFilters,
} from '@/interface/api/hooks'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import type { DocumentsPageInitialData } from '@/interface/api/server-actions'

// ============================================================================
// Types
// ============================================================================

type FilterStatus = 'all' | DocumentStatusType
type FilterType = 'all' | DocumentTypeValue

export interface DocumentsPageClientProps {
  initialData: DocumentsPageInitialData
}

// ============================================================================
// Filter Options
// ============================================================================

const statusFilters: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'verified', label: 'Verified' },
  { value: 'uploaded', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'analyzed', label: 'Analyzed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
]

const typeFilters: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'bank_statement', label: 'Bank Statements' },
  { value: 'identity_document', label: 'ID Documents' },
  { value: 'proof_of_funds', label: 'Proof of Funds' },
  { value: 'sponsorship_letter', label: 'Sponsorship Letters' },
  { value: 'employment_letter', label: 'Employment' },
  { value: 'tax_return', label: 'Tax Returns' },
  { value: 'other', label: 'Other' },
]

// Map API status to component status
function mapStatus(status: DocumentStatusType): DocumentStatus {
  const statusMap: Record<string, DocumentStatus> = {
    pending: 'pending',
    processing: 'processing',
    verified: 'verified',
    rejected: 'rejected',
    expired: 'expired',
  }
  return statusMap[status] || 'pending'
}

// Map API type to component type
function mapType(type: DocumentTypeValue): DocumentType {
  const typeMap: Record<string, DocumentType> = {
    transcript: 'transcript',
    bank_statement: 'bank_statement',
    employment_letter: 'employment_letter',
    certificate: 'academic',
    payslip: 'other',
    id_document: 'id_document',
    other: 'other',
  }
  return typeMap[type] || 'other'
}

// ============================================================================
// Documents Page Client Component
// ============================================================================

export function DocumentsPageClient({ initialData }: DocumentsPageClientProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [typeFilter, setTypeFilter] = useState<FilterType>('all')
  const [page, setPage] = useState(1)
  const limit = 20

  // Build filters for API
  const filters: DocumentFilters = useMemo(() => {
    const f: DocumentFilters = {}
    if (statusFilter !== 'all') f.status = statusFilter
    if (typeFilter !== 'all') f.type = typeFilter
    if (searchQuery) f.search = searchQuery
    return f
  }, [statusFilter, typeFilter, searchQuery])

  // Determine if we should use initial data or fetch
  const hasFilters = statusFilter !== 'all' || typeFilter !== 'all' || searchQuery !== '' || page > 1

  // Fetch documents from API (uses initialData for first render when no filters)
  const { data, isLoading, error } = useDocuments(filters, page, limit)

  const deleteDocument = useDeleteDocument()
  const createShareLink = useCreateShareLink()

  // Use initial data when no filters, otherwise use fetched data
  const documents = useMemo(() => {
    if (!hasFilters && initialData.documents && !data) {
      return initialData.documents.items
    }
    return data?.items ?? []
  }, [hasFilters, initialData.documents, data])

  const total = hasFilters ? (data?.total ?? 0) : (initialData.documents?.total ?? data?.total ?? 0)
  const hasMore = hasFilters ? (data?.hasMore ?? false) : (initialData.documents?.hasMore ?? data?.hasMore ?? false)
  const totalPages = Math.ceil(total / limit) || 1

  // Stats from initial data or API data
  const stats = useMemo(() => {
    if (!hasFilters && initialData.statistics) {
      return initialData.statistics
    }
    if (data?.items) {
      return {
        total: data.total,
        verified: data.items.filter((d) => d.status === 'verified').length,
        pending: data.items.filter((d) => d.status === 'uploaded').length,
        processing: data.items.filter((d) => d.status === 'processing').length,
      }
    }
    return initialData.statistics ?? { total: 0, verified: 0, pending: 0, processing: 0 }
  }, [hasFilters, initialData.statistics, data])

  // Handle share action
  const handleShare = async (documentId: string) => {
    try {
      const result = await createShareLink.mutateAsync({
        documentId,
        expiresIn: 7 * 24 * 60 * 60, // 7 days
        maxViews: 10,
      })
      // Copy link to clipboard (construct URL from token)
      const shareUrl = `${window.location.origin}/share/${result.token}`
      await navigator.clipboard.writeText(shareUrl)
      // Could add toast notification here
    } catch (err) {
      console.error('Failed to create share link:', err)
    }
  }

  // Handle delete action
  const handleDelete = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return
    try {
      await deleteDocument.mutateAsync(documentId)
    } catch (err) {
      console.error('Failed to delete document:', err)
    }
  }

  // Loading state (only show when fetching with filters, not on initial render)
  if (isLoading && hasFilters) {
    return (
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
          <div className="h-10 w-40 bg-surface-raised rounded animate-pulse" />
        </div>
        {/* Grid skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-64 bg-surface-raised rounded-xl animate-pulse"
              style={{ animationDelay: `${i * 50}ms` }}
            />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error || initialData.error) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExclamationIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load documents</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {error instanceof Error ? error.message : initialData.error || 'An unexpected error occurred'}
        </p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-fg">My Documents</h1>
          <p className="text-body-md text-fg-muted mt-1">
            {stats.total} documents · {stats.verified} verified · {stats.pending + stats.processing} pending
          </p>
        </div>
        <Link href="/student/documents/upload">
          <Button variant="primary" size="lg">
            <UploadIcon className="w-4 h-4 mr-2" />
            Upload Document
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
            <Input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1) // Reset to first page on search
              }}
              className="pl-10"
            />
          </div>
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as FilterStatus)
            setPage(1)
          }}
          className="
            px-4 py-2.5
            bg-surface text-fg text-body-md
            border border-border-light rounded-lg
            focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
            transition-colors
          "
        >
          {statusFilters.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>

        {/* Type Filter */}
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as FilterType)
            setPage(1)
          }}
          className="
            px-4 py-2.5
            bg-surface text-fg text-body-md
            border border-border-light rounded-lg
            focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
            transition-colors
          "
        >
          {typeFilters.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>
      </div>

      {/* Documents Grid */}
      {documents.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {documents.map((doc, index) => (
            <DocumentCard
              key={doc.id}
              id={doc.id}
              title={doc.fileName}
              type={mapType(doc.documentType)}
              status={mapStatus(doc.status)}
              uploadedAt={new Date(doc.createdAt)}
              href={`/student/documents/${doc.id}`}
              onShare={() => handleShare(doc.id)}
              onDelete={() => handleDelete(doc.id)}
              className="animate-fade-up"
              style={{ animationDelay: `${index * 30}ms` }}
            />
          ))}
        </div>
      ) : searchQuery || statusFilter !== 'all' || typeFilter !== 'all' ? (
        // No results from filters
        <div className="py-16 text-center">
          <SearchIcon className="w-12 h-12 text-fg-muted mx-auto mb-4" />
          <h3 className="text-heading-md text-fg mb-2">No documents found</h3>
          <p className="text-body-md text-fg-muted mb-6">
            Try adjusting your search or filters
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
              setTypeFilter('all')
              setPage(1)
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        // Empty state - no documents at all
        <EmptyState
          variant="documents"
          actionLabel="Upload your first document"
          actionHref="/student/documents/upload"
        />
      )}

      {/* Pagination */}
      {documents.length > 0 && (
        <div className="flex items-center justify-between border-t border-border-light pt-4">
          <p className="text-body-sm text-fg-muted">
            Showing {documents.length} of {total} documents
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-body-sm text-fg-muted px-2">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasMore}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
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

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}
