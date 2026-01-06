/**
 * VerificationExpiredSpec
 *
 * Specification for identifying verifications that have expired or are about to expire.
 * Expired verifications may need re-verification or cleanup.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { Verification } from '../aggregates/verification'

/**
 * Matches verifications that have expired
 *
 * A verification is expired if:
 * - Its status is 'expired'
 * - OR it was verified but the expiration date has passed
 */
export class VerificationExpiredSpec extends CompositeSpecification<Verification> {
  constructor(private readonly referenceDate: Date = new Date()) {
    super()
  }

  isSatisfiedBy(candidate: Verification): boolean {
    const status = candidate.status

    // Check explicit expired status
    if (status.value === 'expired') {
      return true
    }

    // Check if verified but past expiration date
    if (status.isSuccessful() && candidate.expiresAt) {
      return candidate.expiresAt < this.referenceDate
    }

    return false
  }
}

/**
 * Specification for verifications expiring within a specified number of days
 *
 * A verification is expiring soon if:
 * - It is in 'verified' status
 * - Its expiration date is within N days from the reference date
 * - It has not already expired
 */
export class VerificationExpiringSoonSpec extends CompositeSpecification<Verification> {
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

  isSatisfiedBy(candidate: Verification): boolean {
    const status = candidate.status

    // Must be in verified/successful status
    if (!status.isSuccessful()) {
      return false
    }

    // Must have an expiration date
    const expiresAt = candidate.expiresAt
    if (!expiresAt) {
      return false
    }

    // Must not already be expired
    if (expiresAt < this.referenceDate) {
      return false
    }

    // Check if within the expiration window
    const cutoffDate = new Date(this.referenceDate.getTime() + this.days * 24 * 60 * 60 * 1000)
    return expiresAt <= cutoffDate
  }

  /**
   * Get the cutoff date for this specification
   */
  getCutoffDate(): Date {
    return new Date(this.referenceDate.getTime() + this.days * 24 * 60 * 60 * 1000)
  }
}

/**
 * Specification for verifications expiring in the next 7 days
 */
export class VerificationExpiringNextWeekSpec extends VerificationExpiringSoonSpec {
  constructor() {
    super(7)
  }
}

/**
 * Specification for verifications expiring in the next 30 days
 */
export class VerificationExpiringNextMonthSpec extends VerificationExpiringSoonSpec {
  constructor() {
    super(30)
  }
}

/**
 * Specification for verifications expiring in the next 90 days
 */
export class VerificationExpiringNextQuarterSpec extends VerificationExpiringSoonSpec {
  constructor() {
    super(90)
  }
}

/**
 * Specification for verifications that are either expired or expiring soon
 */
export class VerificationExpiringOrExpiredSpec extends CompositeSpecification<Verification> {
  private readonly expiringSoonSpec: VerificationExpiringSoonSpec
  private readonly expiredSpec: VerificationExpiredSpec

  constructor(days: number = 30, referenceDate: Date = new Date()) {
    super()
    this.expiringSoonSpec = new VerificationExpiringSoonSpec(days, referenceDate)
    this.expiredSpec = new VerificationExpiredSpec(referenceDate)
  }

  isSatisfiedBy(candidate: Verification): boolean {
    return this.expiringSoonSpec.isSatisfiedBy(candidate) ||
           this.expiredSpec.isSatisfiedBy(candidate)
  }
}

/**
 * Specification for valid (not expired) verifications
 */
export class VerificationValidSpec extends CompositeSpecification<Verification> {
  private readonly expiredSpec: VerificationExpiredSpec

  constructor(referenceDate: Date = new Date()) {
    super()
    this.expiredSpec = new VerificationExpiredSpec(referenceDate)
  }

  isSatisfiedBy(candidate: Verification): boolean {
    // Must be successful and not expired
    return candidate.status.isSuccessful() && !this.expiredSpec.isSatisfiedBy(candidate)
  }
}
