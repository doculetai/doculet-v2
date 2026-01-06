/**
 * DocumentRequiresVerificationSpec
 *
 * Specification for identifying documents that need to go through verification.
 * This includes new documents, re-uploaded documents, and expired documents.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { Document } from '../aggregates/document'

/**
 * Configuration for verification requirement matching
 */
export interface VerificationRequirementConfig {
  /**
   * Include documents that have been uploaded but not yet processed (default: true)
   */
  includeUploaded: boolean

  /**
   * Include documents that failed verification and were rejected (default: true)
   */
  includeRejected: boolean

  /**
   * Include expired documents that need re-verification (default: true)
   */
  includeExpired: boolean

  /**
   * Only include specific document types (default: all types)
   */
  documentTypes?: string[]

  /**
   * Minimum age in days for documents to be considered (default: 0)
   */
  minAgeDays: number

  /**
   * Maximum age in days for documents to be considered (default: none)
   */
  maxAgeDays?: number
}

const DEFAULT_CONFIG: VerificationRequirementConfig = {
  includeUploaded: true,
  includeRejected: true,
  includeExpired: true,
  minAgeDays: 0,
}

/**
 * Matches documents that require verification
 *
 * A document requires verification if:
 * - It is in 'uploaded' status (newly uploaded, needs processing)
 * - It is in 'rejected' status (previously failed, may need re-verification)
 * - It is in 'expired' status (verification expired)
 * - It is not archived
 */
export class DocumentRequiresVerificationSpec extends CompositeSpecification<Document> {
  private readonly config: VerificationRequirementConfig

  constructor(config: Partial<VerificationRequirementConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  isSatisfiedBy(candidate: Document): boolean {
    const status = candidate.status

    // Never include archived documents
    if (status.isArchived()) {
      return false
    }

    // Check document type filter
    if (this.config.documentTypes && this.config.documentTypes.length > 0) {
      if (!this.config.documentTypes.includes(candidate.documentType.value)) {
        return false
      }
    }

    // Check age constraints
    const documentAge = this.getDocumentAgeDays(candidate)
    if (documentAge < this.config.minAgeDays) {
      return false
    }
    if (this.config.maxAgeDays !== undefined && documentAge > this.config.maxAgeDays) {
      return false
    }

    // Check if document needs verification based on status
    if (this.config.includeUploaded && status.isUploaded()) {
      return true
    }

    if (this.config.includeRejected && status.isRejected()) {
      return true
    }

    if (this.config.includeExpired && status.isExpired()) {
      return true
    }

    return false
  }

  private getDocumentAgeDays(document: Document): number {
    const createdAt = document.auditInfo.createdAt
    const ageMs = Date.now() - createdAt.getTime()
    return ageMs / (1000 * 60 * 60 * 24)
  }
}

/**
 * Specification for newly uploaded documents needing initial verification
 */
export class DocumentNeedsInitialVerificationSpec extends DocumentRequiresVerificationSpec {
  constructor() {
    super({
      includeUploaded: true,
      includeRejected: false,
      includeExpired: false,
    })
  }
}

/**
 * Specification for documents needing re-verification
 */
export class DocumentNeedsReVerificationSpec extends DocumentRequiresVerificationSpec {
  constructor() {
    super({
      includeUploaded: false,
      includeRejected: true,
      includeExpired: true,
    })
  }
}

/**
 * Specification for documents by type requiring verification
 */
export class DocumentTypeRequiresVerificationSpec extends DocumentRequiresVerificationSpec {
  constructor(documentTypes: string[]) {
    super({
      includeUploaded: true,
      includeRejected: true,
      includeExpired: true,
      documentTypes,
    })
  }
}

/**
 * Specification for stale documents that have been waiting for verification
 */
export class DocumentStaleAndUnverifiedSpec extends DocumentRequiresVerificationSpec {
  /**
   * @param staleDays - Number of days after which a document is considered stale
   */
  constructor(staleDays: number = 7) {
    super({
      includeUploaded: true,
      includeRejected: false,
      includeExpired: false,
      minAgeDays: staleDays,
    })
  }
}
