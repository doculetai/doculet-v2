/**
 * Manual Review Required Policy
 *
 * Determines if a verification requires manual review by a human reviewer.
 * This is a critical safety policy that ensures high-risk or ambiguous
 * verifications receive proper human oversight.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'

/**
 * Types of fraud signals for manual review policy
 * (Local type - subset of FraudSignalType in entities/fraud-signal.ts)
 */
export type ManualReviewFraudSignalType =
  | 'document_tampering'
  | 'metadata_manipulation'
  | 'inconsistent_data'
  | 'suspicious_patterns'
  | 'velocity_abuse'
  | 'identity_mismatch'
  | 'duplicate_submission'
  | 'other'

/**
 * Fraud signal details
 */
export interface FraudSignalInfo {
  type: ManualReviewFraudSignalType
  severity: number // 1-4
  description: string
  source: string
}

/**
 * Input context for manual review evaluation
 */
export interface ManualReviewContext {
  /** Calculated trust score */
  trustScore: TrustScore
  /** Current risk level */
  riskLevel: RiskLevelType
  /** Verification tier */
  tier: VerificationTierType
  /** Detected fraud signals */
  fraudSignals: FraudSignalInfo[]
  /** Whether verification steps had conflicting results */
  hasConflictingResults: boolean
  /** Confidence scores from each verification step */
  stepConfidences: Map<string, number>
  /** Document value in NGN (if applicable) */
  documentValue?: number
  /** User's previous manual review outcomes */
  previousManualReviews: {
    total: number
    approved: number
    rejected: number
  }
  /** Whether this is a re-verification of previously rejected document */
  isResubmission: boolean
  /** Number of resubmission attempts */
  resubmissionCount: number
  /** Whether the user account has any flags */
  userAccountFlags: string[]
  /** Time since user registration in days */
  accountAgeDays: number
  /** Whether document contains redacted information */
  hasRedactedContent: boolean
  /** Whether OCR had low confidence */
  ocrConfidenceLow: boolean
}

/**
 * Result of manual review evaluation
 */
export interface ManualReviewResult {
  /** Whether manual review is required */
  requiresManualReview: boolean
  /** Priority level for review queue */
  priority: 'low' | 'medium' | 'high' | 'urgent'
  /** Human-readable explanation */
  reason: string
  /** Triggers that caused manual review requirement */
  triggers: ManualReviewTrigger[]
  /** Specific areas reviewer should focus on */
  reviewFocusAreas: string[]
  /** Estimated review complexity (1-5) */
  complexity: number
  /** Suggested reviewer expertise level */
  requiredExpertiseLevel: 'junior' | 'senior' | 'specialist'
}

/**
 * Trigger that caused manual review requirement
 */
export interface ManualReviewTrigger {
  name: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  description: string
  evidence?: string
}

/**
 * Threshold configuration
 */
const MANUAL_REVIEW_THRESHOLDS = {
  trustScoreBorderline: { min: 50, max: 70 },
  documentValueThreshold: 5_000_000, // 5M NGN
  maxResubmissions: 2,
  newAccountAgeDays: 7,
  stepConfidenceBorderline: 60,
} as const

/**
 * Policy for determining manual review requirements
 */
export class ManualReviewRequiredPolicy {
  /**
   * Evaluate if manual review is required
   */
  static evaluate(context: ManualReviewContext): Result<ManualReviewResult, ValidationError> {
    const triggers: ManualReviewTrigger[] = []
    const reviewFocusAreas: string[] = []

    // Check all triggers
    this.checkRiskLevelTrigger(context, triggers, reviewFocusAreas)
    this.checkFraudSignalTriggers(context, triggers, reviewFocusAreas)
    this.checkTrustScoreTrigger(context, triggers, reviewFocusAreas)
    this.checkConflictingResultsTrigger(context, triggers, reviewFocusAreas)
    this.checkDocumentValueTrigger(context, triggers, reviewFocusAreas)
    this.checkResubmissionTrigger(context, triggers, reviewFocusAreas)
    this.checkAccountFlagsTrigger(context, triggers, reviewFocusAreas)
    this.checkNewAccountTrigger(context, triggers, reviewFocusAreas)
    this.checkRedactedContentTrigger(context, triggers, reviewFocusAreas)
    this.checkLowOCRConfidenceTrigger(context, triggers, reviewFocusAreas)
    this.checkStepConfidenceTriggers(context, triggers, reviewFocusAreas)
    this.checkPreviousReviewHistoryTrigger(context, triggers, reviewFocusAreas)

    const requiresManualReview = triggers.length > 0
    const priority = this.calculatePriority(triggers, context)
    const complexity = this.calculateComplexity(triggers, context)
    const requiredExpertiseLevel = this.determineExpertiseLevel(triggers, complexity)

    const reason = this.generateReason(requiresManualReview, triggers)

    return Result.ok({
      requiresManualReview,
      priority,
      reason,
      triggers,
      reviewFocusAreas: [...new Set(reviewFocusAreas)], // Remove duplicates
      complexity,
      requiredExpertiseLevel,
    })
  }

