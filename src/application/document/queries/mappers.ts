/**
 * Document Query Mappers
 *
 * Convert domain entities to DTOs for query responses.
 */

import type { Document } from '@/domain/document/aggregates/document'
import type { DocumentVersion } from '@/domain/document/entities/document-version'
import type { ShareLink } from '@/domain/document/entities/share-link'
import type { ExtractedData } from '@/domain/document/entities/extracted-data'
import type {
  DocumentDTO,
  DocumentSummaryDTO,
  DocumentVersionDTO,
  ExtractedDataSummaryDTO,
  DocumentStatusDTO,
  ShareLinkDTO,
  ShareLinkSummaryDTO,
} from '../dto'

/**
 * Map Document aggregate to full DTO
 */
export function mapDocumentToDTO(document: Document): DocumentDTO {
  const currentVersion = document.currentVersion

  return {
    id: document.id.value,
    userId: document.userId.value,
    documentType: document.documentType.value,
    status: document.status.value,
    name: document.name,
    description: document.description,

    currentVersion: mapVersionToDTO(currentVersion),

    verificationId: document.verificationId,
    certificateId: document.certificateId,

    extractedData: document.extractedData
      ? mapExtractedDataToSummary(document.extractedData)
      : null,

    shareLinksCount: document.shareLinks.length,
    activeShareLinksCount: document.activeShareLinks.length,

    createdAt: document.auditInfo.createdAt.toISOString(),
    updatedAt: document.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map Document aggregate to summary DTO
 */
export function mapDocumentToSummary(document: Document): DocumentSummaryDTO {
  const currentVersion = document.currentVersion

  return {
    id: document.id.value,
    documentType: document.documentType.value,
    status: document.status.value,
    name: document.name,
    fileName: currentVersion.fileName,
    fileSize: currentVersion.fileSizeBytes,
    mimeType: currentVersion.mimeType,
    hasVerification: document.verificationId !== null,
    hasCertificate: document.certificateId !== null,
    createdAt: document.auditInfo.createdAt.toISOString(),
  }
}

/**
 * Map Document to status DTO
 */
export function mapDocumentToStatusDTO(document: Document): DocumentStatusDTO {
  const status = document.status

  return {
    documentId: document.id.value,
    status: status.value,
    isVerified: status.isVerified(),
    isRejected: status.isRejected(),
    isPending: status.isPending() || status.isProcessing(),
    verificationId: document.verificationId,
    certificateId: document.certificateId,
    updatedAt: document.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map DocumentVersion to DTO
 */
export function mapVersionToDTO(version: DocumentVersion): DocumentVersionDTO {
  return {
    id: version.id.value,
    versionNumber: version.versionNumber,
    fileName: version.fileName,
    fileSizeBytes: version.fileSizeBytes,
    mimeType: version.mimeType,
    fileHash: version.fileHash.prefixed,
    reason: version.reason ?? null,
    notes: version.notes ?? null,
    uploadedAt: version.uploadedAt.toISOString(),
    isCurrentVersion: version.isCurrentVersion,
  }
}

/**
 * Map ExtractedData to summary DTO
 */
export function mapExtractedDataToSummary(data: ExtractedData): ExtractedDataSummaryDTO {
  const primaryAmount = data.getPrimaryAmount()

  return {
    confidence: data.confidence,
    confidenceLevel: data.confidenceLevel,
    issuesCount: data.detectedIssues.length,
    hasHighSeverityIssues: data.hasHighSeverityIssues(),
    primaryAmount: primaryAmount
      ? {
          amountInSmallestUnit: primaryAmount.amountInSmallestUnit,
          currency: primaryAmount.currency,
        }
      : null,
    extractedAt: data.extractedAt.toISOString(),
  }
}

/**
 * Map ShareLink entity to full DTO
 */
export function mapShareLinkToDTO(shareLink: ShareLink): ShareLinkDTO {
  const settings = shareLink.settings

  return {
    id: shareLink.id.value,
    documentId: shareLink.documentId,
    token: shareLink.token.value,
    name: shareLink.name,

    expiresAt: settings.access.expiresAt?.toISOString() ?? null,
    maxViews: settings.access.maxViews ?? null,
    requiresEmail: settings.access.requiresEmail,
    requiresPassword: settings.access.requiresPassword,
    allowedDomains: settings.access.allowedDomains,

    showVerificationBadge: settings.display.showVerificationBadge,
    showTrustScore: settings.display.showTrustScore,
    showDocumentDetails: settings.display.showDocumentDetails,

    viewCount: shareLink.viewCount,
    lastAccessedAt: shareLink.lastAccessedAt?.toISOString() ?? null,

    isActive: shareLink.isActive,
    isExpired: shareLink.isExpired,
    revokedAt: shareLink.revokedAt?.toISOString() ?? null,
    revokedBy: shareLink.revokedBy ?? null,

    createdAt: shareLink.createdAt.toISOString(),
    createdBy: shareLink.createdBy,
  }
}

/**
 * Map ShareLink entity to summary DTO
 */
export function mapShareLinkToSummary(shareLink: ShareLink): ShareLinkSummaryDTO {
  return {
    id: shareLink.id.value,
    token: shareLink.token.value,
    name: shareLink.name,
    viewCount: shareLink.viewCount,
    isActive: shareLink.isActive,
    expiresAt: shareLink.settings.access.expiresAt?.toISOString() ?? null,
    createdAt: shareLink.createdAt.toISOString(),
  }
}
