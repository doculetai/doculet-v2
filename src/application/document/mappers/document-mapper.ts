/**
 * Document Mapper
 *
 * Maps Document aggregate to DocumentDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { Document } from '@/domain/document/aggregates/document'
import type { DocumentVersion } from '@/domain/document/entities/document-version'
import type { ExtractedData } from '@/domain/document/entities/extracted-data'
import type {
  DocumentDTO,
  DocumentVersionDTO,
  ExtractedDataSummaryDTO,
} from '../dto'

/**
 * Maps Document aggregate to full DocumentDTO
 */
export class DocumentMapper extends BaseMapper<Document, DocumentDTO> {
  toDto(document: Document): DocumentDTO {
    const currentVersion = document.currentVersion

    return {
      id: document.id.value,
      userId: document.userId.value,
      documentType: document.documentType.value,
      status: document.status.value,
      name: document.name,
      description: document.description,

      currentVersion: this.mapVersion(currentVersion),

      verificationId: document.verificationId,
      certificateId: document.certificateId,

      extractedData: this.mapOptional(
        document.extractedData,
        (data) => this.mapExtractedData(data)
      ),

      shareLinksCount: document.shareLinks.length,
      activeShareLinksCount: document.activeShareLinks.length,

      createdAt: this.toIsoStringRequired(document.auditInfo.createdAt),
      updatedAt: this.toIsoStringRequired(document.auditInfo.updatedAt),
    }
  }

  /**
   * Map document version to DTO
   */
  mapVersion(version: DocumentVersion): DocumentVersionDTO {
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
   * Map extracted data to summary DTO
   */
  mapExtractedData(data: ExtractedData): ExtractedDataSummaryDTO {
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
   * Map all versions to DTOs
   */
  mapVersions(versions: readonly DocumentVersion[]): DocumentVersionDTO[] {
    return versions.map((v) => this.mapVersion(v))
  }
}

/**
 * Singleton instance for convenience
 */
export const documentMapper = new DocumentMapper()
