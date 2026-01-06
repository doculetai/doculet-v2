/**
 * Document DTOs
 *
 * Read models for API responses. These are flat, serializable
 * structures that don't expose domain internals.
 */

import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

/**
 * Full document details for single-document queries
 */
export interface DocumentDTO {
  id: string
  userId: string
  documentType: DocumentTypeValue
  status: DocumentStatusType
  name: string | null
  description: string | null

  // Current version info
  currentVersion: DocumentVersionDTO

  // Verification info
  verificationId: string | null
  certificateId: string | null

  // Extracted data summary
  extractedData: ExtractedDataSummaryDTO | null

  // Share links count
  shareLinksCount: number
  activeShareLinksCount: number

  // Timestamps
  createdAt: string
  updatedAt: string
}

/**
 * Minimal document info for list views
 */
export interface DocumentSummaryDTO {
  id: string
  documentType: DocumentTypeValue
  status: DocumentStatusType
  name: string | null
  fileName: string
  fileSize: number
  mimeType: string
  hasVerification: boolean
  hasCertificate: boolean
  createdAt: string
}

/**
 * Document version details
 */
export interface DocumentVersionDTO {
  id: string
  versionNumber: number
  fileName: string
  fileSizeBytes: number
  mimeType: string
  fileHash: string
  reason: string | null
  notes: string | null
  uploadedAt: string
  isCurrentVersion: boolean
}

/**
 * Summary of extracted data from AI analysis
 */
export interface ExtractedDataSummaryDTO {
  confidence: number
  confidenceLevel: 'low' | 'medium' | 'high' | 'very_low'
  issuesCount: number
  hasHighSeverityIssues: boolean
  primaryAmount: {
    amountInSmallestUnit: number
    currency: string
  } | null
  extractedAt: string
}

/**
 * Quick status check response
 */
export interface DocumentStatusDTO {
  documentId: string
  status: DocumentStatusType
  isVerified: boolean
  isRejected: boolean
  isPending: boolean
  verificationId: string | null
  certificateId: string | null
  updatedAt: string
}

/**
 * Admin/statistics response
 */
export interface DocumentStatisticsDTO {
  totalDocuments: number
  byStatus: Record<DocumentStatusType, number>
  byType: Record<DocumentTypeValue, number>
  verifiedDocuments: number
  pendingDocuments: number
  rejectedDocuments: number
  averageProcessingTimeMs: number | null

  // Time period for stats
  periodStart: string
  periodEnd: string
}
