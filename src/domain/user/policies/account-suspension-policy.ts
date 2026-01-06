/**
 * Account Suspension Policy
 *
 * Determines when user accounts should be suspended based on violations,
 * suspicious activity, and other business rules. This policy ensures
 * consistent and fair enforcement of account rules.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Types of violations
 */
export type ViolationType =
  | 'fraud_attempt'
  | 'document_forgery'
  | 'identity_theft'
  | 'payment_fraud'
  | 'terms_violation'
  | 'abuse'
  | 'spam'
  | 'suspicious_activity'
  | 'velocity_abuse'
  | 'multiple_accounts'
  | 'chargebacks'

/**
 * Violation severity
 */
export type ViolationSeverity = 'minor' | 'moderate' | 'severe' | 'critical'

/**
 * Recorded violation
 */
export interface Violation {
  type: ViolationType
  severity: ViolationSeverity
  occurredAt: Date
  description: string
  evidence?: string
  isVerified: boolean
}

/**
 * Input context for suspension evaluation
 */
export interface SuspensionContext {
  /** User ID */
  userId: string
  /** User's recorded violations */
  violations: Violation[]
  /** User's previous suspensions count */
  previousSuspensions: number
  /** Date of last suspension (if any) */
  lastSuspensionDate?: Date
  /** User's account age in days */
  accountAgeDays: number
  /** Whether user has verified identity */
  hasVerifiedIdentity: boolean
  /** User's trust score (0-100) */
  trustScore: number
  /** Number of failed verifications */
  failedVerifications: number
  /** Number of successful verifications */
  successfulVerifications: number
  /** Number of chargebacks */
  chargebackCount: number
  /** Total transaction value in kobo */
  totalTransactionValueKobo: number
  /** Whether user is on watchlist */
  isOnWatchlist: boolean
  /** Current date (for testing) */
  currentDate?: Date
  /** Is admin review */
  isAdminReview: boolean
}

/**
 * Result of suspension evaluation
 */
export interface SuspensionResult {
  /** Whether suspension is recommended */
  shouldSuspend: boolean
  /** Whether permanent ban is recommended */
  shouldPermanentBan: boolean
  /** Recommended suspension duration in days (null for permanent) */
  suspensionDurationDays: number | null
  /** Human-readable explanation */
  reason: string
  /** Risk factors identified */
  riskFactors: SuspensionRiskFactor[]
  /** Mitigating factors */
  mitigatingFactors: string[]
  /** Required actions before unsuspension */
  requiredActions: string[]
  /** Severity level of the recommendation */
  severityLevel: 'warning' | 'temporary' | 'extended' | 'permanent'
  /** Confidence in the decision (0-100) */
  confidence: number
  /** Appeal eligibility */
  canAppeal: boolean
}

/**
 * Risk factor identified
 */
export interface SuspensionRiskFactor {
  name: string
  severity: ViolationSeverity
  weight: number
  description: string
  evidence?: string
}

/**
 * Violation severity weights
 */
const SEVERITY_WEIGHTS: Record<ViolationSeverity, number> = {
  minor: 1,
  moderate: 3,
  severe: 5,
  critical: 10,
}

/**
 * Violation type configurations
 */
const VIOLATION_CONFIGS: Record<ViolationType, { baseSeverity: ViolationSeverity; immediateAction: boolean }> = {
  fraud_attempt: { baseSeverity: 'critical', immediateAction: true },
  document_forgery: { baseSeverity: 'critical', immediateAction: true },
  identity_theft: { baseSeverity: 'critical', immediateAction: true },
  payment_fraud: { baseSeverity: 'critical', immediateAction: true },
  terms_violation: { baseSeverity: 'moderate', immediateAction: false },
  abuse: { baseSeverity: 'moderate', immediateAction: false },
  spam: { baseSeverity: 'minor', immediateAction: false },
  suspicious_activity: { baseSeverity: 'moderate', immediateAction: false },
  velocity_abuse: { baseSeverity: 'moderate', immediateAction: false },
  multiple_accounts: { baseSeverity: 'severe', immediateAction: true },
  chargebacks: { baseSeverity: 'severe', immediateAction: false },
}

/**
 * Suspension duration tiers (in days)
 */
const SUSPENSION_DURATIONS = {
  warning: 0,
  firstOffense: 7,
  secondOffense: 30,
  thirdOffense: 90,
  permanent: null,
} as const

/**
 * Thresholds for suspension
 */
const SUSPENSION_THRESHOLDS = {
  /** Risk score threshold for warning */
  warningThreshold: 5,
  /** Risk score threshold for suspension */
  suspensionThreshold: 10,
  /** Risk score threshold for permanent ban */
  permanentBanThreshold: 25,
  /** Chargeback threshold */
  maxChargebacks: 2,
  /** Failed verification rate threshold */
  failedVerificationRateThreshold: 0.5,
  /** Recent violation window in days */
  recentViolationWindowDays: 90,
} as const

