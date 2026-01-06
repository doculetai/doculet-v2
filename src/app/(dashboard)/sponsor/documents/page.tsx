'use client'

/**
 * Sponsor Documents Page
 *
 * View documents shared by sponsored students with:
 * - List of documents shared by students
 * - Document details: type, student name, upload date, verification status
 * - Preview/download actions
 * - Filter by student, document type
 * - Search functionality
 * - Animated loading states
 * - Error handling and accessibility
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Badge, Input, Modal, ModalFooter } from '@/interface/components/ui'
import {
  useSharedDocuments,
  useSponsorships,
  type SharedDocumentFilters,
} from '@/lib/react-query/hooks/index'

// ============================================================================
// Types
// ============================================================================

type DocumentType = 'transcript' | 'bank_statement' | 'employment_letter' | 'certificate' | 'payslip' | 'id_document' | 'other'
type DocumentVerificationStatus = 'pending' | 'verified' | 'rejected' | 'expired'
type FilterDocType = 'all' | DocumentType
type FilterStatus = 'all' | DocumentVerificationStatus

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(dateString)
}

// ============================================================================
// Configuration
// ============================================================================

const documentTypeConfig: Record<DocumentType, { label: string; icon: React.ReactNode }> = {
  transcript: { label: 'Transcript', icon: <TranscriptIcon className="w-5 h-5" /> },
  bank_statement: { label: 'Bank Statement', icon: <BankIcon className="w-5 h-5" /> },
  employment_letter: { label: 'Employment Letter', icon: <EmploymentIcon className="w-5 h-5" /> },
  certificate: { label: 'Certificate', icon: <CertificateIcon className="w-5 h-5" /> },
  payslip: { label: 'Payslip', icon: <PayslipIcon className="w-5 h-5" /> },
  id_document: { label: 'ID Document', icon: <IdIcon className="w-5 h-5" /> },
  other: { label: 'Other', icon: <DocumentIcon className="w-5 h-5" /> },
}

const statusConfig: Record<DocumentVerificationStatus, { label: string; variant: 'success' | 'warning' | 'info' | 'danger' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  verified: { label: 'Verified', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  expired: { label: 'Expired', variant: 'info' },
}

const documentTypeFilters: { value: FilterDocType; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'transcript', label: 'Transcript' },
  { value: 'bank_statement', label: 'Bank Statement' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'id_document', label: 'ID Document' },
  { value: 'employment_letter', label: 'Employment' },
  { value: 'payslip', label: 'Payslip' },
  { value: 'other', label: 'Other' },
]

const statusFilters: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'verified', label: 'Verified' },
  { value: 'pending', label: 'Pending' },
  { value: 'rejected', label: 'Rejected' },
]

// ============================================================================
// Mock Data (used when API is not available)
// ============================================================================

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const mockDocuments = [
  {
    id: '1',
    documentId: 'doc-1',
    studentId: 's1',
    studentName: 'Adaeze Okonkwo',
    studentEmail: 'adaeze.okonkwo@student.edu.ng',
    documentType: 'bank_statement' as DocumentType,
    documentName: 'GTBank Statement - December 2024',
    fileName: 'gtbank_dec_2024.pdf',
    fileSize: 245760,
    uploadDate: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    verificationStatus: 'verified' as DocumentVerificationStatus,
    sharedAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
  {
    id: '2',
    documentId: 'doc-2',
    studentId: 's2',
    studentName: 'Emmanuel Okoro',
    studentEmail: 'emmanuel.okoro@gmail.com',
    documentType: 'transcript' as DocumentType,
    documentName: 'Academic Transcript - 2024',
    fileName: 'transcript_2024.pdf',
    fileSize: 512000,
    uploadDate: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    verificationStatus: 'pending' as DocumentVerificationStatus,
    sharedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: '3',
    documentId: 'doc-3',
    studentId: 's1',
    studentName: 'Adaeze Okonkwo',
    studentEmail: 'adaeze.okonkwo@student.edu.ng',
    documentType: 'certificate' as DocumentType,
    documentName: 'WAEC Certificate 2023',
    fileName: 'waec_2023.pdf',
    fileSize: 1048576,
    uploadDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    verificationStatus: 'verified' as DocumentVerificationStatus,
    sharedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: '4',
    documentId: 'doc-4',
    studentId: 's3',
    studentName: 'Chinedu Eze',
    studentEmail: 'chinedu.eze@yahoo.com',
    documentType: 'id_document' as DocumentType,
    documentName: 'National ID Card',
    fileName: 'national_id.pdf',
    fileSize: 358400,
    uploadDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    verificationStatus: 'verified' as DocumentVerificationStatus,
    sharedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
  },
  {
    id: '5',
    documentId: 'doc-5',
    studentId: 's4',
    studentName: 'Fatima Ibrahim',
    studentEmail: 'fatima.i@outlook.com',
    documentType: 'employment_letter' as DocumentType,
    documentName: 'NYSC Certificate',
    fileName: 'nysc_certificate.pdf',
    fileSize: 204800,
    uploadDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    verificationStatus: 'rejected' as DocumentVerificationStatus,
    sharedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
  },
]

// ============================================================================
// Loading Skeleton Components
// ============================================================================

function DocumentCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="relative overflow-hidden bg-surface rounded-xl border border-border-light p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 bg-surface-raised rounded-xl animate-pulse" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-48 bg-surface-raised rounded animate-pulse" />
          <div className="h-4 w-32 bg-surface-raised rounded animate-pulse" />
          <div className="flex gap-2">
            <div className="h-6 w-20 bg-surface-raised rounded-full animate-pulse" />
            <div className="h-6 w-16 bg-surface-raised rounded-full animate-pulse" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-8 w-20 bg-surface-raised rounded animate-pulse" />
          <div className="h-8 w-20 bg-surface-raised rounded animate-pulse" />
        </div>
      </div>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </div>
  )
}

// ============================================================================
// Error Component
// ============================================================================

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <ExclamationIcon className="w-8 h-8 text-danger" />
      </div>
      <h3 className="text-heading-md text-fg mb-2">Failed to load documents</h3>
      <p className="text-body-md text-fg-muted mb-6">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        <RefreshIcon className="w-4 h-4 mr-2" />
        Try again
      </Button>
    </div>
  )
}

// ============================================================================
// Sponsor Documents Page
// ============================================================================

export default function SponsorDocumentsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<FilterDocType>('all')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [studentFilter, setStudentFilter] = useState<string>('')
  const [page, setPage] = useState(1)
  const [selectedDocument, setSelectedDocument] = useState<typeof documents[0] | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  // Build filters for API
  const filters: SharedDocumentFilters = useMemo(() => {
    const f: SharedDocumentFilters = {}
    if (typeFilter !== 'all') f.documentType = typeFilter
    if (statusFilter !== 'all') f.verificationStatus = statusFilter
    if (studentFilter) f.studentId = studentFilter
    if (searchQuery) f.search = searchQuery
    return f
  }, [typeFilter, statusFilter, studentFilter, searchQuery])

  // Fetch documents from API
  const {
    data: documentsData,
    isLoading,
    error,
    refetch,
  } = useSharedDocuments(filters, page, 20)

  // Fetch sponsorships to get student list for filter
  const { data: sponsorshipsData } = useSponsorships({}, 1, 100)

  // Map API data to page format
  const documents = useMemo(() => {
    if (!documentsData?.items) return []
    return documentsData.items.map((apiDoc: any) => ({
      id: apiDoc.id,
      documentId: apiDoc.documentId,
      studentId: apiDoc.studentId,
      studentName: apiDoc.studentName || 'Unknown Student',
      studentEmail: apiDoc.studentEmail || '',
      documentType: apiDoc.documentType as DocumentType,
      documentName: apiDoc.documentName || 'Unknown Document',
      fileName: apiDoc.fileName || 'unknown',
      fileSize: apiDoc.fileSize || 0,
      uploadDate: apiDoc.uploadDate || apiDoc.sharedAt,
      verificationStatus: apiDoc.verificationStatus as DocumentVerificationStatus,
      sharedAt: apiDoc.sharedAt,
      expiresAt: apiDoc.expiresAt,
    }))
  }, [documentsData])

  const hasMore = documentsData?.hasMore ?? false
  const total = documentsData?.total ?? 0

  // Get unique students for filter dropdown (from sponsorships or documents)
  const students = useMemo(() => {
    const uniqueStudents = new Map<string, string>()

    // Try to get from sponsorships first
    const sponsorshipItems = sponsorshipsData?.items
    if (sponsorshipItems) {
      sponsorshipItems.forEach(s => {
        if (s.studentId) {
          uniqueStudents.set(s.studentId, `Student ${s.studentId.slice(0, 8)}`)
        }
      })
    }

    // Also get from documents (which have studentName)
    documents.forEach(doc => {
      if (doc.studentId && doc.studentName) {
        uniqueStudents.set(doc.studentId, doc.studentName)
      }
    })

    return Array.from(uniqueStudents, ([id, name]) => ({ id, name }))
  }, [sponsorshipsData?.items, documents])

  // Documents are already filtered by API
  const filteredDocuments = documents

  // Handle preview
  const handlePreview = (document: typeof documents[0]) => {
    setSelectedDocument(document)
    setIsPreviewOpen(true)
  }

  // Handle download (placeholder)
  const handleDownload = (document: typeof documents[0]) => {
    // In production, this would trigger a secure download
    alert(`Downloading: ${document.fileName}`)
  }

  // Stats - use API total for accurate counts
  const stats = useMemo(() => {
    const allDocs = documentsData?.items || []
    return {
      total: total,
      verified: allDocs.filter((d: any) => d.verificationStatus === 'verified').length,
      pending: allDocs.filter((d: any) => d.verificationStatus === 'pending').length,
    }
  }, [total, documentsData?.items])

  // Error state
  if (error && !isLoading) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'An unexpected error occurred'}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand to-brand-gold rounded-full" />
              <h1 className="text-heading-xl text-fg">Document Access</h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              {stats.total} documents shared by your sponsored students
              ({stats.verified} verified, {stats.pending} pending)
            </p>
          </div>

          <Link href="/sponsor/students">
            <Button variant="primary" size="lg">
              <UsersIcon className="w-4 h-4 mr-2" />
              Manage Students
            </Button>
          </Link>
        </div>
      </section>

      {/* Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="bg-surface rounded-xl border border-border-light p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 max-w-md">
              <Input
                type="search"
                placeholder="Search documents, students..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                startIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Student Filter */}
            <div className="w-full lg:w-48">
              <select
                className="w-full h-10 px-3 bg-surface border border-border-light rounded-md text-body-md text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all duration-150"
                value={studentFilter}
                onChange={(e) => {
                  setStudentFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter by student"
              >
                <option value="">All Students</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Document Type Filter */}
            <div className="w-full lg:w-48">
              <select
                className="w-full h-10 px-3 bg-surface border border-border-light rounded-md text-body-md text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all duration-150"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as FilterDocType)
                  setPage(1)
                }}
                aria-label="Filter by document type"
              >
                {documentTypeFilters.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="w-full lg:w-40">
              <select
                className="w-full h-10 px-3 bg-surface border border-border-light rounded-md text-body-md text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all duration-150"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as FilterStatus)
                  setPage(1)
                }}
                aria-label="Filter by status"
              >
                {statusFilters.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Documents List */}
      <section className="space-y-4">
        {isLoading ? (
          [...Array(5)].map((_, i) => (
            <DocumentCardSkeleton key={i} delay={i * 50} />
          ))
        ) : filteredDocuments.length > 0 ? (
          filteredDocuments.map((document, index) => (
            <DocumentCard
              key={document.id}
              document={document}
              onPreview={() => handlePreview(document)}
              onDownload={() => handleDownload(document)}
              className="animate-fade-up"
              style={{ animationDelay: `${(index + 2) * 50}ms` }}
            />
          ))
        ) : (
          <div className="py-12 text-center bg-surface rounded-xl border border-border-light">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
              <DocumentIcon className="w-8 h-8 text-fg-muted" />
            </div>
            <h3 className="text-label-lg text-fg mb-2">No documents found</h3>
            <p className="text-body-md text-fg-muted">
              {searchQuery || typeFilter !== 'all' || statusFilter !== 'all' || studentFilter
                ? 'Try adjusting your filters'
                : 'Documents shared by your sponsored students will appear here'
              }
            </p>
          </div>
        )}
      </section>

      {/* Pagination */}
      {filteredDocuments.length > 0 && (
        <div className="flex items-center justify-between border-t border-border-light pt-4">
          <p className="text-body-sm text-fg-muted">
            Showing {filteredDocuments.length} of {total} documents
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

      {/* Preview Modal */}
      <Modal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Document Preview"
        description={selectedDocument?.documentName}
        size="lg"
      >
        {selectedDocument && (
          <div className="space-y-4">
            {/* Document Info */}
            <div className="flex items-start gap-4 p-4 bg-surface-tertiary rounded-lg">
              <div className="p-3 rounded-xl bg-brand-primary-subtle text-brand">
                {documentTypeConfig[selectedDocument.documentType]?.icon || <DocumentIcon className="w-5 h-5" />}
              </div>
              <div className="flex-1">
                <h4 className="text-label-md text-fg font-medium">{selectedDocument.documentName}</h4>
                <p className="text-body-sm text-fg-muted mt-1">
                  Shared by {selectedDocument.studentName}
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <Badge variant={statusConfig[selectedDocument.verificationStatus]?.variant || 'info'} size="sm">
                    {statusConfig[selectedDocument.verificationStatus]?.label || selectedDocument.verificationStatus}
                  </Badge>
                  <span className="text-body-xs text-fg-muted">
                    {formatFileSize(selectedDocument.fileSize)}
                  </span>
                </div>
              </div>
            </div>

            {/* Document Preview Area (placeholder) */}
            <div className="h-64 bg-surface-cream border border-border-light border-dashed rounded-lg flex items-center justify-center">
              <div className="text-center">
                <FilePreviewIcon className="w-16 h-16 text-fg-disabled mx-auto mb-2" />
                <p className="text-body-sm text-fg-muted">Document preview</p>
                <p className="text-body-xs text-fg-disabled">Preview functionality coming soon</p>
              </div>
            </div>

            {/* Document Details */}
            <div className="grid grid-cols-2 gap-4 text-body-sm">
              <div>
                <p className="text-fg-muted">File Name</p>
                <p className="text-fg font-medium">{selectedDocument.fileName}</p>
              </div>
              <div>
                <p className="text-fg-muted">Upload Date</p>
                <p className="text-fg font-medium">{formatDate(selectedDocument.uploadDate)}</p>
              </div>
              <div>
                <p className="text-fg-muted">Shared On</p>
                <p className="text-fg font-medium">{formatDate(selectedDocument.sharedAt)}</p>
              </div>
              <div>
                <p className="text-fg-muted">Document Type</p>
                <p className="text-fg font-medium">
                  {documentTypeConfig[selectedDocument.documentType]?.label || selectedDocument.documentType}
                </p>
              </div>
            </div>
          </div>
        )}

        <ModalFooter>
          <Button variant="secondary" onClick={() => setIsPreviewOpen(false)}>
            Close
          </Button>
          {selectedDocument && (
            <Button variant="primary" onClick={() => handleDownload(selectedDocument)}>
              <DownloadIcon className="w-4 h-4 mr-2" />
              Download
            </Button>
          )}
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Document Card Component
// ============================================================================

interface DocumentCardProps {
  document: {
    id: string
    documentId: string
    studentId: string
    studentName: string
    studentEmail: string
    documentType: DocumentType
    documentName: string
    fileName: string
    fileSize: number
    uploadDate: string
    verificationStatus: DocumentVerificationStatus
    sharedAt: string
    expiresAt?: string
  }
  onPreview: () => void
  onDownload: () => void
  className?: string
  style?: React.CSSProperties
}

function DocumentCard({ document, onPreview, onDownload, className = '', style }: DocumentCardProps) {
  const typeInfo = documentTypeConfig[document.documentType] || { label: 'Document', icon: <DocumentIcon className="w-5 h-5" /> }
  const statusInfo = statusConfig[document.verificationStatus] || { label: document.verificationStatus, variant: 'info' as const }

  return (
    <div
      className={`bg-surface rounded-xl border border-border-light shadow-card hover:shadow-card-hover transition-shadow ${className}`}
      style={style}
    >
      <div className="p-5">
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className="p-3 rounded-xl bg-brand-primary-subtle text-brand flex-shrink-0">
            {typeInfo.icon}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="text-label-md text-fg font-medium truncate">
                {document.documentName}
              </h3>
              <Badge variant={statusInfo.variant} size="sm">{statusInfo.label}</Badge>
            </div>

            <div className="flex items-center gap-2 text-body-sm text-fg-muted mb-2">
              <Link
                href={`/sponsor/students/${document.studentId}`}
                className="hover:text-brand hover:underline"
              >
                {document.studentName}
              </Link>
              <span className="text-fg-placeholder">|</span>
              <span>{typeInfo.label}</span>
            </div>

            <div className="flex items-center gap-4 text-body-xs text-fg-placeholder">
              <span className="flex items-center gap-1">
                <CalendarIcon className="w-3.5 h-3.5" />
                Uploaded {formatRelativeTime(document.uploadDate)}
              </span>
              <span className="flex items-center gap-1">
                <FileIcon className="w-3.5 h-3.5" />
                {formatFileSize(document.fileSize)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={onPreview}
              aria-label={`Preview ${document.documentName}`}
            >
              <EyeIcon className="w-4 h-4 mr-1" />
              Preview
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDownload}
              aria-label={`Download ${document.documentName}`}
            >
              <DownloadIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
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

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function TranscriptIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
    </svg>
  )
}

function BankIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
    </svg>
  )
}

function CertificateIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}

function IdIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
    </svg>
  )
}

function EmploymentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
    </svg>
  )
}

function PayslipIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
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

function FileIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function FilePreviewIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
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

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}
