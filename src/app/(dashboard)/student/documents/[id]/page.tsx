'use client'

/**
 * Document Detail Page
 *
 * Shows comprehensive document information including:
 * - Document preview
 * - Verification status with progress stepper
 * - Extracted data
 * - Actions (share, download, request re-verification)
 */

import { use } from 'react'
import Link from 'next/link'
import { Button, Badge } from '@/interface/components/ui'
import {
  VerificationStepper,
  type VerificationStep,
  type DocumentStatus,
  type DocumentType,
} from '@/interface/components/student'

// ============================================================================
// Types
// ============================================================================

interface DocumentDetail {
  id: string
  title: string
  type: DocumentType
  status: DocumentStatus
  uploadedAt: Date
  issuer?: string
  verifiedAt?: Date
  fileSize: number
  fileType: string
  thumbnailUrl?: string
  extractedData?: Record<string, string>
  verificationSteps: VerificationStep[]
}

// ============================================================================
// Mock Data
// ============================================================================

const mockDocument: DocumentDetail = {
  id: '1',
  title: 'GTBank Statement - December 2024',
  type: 'bank_statement',
  status: 'verified',
  uploadedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
  issuer: 'Guaranty Trust Bank',
  verifiedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
  fileSize: 524288,
  fileType: 'application/pdf',
  extractedData: {
    'Account Name': 'Adaeze Okonkwo',
    'Account Number': '****4521',
    'Bank Name': 'Guaranty Trust Bank',
    'Statement Period': 'Dec 1 - Dec 31, 2024',
    'Opening Balance': '₦125,000.00',
    'Closing Balance': '₦287,500.00',
    'Total Credits': '₦450,000.00',
    'Total Debits': '₦287,500.00',
  },
  verificationSteps: [
    {
      stage: 'submitted',
      status: 'completed',
      label: 'Submitted',
      description: 'Document received and queued',
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
    },
    {
      stage: 'document_check',
      status: 'completed',
      label: 'Document Check',
      description: 'Validating document format and quality',
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2 + 1000 * 60 * 5),
    },
    {
      stage: 'ai_analysis',
      status: 'completed',
      label: 'AI Analysis',
      description: 'Extracting and verifying information',
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1.5),
    },
    {
      stage: 'manual_review',
      status: 'completed',
      label: 'Manual Review',
      description: 'Expert verification completed',
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    },
    {
      stage: 'completed',
      status: 'completed',
      label: 'Completed',
      description: 'Verification finalized',
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    },
  ],
}

// ============================================================================
// Status Configuration
// ============================================================================

const statusConfig: Record<DocumentStatus, { label: string; variant: 'success' | 'warning' | 'secondary' | 'danger' }> = {
  verified: { label: 'Verified', variant: 'success' },
  pending: { label: 'Pending', variant: 'secondary' },
  in_review: { label: 'In Review', variant: 'warning' },
  rejected: { label: 'Rejected', variant: 'danger' },
  uploaded: { label: 'Uploaded', variant: 'secondary' },
  processing: { label: 'Processing', variant: 'warning' },
  expired: { label: 'Expired', variant: 'danger' },
}

const typeLabels: Record<DocumentType, string> = {
  bank_statement: 'Bank Statement',
  id_document: 'ID Document',
  identity_document: 'ID Document',
  transcript: 'Transcript',
  academic_transcript: 'Transcript',
  academic: 'Academic Document',
  utility_bill: 'Utility Bill',
  employment_letter: 'Employment Letter',
  other: 'Other Document',
}

// ============================================================================
// Document Detail Page
// ============================================================================