/**
 * Policy for determining account suspension
 */
export class AccountSuspensionPolicy {
  /**
   * Evaluate whether an account should be suspended
   */
  static evaluate(context: SuspensionContext): Result<SuspensionResult, ValidationError> {
    const currentDate = context.currentDate ?? new Date()
    const riskFactors: SuspensionRiskFactor[] = []
    const mitigatingFactors: string[] = []
    const requiredActions: string[] = []

    // Calculate base risk score from violations
    const violationRiskScore = this.calculateViolationRiskScore(context.violations, currentDate)
    if (violationRiskScore.factors.length > 0) {
      riskFactors.push(...violationRiskScore.factors)
    }

    // Check for immediate action violations
    const hasImmediateActionViolation = context.violations.some(
      v => VIOLATION_CONFIGS[v.type].immediateAction && v.isVerified
    )

    // Check chargeback threshold
    if (context.chargebackCount >= SUSPENSION_THRESHOLDS.maxChargebacks) {
      riskFactors.push({
        name: 'Excessive Chargebacks',
        severity: 'severe',
        weight: 5,
        description: `${context.chargebackCount} chargebacks recorded`,
      })
      requiredActions.push('Resolve outstanding chargebacks')
    }

    // Check failed verification rate
    const totalVerifications = context.failedVerifications + context.successfulVerifications
    if (totalVerifications >= 5) {
      const failRate = context.failedVerifications / totalVerifications
      if (failRate >= SUSPENSION_THRESHOLDS.failedVerificationRateThreshold) {
        riskFactors.push({
          name: 'High Failure Rate',
          severity: 'moderate',
          weight: 3,
          description: `${Math.round(failRate * 100)}% verification failure rate`,
        })
      }
    }

    // Check watchlist status
    if (context.isOnWatchlist) {
      riskFactors.push({
        name: 'Watchlist Status',
        severity: 'moderate',
        weight: 2,
        description: 'User is on monitoring watchlist',
      })
    }

    // Check trust score
    if (context.trustScore < 30) {
      riskFactors.push({
        name: 'Low Trust Score',
        severity: 'moderate',
        weight: 2,
        description: `Trust score ${context.trustScore} is critically low`,
      })
    }

    // Identify mitigating factors
    if (context.hasVerifiedIdentity) {
      mitigatingFactors.push('User has verified identity')
    }

    if (context.accountAgeDays > 365) {
      mitigatingFactors.push('Established account (1+ years)')
    }

    if (context.trustScore >= 80) {
      mitigatingFactors.push('High trust score history')
    }

    if (context.successfulVerifications >= 10 && context.failedVerifications === 0) {
      mitigatingFactors.push('Perfect verification track record')
    }

    // Calculate total risk score
    let totalRiskScore = riskFactors.reduce((sum, f) => sum + f.weight * SEVERITY_WEIGHTS[f.severity], 0)

    // Apply mitigation factor (reduce by 20% per mitigating factor, max 40%)
    const mitigationFactor = Math.min(0.4, mitigatingFactors.length * 0.2)
    totalRiskScore = totalRiskScore * (1 - mitigationFactor)

    // Determine suspension recommendation
    const recommendation = this.determineRecommendation(
      totalRiskScore,
      context,
      hasImmediateActionViolation,
      riskFactors
    )

    // Determine required actions
    if (recommendation.shouldSuspend) {
      if (riskFactors.some(f => f.name.includes('Chargeback'))) {
        requiredActions.push('Resolve all pending chargebacks')
      }
      if (riskFactors.some(f => f.name.includes('Verification'))) {
        requiredActions.push('Complete identity re-verification')
      }
      if (!context.hasVerifiedIdentity) {
        requiredActions.push('Complete identity verification')
      }
      requiredActions.push('Acknowledge terms of service')
    }

    const reason = this.generateReason(recommendation, riskFactors, totalRiskScore)
    const confidence = this.calculateConfidence(riskFactors, context)

    return Result.ok({
      shouldSuspend: recommendation.shouldSuspend,
      shouldPermanentBan: recommendation.shouldPermanentBan,
      suspensionDurationDays: recommendation.durationDays,
      reason,
      riskFactors,
      mitigatingFactors,
      requiredActions,
      severityLevel: recommendation.severityLevel,
      confidence,
      canAppeal: !recommendation.shouldPermanentBan && recommendation.severityLevel !== 'permanent',
    })
  }

