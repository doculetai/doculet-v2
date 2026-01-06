/**
 * DocumentPendingReviewSpec
 *
 * Specification for identifying documents that are awaiting review.
 * Includes documents in various stages that require human attention.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { Document } from '../aggregates/document'

/**
 * Configuration for pending review matching
 */
export interface PendingReviewConfig {
  /**
   * Include documents in 'uploaded' status (default: true)
   */
  includeUploaded: boolean

  /**
   * Include documents in 'processing' status (default: true)
   */
  includeProcessing: boolean

  /**
   * Include documents in 'analyzed' status (default: true)
   */
  includeAnalyzed: boolean

  /**
   * Include rejected documents that may need re-review (default: false)
   */
  includeRejected: boolean

  /**
   * Only include documents with high-severity extraction issues (default: false)
   */
  onlyWithIssues: boolean
}

const DEFAULT_CONFIG: PendingReviewConfig = {
  includeUploaded: true,
  includeProcessing: true,
  includeAnalyzed: true,
  includeRejected: false,
  onlyWithIssues: false,
}

/**
 * Matches documents that are pending review
 *
 * A document is pending review if:
 * - It is in an unverified state (uploaded, processing, or analyzed)
 * - It is not archived
 * - Optionally: it has detected issues requiring attention
 */
export class DocumentPendingReviewSpec extends CompositeSpecification<Document> {
  private readonly config: PendingReviewConfig

  constructor(config: Partial<PendingReviewConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  isSatisfiedBy(candidate: Document): boolean {
    const status = candidate.status

    // Never include archived documents
    if (status.isArchived()) {
      return false
    }

    // Check if document is in a pending status
    const isPendingStatus = (
      (this.config.includeUploaded && status.isUploaded()) ||
      (this.config.includeProcessing && status.isProcessing()) ||
      (this.config.includeAnalyzed && status.isAnalyzed()) ||
      (this.config.includeRejected && status.isRejected())
    )

    if (!isPendingStatus) {
      return false
    }

    // If only including documents with issues, check extracted data
    if (this.config.onlyWithIssues) {
      const extractedData = candidate.extractedData
      if (!extractedData || !extractedData.hasHighSeverityIssues()) {
        return false
      }
    }

    return true
  }
}

/**
 * Specification for documents that are in active processing
 */
export class DocumentInProcessingSpec extends DocumentPendingReviewSpec {
  constructor() {
    super({
      includeUploaded: false,
      includeProcessing: true,
      includeAnalyzed: false,
      includeRejected: false,
    })
  }
}

/**
 * Specification for documents ready for final verification decision
 */
export class DocumentReadyForVerificationSpec extends DocumentPendingReviewSpec {
  constructor() {
    super({
      includeUploaded: false,
      includeProcessing: false,
      includeAnalyzed: true,
      includeRejected: false,
    })
  }
}

/**
 * Specification for documents with issues requiring attention
 */
export class DocumentWithIssuesSpec extends DocumentPendingReviewSpec {
  constructor() {
    super({
      includeUploaded: true,
      includeProcessing: true,
      includeAnalyzed: true,
      includeRejected: true,
      onlyWithIssues: true,
    })
  }
}