export default function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: _id } = use(params)

  // In production, fetch document by ID
  const document = mockDocument

  const statusInfo = statusConfig[document.status]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link
          href="/student/documents"
          className="p-2 rounded-lg hover:bg-surface-hover transition-colors mt-1"
        >
          <ArrowLeftIcon className="w-5 h-5 text-fg-muted" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-heading-xl text-fg">{document.title}</h1>
            <Badge variant={statusInfo.variant} size="md">
              {statusInfo.label}
            </Badge>
          </div>
          <p className="text-body-md text-fg-muted">
            {typeLabels[document.type]} · Uploaded {formatDate(document.uploadedAt)}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => console.warn('Download')}>
            <DownloadIcon className="w-4 h-4 mr-2" />
            Download
          </Button>
          <Button variant="primary" onClick={() => console.warn('Share')}>
            <ShareIcon className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Document Preview & Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Document Preview */}
          <section className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
            <div className="p-4 border-b border-border-light flex items-center justify-between">
              <h2 className="text-label-md text-fg font-medium">Document Preview</h2>
              <Button variant="secondary" size="sm">
                <ExpandIcon className="w-4 h-4 mr-2" />
                Full Screen
              </Button>
            </div>
            <div className="aspect-[4/3] bg-surface-tertiary flex items-center justify-center">
              <div className="text-center">
                <FileIcon className="w-16 h-16 text-fg-muted mx-auto mb-4" />
                <p className="text-body-md text-fg-muted">
                  PDF Preview
                </p>
                <p className="text-body-sm text-fg-placeholder">
                  {formatFileSize(document.fileSize)}
                </p>
              </div>
            </div>
          </section>

          {/* Extracted Data */}
          {document.extractedData && Object.keys(document.extractedData).length > 0 && (
            <section className="bg-surface rounded-xl border border-border-light shadow-card">
              <div className="p-4 border-b border-border-light">
                <h2 className="text-label-md text-fg font-medium">Extracted Information</h2>
                <p className="text-body-sm text-fg-muted mt-1">
                  Data automatically extracted and verified from your document
                </p>
              </div>
              <div className="p-4">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(document.extractedData).map(([key, value]) => (
                    <div key={key} className="p-3 bg-surface-tertiary rounded-lg">
                      <dt className="text-label-xs text-fg-muted mb-1">{key}</dt>
                      <dd className="text-body-md text-fg font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          )}
        </div>

        {/* Right Column - Verification & Metadata */}
        <aside className="space-y-6">
          {/* Verification Progress */}
          <section className="bg-surface rounded-xl border border-border-light shadow-card p-5">
            <h2 className="text-label-md text-fg font-medium mb-4">
              Verification Progress
            </h2>
            <VerificationStepper
              steps={document.verificationSteps}
              currentStage={document.verificationSteps.find((s) => s.status !== 'completed')?.stage ?? 'completed'}
              variant="expanded"
            />
          </section>

          {/* Document Metadata */}
          <section className="bg-surface rounded-xl border border-border-light shadow-card p-5">
            <h2 className="text-label-md text-fg font-medium mb-4">
              Document Details
            </h2>
            <dl className="space-y-4">
              <MetadataRow label="Document ID" value={`#${document.id.padStart(6, '0')}`} />
              <MetadataRow label="Type" value={typeLabels[document.type]} />
              <MetadataRow label="Issuer" value={document.issuer ?? 'Not specified'} />
              <MetadataRow label="File Size" value={formatFileSize(document.fileSize)} />
              <MetadataRow label="Uploaded" value={formatDateTime(document.uploadedAt)} />
              {document.verifiedAt && (
                <MetadataRow label="Verified" value={formatDateTime(document.verifiedAt)} />
              )}
            </dl>
          </section>

          {/* Quick Actions */}
          <section className="bg-surface rounded-xl border border-border-light shadow-card p-5">
            <h2 className="text-label-md text-fg font-medium mb-4">
              Actions
            </h2>
            <div className="space-y-3">
              <Button variant="secondary" size="sm" className="w-full justify-start">
                <ShareIcon className="w-4 h-4 mr-2" />
                Create Share Link
              </Button>
              <Button variant="secondary" size="sm" className="w-full justify-start">
                <RefreshIcon className="w-4 h-4 mr-2" />
                Request Re-verification
              </Button>
              <Button variant="secondary" size="sm" className="w-full justify-start text-error hover:bg-error-bg">
                <TrashIcon className="w-4 h-4 mr-2" />
                Delete Document
              </Button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

// ============================================================================
// Metadata Row Component
// ============================================================================

function MetadataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border-light last:border-0">
      <dt className="text-body-sm text-fg-muted">{label}</dt>
      <dd className="text-body-sm text-fg font-medium">{value}</dd>
    </div>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatDateTime(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// ============================================================================
// Icons
// ============================================================================

function ArrowLeftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  )
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  )
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
    </svg>
  )
}

function ExpandIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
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

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}