  /**
   * Calculate risk score from violations
   */
  private static calculateViolationRiskScore(
    violations: Violation[],
    currentDate: Date
  ): { score: number; factors: SuspensionRiskFactor[] } {
    const factors: SuspensionRiskFactor[] = []
    let score = 0

    const windowStart = new Date(currentDate)
    windowStart.setDate(windowStart.getDate() - SUSPENSION_THRESHOLDS.recentViolationWindowDays)

    const recentViolations = violations.filter(v => v.occurredAt >= windowStart)

    for (const violation of recentViolations) {
      const actualSeverity = violation.severity
      const weight = SEVERITY_WEIGHTS[actualSeverity]

      // Verified violations have higher weight
      const verificationMultiplier = violation.isVerified ? 1.5 : 1

      const finalWeight = weight * verificationMultiplier

      factors.push({
        name: `${violation.type.replace(/_/g, ' ')}`,
        severity: actualSeverity,
        weight: finalWeight,
        description: violation.description,
        evidence: violation.evidence,
      })

      score += finalWeight * SEVERITY_WEIGHTS[actualSeverity]
    }

    return { score, factors }
  }

  /**
   * Determine suspension recommendation
   */
  private static determineRecommendation(
    riskScore: number,
    context: SuspensionContext,
    hasImmediateAction: boolean,
    riskFactors: SuspensionRiskFactor[]
  ): {
    shouldSuspend: boolean
    shouldPermanentBan: boolean
    durationDays: number | null
    severityLevel: SuspensionResult['severityLevel']
  } {
    // Immediate permanent ban for critical verified violations
    if (hasImmediateAction) {
      const hasCritical = riskFactors.some(f => f.severity === 'critical')
      if (hasCritical) {
        return {
          shouldSuspend: true,
          shouldPermanentBan: true,
          durationDays: null,
          severityLevel: 'permanent',
        }
      }
    }

    // Check risk thresholds
    if (riskScore >= SUSPENSION_THRESHOLDS.permanentBanThreshold) {
      return {
        shouldSuspend: true,
        shouldPermanentBan: true,
        durationDays: null,
        severityLevel: 'permanent',
      }
    }

    if (riskScore >= SUSPENSION_THRESHOLDS.suspensionThreshold) {
      // Duration based on previous suspensions
      let durationDays: number
      let severityLevel: SuspensionResult['severityLevel']

      if (context.previousSuspensions === 0) {
        durationDays = SUSPENSION_DURATIONS.firstOffense
        severityLevel = 'temporary'
      } else if (context.previousSuspensions === 1) {
        durationDays = SUSPENSION_DURATIONS.secondOffense
        severityLevel = 'extended'
      } else if (context.previousSuspensions === 2) {
        durationDays = SUSPENSION_DURATIONS.thirdOffense
        severityLevel = 'extended'
      } else {
        return {
          shouldSuspend: true,
          shouldPermanentBan: true,
          durationDays: null,
          severityLevel: 'permanent',
        }
      }

      return {
        shouldSuspend: true,
        shouldPermanentBan: false,
        durationDays,
        severityLevel,
      }
    }

    if (riskScore >= SUSPENSION_THRESHOLDS.warningThreshold) {
      return {
        shouldSuspend: false,
        shouldPermanentBan: false,
        durationDays: 0,
        severityLevel: 'warning',
      }
    }

    return {
      shouldSuspend: false,
      shouldPermanentBan: false,
      durationDays: 0,
      severityLevel: 'warning',
    }
  }

  /**
   * Calculate confidence in the decision
   */
  private static calculateConfidence(
    riskFactors: SuspensionRiskFactor[],
    context: SuspensionContext
  ): number {
    let confidence = 60 // Base confidence

    // Higher confidence with verified violations
    const verifiedFactors = riskFactors.filter(
      f => f.evidence !== undefined
    ).length
    confidence += verifiedFactors * 10

    // Higher confidence with more data
    if (context.accountAgeDays > 30) confidence += 5
    if (context.successfulVerifications + context.failedVerifications >= 5) confidence += 5

    // Admin review adds confidence
    if (context.isAdminReview) confidence += 10

    return Math.min(100, Math.max(0, confidence))
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    recommendation: ReturnType<typeof AccountSuspensionPolicy.determineRecommendation>,
    riskFactors: SuspensionRiskFactor[],
    riskScore: number
  ): string {
    if (!recommendation.shouldSuspend && recommendation.severityLevel === 'warning') {
      if (riskFactors.length === 0) {
        return 'No suspension required - account in good standing.'
      }
      return `Warning issued for: ${riskFactors[0]?.name}. Please review account activity.`
    }

    if (recommendation.shouldPermanentBan) {
      const topFactor = riskFactors.sort((a, b) =>
        SEVERITY_WEIGHTS[b.severity] - SEVERITY_WEIGHTS[a.severity]
      )[0]
      return `Permanent suspension recommended due to ${topFactor?.name ?? 'critical violations'} (risk score: ${Math.round(riskScore)}).`
    }

    if (recommendation.shouldSuspend) {
      return `${recommendation.durationDays}-day suspension recommended. Risk score: ${Math.round(riskScore)}. Primary factor: ${riskFactors[0]?.name ?? 'policy violations'}.`
    }

    return 'No action required.'
  }

  /**
   * Get policy thresholds
   */
  static getThresholds(): typeof SUSPENSION_THRESHOLDS {
    return { ...SUSPENSION_THRESHOLDS }
  }
}
