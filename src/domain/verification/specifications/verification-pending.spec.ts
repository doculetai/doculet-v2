/**
 * VerificationPendingSpec
 *
 * Specification for identifying verifications that are pending or in progress.
 * Useful for tracking workload and finding items requiring attention.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { Verification } from '../aggregates/verification'

/**
 * Configuration for pending verification matching
 */
export interface PendingVerificationConfig {
  /**
   * Include verifications in 'pending' status (default: true)
   */
  includePending: boolean

  /**
   * Include verifications in 'in_progress' status (default: true)
   */
  includeInProgress: boolean

  /**
   * Include verifications that are partially complete (default: true)
   */
  includePartiallyComplete: boolean

  /**
   * Only include verifications of specific tiers (default: all tiers)
   */
  tiers?: ('ai_only' | 'bank_confirmed' | 'full')[]

  /**
   * Only include verifications requiring manual review (default: false)
   */
  onlyRequiringManualReview: boolean
}

const DEFAULT_CONFIG: PendingVerificationConfig = {
  includePending: true,
  includeInProgress: true,
  includePartiallyComplete: true,
  onlyRequiringManualReview: false,
}

/**
 * Matches verifications that are pending completion
 *
 * A verification is pending if:
 * - It is in pending, in_progress, or a partially complete state
 * - It is not in a terminal state (verified, rejected, expired)
 */
export class VerificationPendingSpec extends CompositeSpecification<Verification> {
  private readonly config: PendingVerificationConfig

  constructor(config: Partial<PendingVerificationConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  isSatisfiedBy(candidate: Verification): boolean {
    const status = candidate.status

    // Check if in terminal state
    if (status.isFinal()) {
      return false
    }

    // Check tier filter
    if (this.config.tiers && this.config.tiers.length > 0) {
      if (!this.config.tiers.includes(candidate.tier.value as 'ai_only' | 'bank_confirmed' | 'full')) {
        return false
      }
    }

    // Check manual review filter
    if (this.config.onlyRequiringManualReview && !candidate.requiresManualReview()) {
      return false
    }

    // Check status inclusion
    const statusValue = status.value

    if (this.config.includePending && statusValue === 'pending') {
      return true
    }

    if (this.config.includeInProgress && statusValue === 'in_progress') {
      return true
    }

    if (this.config.includePartiallyComplete) {
      // Check for partially complete statuses
      const partialStatuses = ['ai_complete', 'bank_complete', 'identity_complete']
      if (partialStatuses.includes(statusValue)) {
        return true
      }
    }

    return false
  }
}

/**
 * Specification for verifications just started (pending status)
 */
export class VerificationJustStartedSpec extends VerificationPendingSpec {
  constructor() {
    super({
      includePending: true,
      includeInProgress: false,
      includePartiallyComplete: false,
    })
  }
}

/**
 * Specification for verifications actively being processed
 */
export class VerificationInProgressSpec extends VerificationPendingSpec {
  constructor() {
    super({
      includePending: false,
      includeInProgress: true,
      includePartiallyComplete: true,
    })
  }
}

/**
 * Specification for verifications requiring human review
 */
export class VerificationNeedsHumanReviewSpec extends VerificationPendingSpec {
  constructor() {
    super({
      includePending: true,
      includeInProgress: true,
      includePartiallyComplete: true,
      onlyRequiringManualReview: true,
    })
  }
}

/**
 * Specification for full-tier verifications pending completion
 */
export class FullTierVerificationPendingSpec extends VerificationPendingSpec {
  constructor() {
    super({
      includePending: true,
      includeInProgress: true,
      includePartiallyComplete: true,
      tiers: ['full'],
    })
  }
}