  /**
   * Check risk level trigger
   */
  private static checkRiskLevelTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (context.riskLevel === 'high' || context.riskLevel === 'critical') {
      triggers.push({
        name: 'High Risk Level',
        severity: context.riskLevel === 'critical' ? 'critical' : 'high',
        description: `Risk level is ${context.riskLevel}, requiring human oversight`,
      })
      focusAreas.push('Overall risk assessment', 'Fraud indicators')
    }
  }

  /**
   * Check fraud signal triggers
   */
  private static checkFraudSignalTriggers(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    for (const signal of context.fraudSignals) {
      let severity: ManualReviewTrigger['severity'] = 'low'
      if (signal.severity >= 4) severity = 'critical'
      else if (signal.severity >= 3) severity = 'high'
      else if (signal.severity >= 2) severity = 'medium'

      triggers.push({
        name: `Fraud Signal: ${signal.type}`,
        severity,
        description: signal.description,
        evidence: `Detected by ${signal.source}`,
      })

      // Add specific focus areas based on signal type
      switch (signal.type) {
        case 'document_tampering':
          focusAreas.push('Document authenticity', 'Image manipulation analysis')
          break
        case 'metadata_manipulation':
          focusAreas.push('Document metadata', 'Creation/modification dates')
          break
        case 'inconsistent_data':
          focusAreas.push('Data consistency across fields', 'Cross-reference verification')
          break
        case 'identity_mismatch':
          focusAreas.push('Identity verification', 'Name/ID matching')
          break
        case 'velocity_abuse':
          focusAreas.push('User activity patterns', 'Submission frequency')
          break
        default:
          focusAreas.push('General document review')
      }
    }
  }

  /**
   * Check trust score trigger
   */
  private static checkTrustScoreTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    const { min, max } = MANUAL_REVIEW_THRESHOLDS.trustScoreBorderline

    if (context.trustScore.value >= min && context.trustScore.value < max) {
      triggers.push({
        name: 'Borderline Trust Score',
        severity: 'medium',
        description: `Trust score ${context.trustScore.value}% is in borderline range (${min}-${max}%)`,
        evidence: `Confidence level: ${context.trustScore.confidenceLevel}`,
      })
      focusAreas.push('Trust score components', 'Verification step results')
    }

    if (context.trustScore.isVeryLowConfidence()) {
      triggers.push({
        name: 'Very Low Trust Score',
        severity: 'high',
        description: `Trust score ${context.trustScore.value}% is very low`,
      })
      focusAreas.push('All verification steps', 'Document authenticity')
    }
  }

  /**
   * Check conflicting results trigger
   */
  private static checkConflictingResultsTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (context.hasConflictingResults) {
      triggers.push({
        name: 'Conflicting Verification Results',
        severity: 'medium',
        description: 'Different verification steps produced conflicting results',
      })
      focusAreas.push('Verification step comparison', 'Data reconciliation')
    }
  }

  /**
   * Check document value trigger
   */
  private static checkDocumentValueTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (
      context.documentValue !== undefined &&
      context.documentValue >= MANUAL_REVIEW_THRESHOLDS.documentValueThreshold
    ) {
      triggers.push({
        name: 'High Document Value',
        severity: 'medium',
        description: `Document value ${context.documentValue.toLocaleString()} NGN exceeds review threshold`,
        evidence: `Threshold: ${MANUAL_REVIEW_THRESHOLDS.documentValueThreshold.toLocaleString()} NGN`,
      })
      focusAreas.push('Financial figures verification', 'Source of funds')
    }
  }

  /**
   * Check resubmission trigger
   */
  private static checkResubmissionTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (context.isResubmission) {
      const severity = context.resubmissionCount >= MANUAL_REVIEW_THRESHOLDS.maxResubmissions
        ? 'high' : 'medium'

      triggers.push({
        name: 'Document Resubmission',
        severity,
        description: `This is resubmission attempt #${context.resubmissionCount}`,
        evidence: context.resubmissionCount >= MANUAL_REVIEW_THRESHOLDS.maxResubmissions
          ? 'Multiple failed attempts'
          : undefined,
      })
      focusAreas.push('Previous rejection reasons', 'Changes from prior submission')
    }
  }

  /**
   * Check account flags trigger
   */
  private static checkAccountFlagsTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (context.userAccountFlags.length > 0) {
      triggers.push({
        name: 'User Account Flags',
        severity: 'high',
        description: `User account has ${context.userAccountFlags.length} flag(s)`,
        evidence: context.userAccountFlags.join(', '),
      })
      focusAreas.push('User account history', 'Previous violations')
    }
  }

  /**
   * Check new account trigger
   */
  private static checkNewAccountTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (context.accountAgeDays <= MANUAL_REVIEW_THRESHOLDS.newAccountAgeDays) {
      triggers.push({
        name: 'New Account',
        severity: 'low',
        description: `Account is only ${context.accountAgeDays} days old`,
      })
      focusAreas.push('Account legitimacy', 'User verification status')
    }
  }

  /**
   * Check redacted content trigger
   */
  private static checkRedactedContentTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (context.hasRedactedContent) {
      triggers.push({
        name: 'Redacted Content Detected',
        severity: 'medium',
        description: 'Document contains redacted or obscured information',
      })
      focusAreas.push('Redacted sections', 'Reason for redaction')
    }
  }

  /**
   * Check low OCR confidence trigger
   */
  private static checkLowOCRConfidenceTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    if (context.ocrConfidenceLow) {
      triggers.push({
        name: 'Low OCR Confidence',
        severity: 'low',
        description: 'OCR extraction had low confidence in some fields',
      })
      focusAreas.push('OCR extracted text', 'Manual data entry comparison')
    }
  }

  /**
   * Check step confidence triggers
   */
  private static checkStepConfidenceTriggers(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    for (const [step, confidence] of context.stepConfidences.entries()) {
      if (confidence < MANUAL_REVIEW_THRESHOLDS.stepConfidenceBorderline) {
        triggers.push({
          name: `Low Confidence: ${step}`,
          severity: 'low',
          description: `Step "${step}" had low confidence: ${confidence}%`,
          evidence: `Threshold: ${MANUAL_REVIEW_THRESHOLDS.stepConfidenceBorderline}%`,
        })
        focusAreas.push(`${step} verification`)
      }
    }
  }

  /**
   * Check previous review history trigger
   */
  private static checkPreviousReviewHistoryTrigger(
    context: ManualReviewContext,
    triggers: ManualReviewTrigger[],
    focusAreas: string[]
  ): void {
    const { total, rejected } = context.previousManualReviews
    if (total > 0) {
      const rejectionRate = rejected / total
      if (rejectionRate >= 0.5 && total >= 2) {
        triggers.push({
          name: 'High Rejection Rate',
          severity: 'high',
          description: `User has ${Math.round(rejectionRate * 100)}% rejection rate from manual reviews`,
          evidence: `${rejected}/${total} documents rejected`,
        })
        focusAreas.push('User verification history', 'Pattern of rejections')
      }
    }
  }

  /**
   * Calculate review priority
   */
  private static calculatePriority(
    triggers: ManualReviewTrigger[],
    context: ManualReviewContext
  ): ManualReviewResult['priority'] {
    const criticalCount = triggers.filter(t => t.severity === 'critical').length
    const highCount = triggers.filter(t => t.severity === 'high').length
    const mediumCount = triggers.filter(t => t.severity === 'medium').length

    if (criticalCount > 0 || context.riskLevel === 'critical') {
      return 'urgent'
    }
    if (highCount >= 2 || context.riskLevel === 'high') {
      return 'high'
    }
    if (highCount >= 1 || mediumCount >= 2) {
      return 'medium'
    }
    return 'low'
  }

  /**
   * Calculate review complexity
   */
  private static calculateComplexity(
    triggers: ManualReviewTrigger[],
    context: ManualReviewContext
  ): number {
    let complexity = 1

    // Add complexity based on triggers
    complexity += Math.min(2, triggers.length / 3)

    // Add complexity for fraud signals
    complexity += Math.min(1, context.fraudSignals.length / 2)

    // Add complexity for conflicting results
    if (context.hasConflictingResults) complexity += 1

    // Add complexity for full tier verification
    if (context.tier === 'full') complexity += 0.5

    return Math.min(5, Math.max(1, Math.round(complexity)))
  }

  /**
   * Determine required expertise level
   */
  private static determineExpertiseLevel(
    triggers: ManualReviewTrigger[],
    complexity: number
  ): ManualReviewResult['requiredExpertiseLevel'] {
    const hasCritical = triggers.some(t => t.severity === 'critical')
    const highCount = triggers.filter(t => t.severity === 'high').length

    if (hasCritical || (highCount >= 2 && complexity >= 4)) {
      return 'specialist'
    }
    if (complexity >= 3 || highCount >= 1) {
      return 'senior'
    }
    return 'junior'
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    requiresManualReview: boolean,
    triggers: ManualReviewTrigger[]
  ): string {
    if (!requiresManualReview) {
      return 'No manual review required - verification meets all automated criteria.'
    }

    if (triggers.length === 1) {
      return `Manual review required: ${triggers[0]?.description}.`
    }

    const criticalTriggers = triggers.filter(t => t.severity === 'critical' || t.severity === 'high')
    if (criticalTriggers.length > 0) {
      return `Manual review required: ${criticalTriggers.length} high-priority issue(s) detected including ${criticalTriggers[0]?.name}.`
    }

    return `Manual review required: ${triggers.length} issue(s) detected requiring human review.`
  }

  /**
   * Get current threshold configuration
   */
  static getThresholds(): typeof MANUAL_REVIEW_THRESHOLDS {
    return { ...MANUAL_REVIEW_THRESHOLDS }
  }
}
