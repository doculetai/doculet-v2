/**
 * Auto-Approval Policy
 *
 * Determines if a verification can be automatically approved without
 * manual review. This policy encapsulates the criteria for auto-approval
 * to ensure consistency and auditability.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { TrustScore, TRUST_THRESHOLDS } from '@/domain/shared/value-objects/trust-score'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'

/**
 * Input context for auto-approval evaluation
 */
export interface AutoApprovalContext {
  /** Calculated trust score for this verification */
  trustScore: TrustScore
  /** Current risk level assessment */
  riskLevel: RiskLevelType
  /** Verification tier used */
  tier: VerificationTierType
  /** Number of fraud signals detected */
  fraudSignalCount: number
  /** Highest severity of fraud signals (1-4) */
  maxFraudSeverity: number
  /** Whether all required verification steps passed */
  allStepsPassed: boolean
  /** User's historical approval rate */
  userApprovalRate?: number
  /** Document value in NGN (if applicable) */
  documentValue?: number
  /** Whether user is verified/trusted */
  isVerifiedUser: boolean
  /** Confidence scores from individual verification steps */
  stepConfidences: number[]
  /** Whether document has been verified before (duplicate check) */
  isPreviouslyVerified: boolean
  /** Time taken for verification in seconds */
  verificationDurationSeconds: number
}

/**
 * Result of auto-approval evaluation
 */
export interface AutoApprovalResult {
  /** Whether auto-approval is recommended */
  canAutoApprove: boolean
  /** Human-readable explanation */
  reason: string
  /** Detailed criteria evaluation */
  criteria: AutoApprovalCriterion[]
  /** Overall confidence in auto-approval decision (0-100) */
  confidence: number
  /** Recommended action if not auto-approved */
  recommendedAction?: 'manual_review' | 'additional_verification' | 'reject'
  /** Risk factors that prevented auto-approval */
  blockingFactors: string[]
}

/**
 * Individual criterion evaluation
 */
export interface AutoApprovalCriterion {
  name: string
  passed: boolean
  required: boolean
  description: string
  actualValue?: string | number
  requiredValue?: string | number
}

/**
 * Configurable thresholds for auto-approval
 */
const AUTO_APPROVAL_THRESHOLDS = {
  minimumTrustScore: TRUST_THRESHOLDS.MEDIUM, // 70
  minimumStepConfidence: 75,
  maximumFraudSignals: 0,
  maximumDocumentValueForAutoApproval: 10_000_000, // 10M NGN
  minimumApprovalRate: 0.8, // 80%
  maximumVerificationDuration: 3600, // 1 hour
  minimumAverageConfidence: 70,
} as const

/**
 * Policy for determining auto-approval eligibility
 */
