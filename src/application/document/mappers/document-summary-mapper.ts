/**
 * Document Summary Mapper
 *
 * Maps Document aggregate to DocumentSummaryDTO for list views.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { Document } from '@/domain/document/aggregates/document'
import type { DocumentSummaryDTO, DocumentStatusDTO } from '../dto'

/**
 * Maps Document aggregate to summary DTO for list views
 */
export class DocumentSummaryMapper extends BaseMapper<Document, DocumentSummaryDTO> {
  toDto(document: Document): DocumentSummaryDTO {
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
      createdAt: this.toIsoStringRequired(document.auditInfo.createdAt),
    }
  }

  /**
   * Map to status DTO (quick status check)
   */
  toStatusDto(document: Document): DocumentStatusDTO {
    const status = document.status

    return {
      documentId: document.id.value,
      status: status.value,
      isVerified: status.isVerified(),
      isRejected: status.isRejected(),
      isPending: status.isPending() || status.isProcessing(),
      verificationId: document.verificationId,
      certificateId: document.certificateId,
      updatedAt: this.toIsoStringRequired(document.auditInfo.updatedAt),
    }
  }
}

/**
 * Singleton instance for convenience
 */
export const documentSummaryMapper = new DocumentSummaryMapper()
