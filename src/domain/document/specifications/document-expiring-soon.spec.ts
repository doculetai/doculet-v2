/**
 * DocumentExpiringSoonSpec
 *
 * Specification for identifying documents that are expiring within a specified timeframe.
 * Useful for sending renewal reminders or flagging documents that need attention.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { Document } from '../aggregates/document'

/**
 * Matches documents that are expiring within the specified number of days
 *
 * A document is expiring soon if:
 * - It is in 'verified' status
 * - It has a verification with an expiration date
 * - The expiration date is within N days from the reference date
 */
export class DocumentExpiringSoonSpec extends CompositeSpecification<Document> {
  /**
   * @param days - Number of days to look ahead for expiration
   * @param referenceDate - Reference date for calculating expiration window (default: now)
   */
  constructor(
    private readonly days: number,
    private readonly referenceDate: Date = new Date()
  ) {
    super()
    if (days < 0) {
      throw new Error('Days must be a non-negative number')
    }
  }

  isSatisfiedBy(candidate: Document): boolean {
    // Only verified documents can expire
    if (!candidate.status.isVerified()) {
      return false
    }

    // Must have a verification ID (indicating it has been verified)
    if (!candidate.verificationId) {
      return false
    }

    // Get the expiration date from the audit info
    // Documents typically expire 1 year after verification
    // For this implementation, we'll use the updatedAt + 1 year as a proxy
    // In production, this would typically come from the Verification aggregate
    const auditInfo = candidate.auditInfo
    const verificationDate = auditInfo.updatedAt
    const expirationDate = new Date(verificationDate)
    expirationDate.setFullYear(expirationDate.getFullYear() + 1)

    const cutoffDate = new Date(this.referenceDate.getTime() + this.days * 24 * 60 * 60 * 1000)

    // Expiring soon if expiration date is between now and cutoff
    return expirationDate <= cutoffDate && expirationDate > this.referenceDate
  }

  /**
   * Get the cutoff date for this specification
   */
  getCutoffDate(): Date {
    return new Date(this.referenceDate.getTime() + this.days * 24 * 60 * 60 * 1000)
  }
}

/**
 * Specification for documents expiring in the next 7 days
 */
export class DocumentExpiringNextWeekSpec extends DocumentExpiringSoonSpec {
  constructor() {
    super(7)
  }
}

/**
 * Specification for documents expiring in the next 30 days
 */
export class DocumentExpiringNextMonthSpec extends DocumentExpiringSoonSpec {
  constructor() {
    super(30)
  }
}

/**
 * Specification for documents expiring in the next 90 days
 */
export class DocumentExpiringNextQuarterSpec extends DocumentExpiringSoonSpec {
  constructor() {
    super(90)
  }
}

/**
 * Specification for already expired documents
 */
export class DocumentExpiredSpec extends CompositeSpecification<Document> {
  constructor(referenceDate: Date = new Date()) {
    super()
    // referenceDate parameter kept for API consistency with other specs
    void referenceDate
  }

  isSatisfiedBy(candidate: Document): boolean {
    return candidate.status.isExpired()
  }
}

/**
 * Specification for documents that are either expired or expiring soon
 */
export class DocumentExpiringOrExpiredSpec extends CompositeSpecification<Document> {
  private readonly expiringSoonSpec: DocumentExpiringSoonSpec
  private readonly expiredSpec: DocumentExpiredSpec

  constructor(days: number = 30, referenceDate: Date = new Date()) {
    super()
    this.expiringSoonSpec = new DocumentExpiringSoonSpec(days, referenceDate)
    this.expiredSpec = new DocumentExpiredSpec(referenceDate)
  }

  isSatisfiedBy(candidate: Document): boolean {
    return this.expiringSoonSpec.isSatisfiedBy(candidate) ||
           this.expiredSpec.isSatisfiedBy(candidate)
  }
}