export class AutoApprovalPolicy {
  /**
   * Evaluate if a verification can be auto-approved
   */
  static evaluate(context: AutoApprovalContext): Result<AutoApprovalResult, ValidationError> {
    const criteria: AutoApprovalCriterion[] = []
    const blockingFactors: string[] = []

    // Criterion 1: Trust Score Minimum
    const trustScorePassed = context.trustScore.value >= AUTO_APPROVAL_THRESHOLDS.minimumTrustScore
    criteria.push({
      name: 'Trust Score Threshold',
      passed: trustScorePassed,
      required: true,
      description: 'Trust score must meet minimum threshold',
      actualValue: context.trustScore.value,
      requiredValue: AUTO_APPROVAL_THRESHOLDS.minimumTrustScore,
    })
    if (!trustScorePassed) {
      blockingFactors.push(`Trust score ${context.trustScore.value}% below threshold of ${AUTO_APPROVAL_THRESHOLDS.minimumTrustScore}%`)
    }

    // Criterion 2: Risk Level Check
    const riskLevelPassed = context.riskLevel === 'low'
    criteria.push({
      name: 'Risk Level',
      passed: riskLevelPassed,
      required: true,
      description: 'Risk level must be low for auto-approval',
      actualValue: context.riskLevel,
      requiredValue: 'low',
    })
    if (!riskLevelPassed) {
      blockingFactors.push(`Risk level ${context.riskLevel} requires manual review`)
    }

    // Criterion 3: No Fraud Signals
    const noFraudSignals = context.fraudSignalCount === 0
    criteria.push({
      name: 'No Fraud Signals',
      passed: noFraudSignals,
      required: true,
      description: 'No fraud signals should be detected',
      actualValue: context.fraudSignalCount,
      requiredValue: 0,
    })
    if (!noFraudSignals) {
      blockingFactors.push(`${context.fraudSignalCount} fraud signal(s) detected`)
    }

    // Criterion 4: All Steps Passed
    criteria.push({
      name: 'All Verification Steps Passed',
      passed: context.allStepsPassed,
      required: true,
      description: 'All required verification steps must pass',
      actualValue: context.allStepsPassed ? 'Yes' : 'No',
      requiredValue: 'Yes',
    })
    if (!context.allStepsPassed) {
      blockingFactors.push('One or more verification steps failed')
    }

    // Criterion 5: Average Step Confidence
    const avgConfidence = context.stepConfidences.length > 0
      ? context.stepConfidences.reduce((a, b) => a + b, 0) / context.stepConfidences.length
      : 0
    const avgConfidencePassed = avgConfidence >= AUTO_APPROVAL_THRESHOLDS.minimumAverageConfidence
    criteria.push({
      name: 'Average Step Confidence',
      passed: avgConfidencePassed,
      required: true,
      description: 'Average confidence across steps must meet threshold',
      actualValue: Math.round(avgConfidence),
      requiredValue: AUTO_APPROVAL_THRESHOLDS.minimumAverageConfidence,
    })
    if (!avgConfidencePassed) {
      blockingFactors.push(`Average confidence ${Math.round(avgConfidence)}% below threshold`)
    }

    // Criterion 6: Document Value (if applicable)
    if (context.documentValue !== undefined) {
      const valuePassed = context.documentValue <= AUTO_APPROVAL_THRESHOLDS.maximumDocumentValueForAutoApproval
      criteria.push({
        name: 'Document Value Limit',
        passed: valuePassed,
        required: false,
        description: 'High-value documents require manual review',
        actualValue: context.documentValue,
        requiredValue: AUTO_APPROVAL_THRESHOLDS.maximumDocumentValueForAutoApproval,
      })
      if (!valuePassed) {
        blockingFactors.push(`Document value ${context.documentValue.toLocaleString()} NGN exceeds auto-approval limit`)
      }
    }

    // Criterion 7: User Approval History (if available)
    if (context.userApprovalRate !== undefined) {
      const historyPassed = context.userApprovalRate >= AUTO_APPROVAL_THRESHOLDS.minimumApprovalRate
      criteria.push({
        name: 'User Approval History',
        passed: historyPassed,
        required: false,
        description: 'User should have good approval history',
        actualValue: `${Math.round(context.userApprovalRate * 100)}%`,
        requiredValue: `${AUTO_APPROVAL_THRESHOLDS.minimumApprovalRate * 100}%`,
      })
      if (!historyPassed) {
        blockingFactors.push(`User approval rate ${Math.round(context.userApprovalRate * 100)}% below threshold`)
      }
    }

    // Criterion 8: Not Previously Verified (duplicate check)
    const notDuplicate = !context.isPreviouslyVerified
    criteria.push({
      name: 'Not Duplicate',
      passed: notDuplicate,
      required: true,
      description: 'Document should not be a duplicate of previously verified document',
      actualValue: context.isPreviouslyVerified ? 'Duplicate' : 'Original',
      requiredValue: 'Original',
    })
    if (!notDuplicate) {
      blockingFactors.push('Document appears to be a duplicate')
    }

    // Criterion 9: Verification Duration (fraud indicator if too fast)
    const durationReasonable = context.verificationDurationSeconds >= 10 &&
      context.verificationDurationSeconds <= AUTO_APPROVAL_THRESHOLDS.maximumVerificationDuration
    criteria.push({
      name: 'Verification Duration',
      passed: durationReasonable,
      required: false,
      description: 'Verification should take reasonable time (not suspiciously fast or slow)',
      actualValue: `${context.verificationDurationSeconds}s`,
      requiredValue: '10-3600s',
    })
    if (!durationReasonable) {
      if (context.verificationDurationSeconds < 10) {
        blockingFactors.push('Verification completed suspiciously fast')
      } else {
        blockingFactors.push('Verification took too long')
      }
    }

    // Calculate overall decision
    const requiredCriteriaPassed = criteria
      .filter(c => c.required)
      .every(c => c.passed)

    const optionalCriteriaScore = criteria
      .filter(c => !c.required)
      .reduce((score, c) => score + (c.passed ? 1 : 0), 0) /
      Math.max(1, criteria.filter(c => !c.required).length)

    const canAutoApprove = requiredCriteriaPassed && optionalCriteriaScore >= 0.5
    const confidence = this.calculateConfidence(criteria, context)

    const recommendedAction = this.determineRecommendedAction(
      canAutoApprove,
      context,
      blockingFactors
    )

    const reason = this.generateReason(canAutoApprove, blockingFactors, criteria)

    return Result.ok({
      canAutoApprove,
      reason,
      criteria,
      confidence,
      recommendedAction: canAutoApprove ? undefined : recommendedAction,
      blockingFactors,
    })
  }

