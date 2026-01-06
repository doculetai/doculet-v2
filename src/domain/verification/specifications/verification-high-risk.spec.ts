/**
 * VerificationHighRiskSpec
 *
 * Specification for identifying high-risk verifications that need manual review.
 * High-risk verifications may have fraud signals or low trust scores.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { Verification } from '../aggregates/verification'

/**
 * Risk level threshold configuration
 */
export interface RiskThresholdConfig {
  /**
   * Include verifications with 'high' risk level (default: true)
   */
  includeHighRisk: boolean

  /**
   * Include verifications with 'critical' risk level (default: true)
   */
  includeCriticalRisk: boolean

  /**
   * Include verifications with 'medium' risk level (default: false)
   */
  includeMediumRisk: boolean

  /**
   * Minimum number of fraud signals to match (default: 0)
   */
  minFraudSignals: number

  /**
   * Maximum trust score to match (default: 100 - no limit)
   */
  maxTrustScore: number

  /**
   * Only include pending/in-progress verifications (default: true)
   */
  onlyPending: boolean
}

const DEFAULT_CONFIG: RiskThresholdConfig = {
  includeHighRisk: true,
  includeCriticalRisk: true,
  includeMediumRisk: false,
  minFraudSignals: 0,
  maxTrustScore: 100,
  onlyPending: true,
}

/**
 * Matches high-risk verifications needing manual review
 *
 * A verification is high-risk if:
 * - Its risk level is high or critical
 * - OR it has multiple fraud signals
 * - OR its trust score is below threshold
 */
export class VerificationHighRiskSpec extends CompositeSpecification<Verification> {
  private readonly config: RiskThresholdConfig

  constructor(config: Partial<RiskThresholdConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  isSatisfiedBy(candidate: Verification): boolean {
    // Check if only pending verifications should be included
    if (this.config.onlyPending && candidate.status.isFinal()) {
      return false
    }

    // Check risk level
    const riskLevel = candidate.riskLevel.value
    const matchesRiskLevel = (
      (this.config.includeCriticalRisk && riskLevel === 'critical') ||
      (this.config.includeHighRisk && riskLevel === 'high') ||
      (this.config.includeMediumRisk && riskLevel === 'medium')
    )

    if (matchesRiskLevel) {
      return true
    }

    // Check fraud signals count
    if (this.config.minFraudSignals > 0 &&
        candidate.fraudSignals.length >= this.config.minFraudSignals) {
      return true
    }

    // Check trust score threshold
    if (this.config.maxTrustScore < 100) {
      const trustScore = candidate.trustScore?.value
      if (trustScore !== null && trustScore !== undefined && trustScore <= this.config.maxTrustScore) {
        return true
      }
    }

    return false
  }
}

/**
 * Specification for critical-risk verifications requiring immediate attention
 */
export class VerificationCriticalRiskSpec extends VerificationHighRiskSpec {
  constructor() {
    super({
      includeCriticalRisk: true,
      includeHighRisk: false,
      includeMediumRisk: false,
      onlyPending: false, // Include all critical risk, even completed
    })
  }
}

/**
 * Specification for verifications with fraud signals
 */
export class VerificationWithFraudSignalsSpec extends CompositeSpecification<Verification> {
  /**
   * @param minSignals - Minimum number of fraud signals required (default: 1)
   */
  constructor(private readonly minSignals: number = 1) {
    super()
  }

  isSatisfiedBy(candidate: Verification): boolean {
    return candidate.fraudSignals.length >= this.minSignals
  }
}

/**
 * Specification for verifications with low trust scores
 */
export class VerificationLowTrustScoreSpec extends CompositeSpecification<Verification> {
  /**
   * @param threshold - Maximum trust score to be considered low (default: 50)
   */
  constructor(private readonly threshold: number = 50) {
    super()
  }

  isSatisfiedBy(candidate: Verification): boolean {
    const trustScore = candidate.trustScore?.value
    if (trustScore === null || trustScore === undefined) {
      // No trust score yet - don't match
      return false
    }
    return trustScore <= this.threshold
  }
}

/**
 * Specification for verifications requiring escalation
 * Combines multiple risk factors
 */
export class VerificationRequiresEscalationSpec extends CompositeSpecification<Verification> {
  isSatisfiedBy(candidate: Verification): boolean {
    // Check if manual review is already required
    if (candidate.requiresManualReview()) {
      return true
    }

    // Check for critical risk level
    if (candidate.riskLevel.value === 'critical') {
      return true
    }

    // Check for multiple fraud signals
    if (candidate.fraudSignals.length >= 3) {
      return true
    }

    // Check for very low trust score
    const trustScore = candidate.trustScore?.value
    if (trustScore !== null && trustScore !== undefined && trustScore < 30) {
      return true
    }

    return false
  }
}

/**
 * Specification for low-risk verifications (safe to auto-approve)
 */
export class VerificationLowRiskSpec extends CompositeSpecification<Verification> {
  isSatisfiedBy(candidate: Verification): boolean {
    // Must have completed required steps
    if (!candidate.hasCompletedRequiredSteps()) {
      return false
    }

    // Risk level must be low
    if (candidate.riskLevel.value !== 'low') {
      return false
    }

    // No fraud signals
    if (candidate.fraudSignals.length > 0) {
      return false
    }

    // Trust score must be high (if calculated)
    const trustScore = candidate.trustScore?.value
    if (trustScore !== null && trustScore !== undefined && trustScore < 70) {
      return false
    }

    // Should not require manual review
    if (candidate.requiresManualReview()) {
      return false
    }

    return true
  }
}