  /**
   * Calculate confidence in the auto-approval decision
   */
  private static calculateConfidence(
    criteria: AutoApprovalCriterion[],
    context: AutoApprovalContext
  ): number {
    let confidence = 50 // Base confidence

    // Add confidence based on criteria results
    const passedRequired = criteria.filter(c => c.required && c.passed).length
    const totalRequired = criteria.filter(c => c.required).length
    confidence += (passedRequired / Math.max(1, totalRequired)) * 30

    // Trust score contribution
    if (context.trustScore.isHighConfidence()) {
      confidence += 15
    } else if (context.trustScore.isMediumConfidence()) {
      confidence += 5
    }

    // Verified user boost
    if (context.isVerifiedUser) {
      confidence += 5
    }

    return Math.min(100, Math.max(0, Math.round(confidence)))
  }

  /**
   * Determine recommended action when auto-approval is denied
   */
  private static determineRecommendedAction(
    canAutoApprove: boolean,
    context: AutoApprovalContext,
    blockingFactors: string[]
  ): 'manual_review' | 'additional_verification' | 'reject' {
    if (canAutoApprove) {
      return 'manual_review' // Shouldn't reach here
    }

    // Reject if fraud signals are severe
    if (context.maxFraudSeverity >= 3 || context.fraudSignalCount >= 3) {
      return 'reject'
    }

    // Reject if trust score is very low
    if (context.trustScore.isVeryLowConfidence()) {
      return 'reject'
    }

    // Request additional verification if some steps are borderline
    if (blockingFactors.some(f => f.includes('confidence') || f.includes('threshold'))) {
      return 'additional_verification'
    }

    // Default to manual review
    return 'manual_review'
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    canAutoApprove: boolean,
    blockingFactors: string[],
    criteria: AutoApprovalCriterion[]
  ): string {
    if (canAutoApprove) {
      const passedCount = criteria.filter(c => c.passed).length
      return `Auto-approval granted: ${passedCount}/${criteria.length} criteria met with no blocking factors.`
    }

    if (blockingFactors.length === 1) {
      return `Auto-approval denied: ${blockingFactors[0]}.`
    }

    if (blockingFactors.length > 1) {
      return `Auto-approval denied due to ${blockingFactors.length} factors: ${blockingFactors.slice(0, 2).join('; ')}.`
    }

    return 'Auto-approval denied: One or more required criteria not met.'
  }

  /**
   * Get current threshold configuration
   */
  static getThresholds(): typeof AUTO_APPROVAL_THRESHOLDS {
    return { ...AUTO_APPROVAL_THRESHOLDS }
  }
}
