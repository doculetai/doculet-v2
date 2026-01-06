/**
 * Verification Eligibility Policy
 *
 * Determines if a document/user is eligible for verification.
 * Evaluates multiple criteria including document type, user status,
 * and verification history.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { DocumentType } from '@/domain/shared/types'

/**
 * User status types for eligibility evaluation
 */
export type UserStatus = 'active' | 'pending' | 'suspended' | 'blocked'

/**
 * Verification history item
 */
export interface VerificationHistoryItem {
  verificationId: string
  documentType: DocumentType
  status: 'verified' | 'rejected' | 'pending' | 'expired'
  completedAt?: Date
  rejectionReason?: string
}

/**
 * Input context for eligibility evaluation
 */
export interface VerificationEligibilityContext {
  /** Type of document to be verified */
  documentType: DocumentType
  /** Current user status */
  userStatus: UserStatus
  /** User's verification history */
  verificationHistory: VerificationHistoryItem[]
  /** Whether user has completed identity verification */
  hasIdentityVerification: boolean
  /** Whether user has linked bank account */
  hasBankAccountLinked: boolean
  /** Number of pending verifications */
  pendingVerificationsCount: number
  /** User account creation date */
  accountCreatedAt: Date
  /** Current date for evaluation */
  currentDate?: Date
  /** Number of rejected verifications in last 30 days */
  recentRejectionCount: number
  /** Whether user has a subscription */
  hasActiveSubscription: boolean
  /** User's current credit balance */
  creditBalance: number
  /** Credits required for this verification */
  creditsRequired: number
  /** Whether user was previously flagged for fraud */
  hasFraudFlag: boolean
  /** User's trust score (0-100) */
  trustScore: number
}

/**
 * Eligibility criterion evaluation
 */
export interface EligibilityCriterion {
  name: string
  passed: boolean
  required: boolean
  description: string
  actualValue?: string | number | boolean
  requiredValue?: string | number | boolean
}

/**
 * Restriction on verification
 */
export interface VerificationRestriction {
  type: 'cooldown' | 'limit' | 'requirement' | 'suspension' | 'balance'
  description: string
  resolution?: string
  expiresAt?: Date
}

/**
 * Result of eligibility evaluation
 */
export interface VerificationEligibilityResult {
  /** Whether user/document is eligible for verification */
  isEligible: boolean
  /** Human-readable reason */
  reason: string
  /** List of restrictions preventing verification */
  restrictions: VerificationRestriction[]
  /** Detailed criteria evaluation */
  criteria: EligibilityCriterion[]
  /** Recommended action if not eligible */
  recommendedAction?: string
  /** Time until eligible (if cooldown) */
  eligibleAt?: Date
}

/**
 * Configuration thresholds
 */
const ELIGIBILITY_THRESHOLDS = {
  /** Maximum pending verifications */
  maxPendingVerifications: 3,
  /** Minimum account age in days */
  minAccountAgeDays: 0,
  /** Maximum rejections in 30 days */
  maxRecentRejections: 5,
  /** Cooldown after rejection in hours */
  rejectionCooldownHours: 24,
  /** Minimum trust score for verification */
  minTrustScore: 20,
  /** Minimum trust score for high-value documents */
  minTrustScoreHighValue: 40,
} as const

/**
 * Document types that require identity verification
 */
const REQUIRES_IDENTITY_VERIFICATION: DocumentType[] = [
  'bank_statement',
  'proof_of_funds',
  'tax_return',
]

/**
 * Document types that require bank linking
 */
const REQUIRES_BANK_LINKING: DocumentType[] = [
  'bank_statement',
]

/**
 * High-value document types requiring higher trust
 */
const HIGH_VALUE_DOCUMENTS: DocumentType[] = [
  'bank_statement',
  'proof_of_funds',
  'tax_return',
]

/**
 * Policy for determining verification eligibility
 */
export class VerificationEligibilityPolicy {
  /**
   * Evaluate eligibility for verification
   */
  static evaluate(context: VerificationEligibilityContext): Result<VerificationEligibilityResult, ValidationError> {
    const currentDate = context.currentDate ?? new Date()
    const criteria: EligibilityCriterion[] = []
    const restrictions: VerificationRestriction[] = []

    // Criterion 1: User Status
    const userStatusPassed = context.userStatus === 'active'
    criteria.push({
      name: 'User Status',
      passed: userStatusPassed,
      required: true,
      description: 'User account must be active',
      actualValue: context.userStatus,
      requiredValue: 'active',
    })
    if (!userStatusPassed) {
      restrictions.push({
        type: 'suspension',
        description: `Account is ${context.userStatus}`,
        resolution: 'Contact support to resolve account status',
      })
    }

    // Criterion 2: Fraud Flag
    const noFraudFlag = !context.hasFraudFlag
    criteria.push({
      name: 'No Fraud Flag',
      passed: noFraudFlag,
      required: true,
      description: 'Account must not be flagged for fraud',
      actualValue: context.hasFraudFlag,
      requiredValue: false,
    })
    if (!noFraudFlag) {
      restrictions.push({
        type: 'suspension',
        description: 'Account has been flagged for suspicious activity',
        resolution: 'Contact support for account review',
      })
    }

    // Criterion 3: Pending Verifications Limit
    const withinPendingLimit = context.pendingVerificationsCount < ELIGIBILITY_THRESHOLDS.maxPendingVerifications
    criteria.push({
      name: 'Pending Verification Limit',
      passed: withinPendingLimit,
      required: true,
      description: 'Must have fewer than maximum pending verifications',
      actualValue: context.pendingVerificationsCount,
      requiredValue: ELIGIBILITY_THRESHOLDS.maxPendingVerifications,
    })
    if (!withinPendingLimit) {
      restrictions.push({
        type: 'limit',
        description: `You have ${context.pendingVerificationsCount} pending verifications`,
        resolution: 'Wait for existing verifications to complete',
      })
    }

    // Criterion 4: Recent Rejection Limit
    const withinRejectionLimit = context.recentRejectionCount < ELIGIBILITY_THRESHOLDS.maxRecentRejections
    criteria.push({
      name: 'Recent Rejection Limit',
      passed: withinRejectionLimit,
      required: true,
      description: 'Must not exceed maximum rejections in 30 days',
      actualValue: context.recentRejectionCount,
      requiredValue: ELIGIBILITY_THRESHOLDS.maxRecentRejections,
    })
    if (!withinRejectionLimit) {
      const cooldownEnds = new Date(currentDate)
      cooldownEnds.setDate(cooldownEnds.getDate() + 30)
      restrictions.push({
        type: 'cooldown',
        description: `Too many rejected verifications (${context.recentRejectionCount})`,
        resolution: 'Wait for cooldown period or contact support',
        expiresAt: cooldownEnds,
      })
    }

    // Criterion 5: Identity Verification (if required)
    const requiresIdentity = REQUIRES_IDENTITY_VERIFICATION.includes(context.documentType)
    if (requiresIdentity) {
      criteria.push({
        name: 'Identity Verification',
        passed: context.hasIdentityVerification,
        required: true,
        description: 'Identity verification required for this document type',
        actualValue: context.hasIdentityVerification,
        requiredValue: true,
      })
      if (!context.hasIdentityVerification) {
        restrictions.push({
          type: 'requirement',
          description: 'Identity verification required',
          resolution: 'Complete identity verification first',
        })
      }
    }

    // Criterion 6: Bank Account Linking (if required)
    const requiresBankLink = REQUIRES_BANK_LINKING.includes(context.documentType)
    if (requiresBankLink) {
      criteria.push({
        name: 'Bank Account Linked',
        passed: context.hasBankAccountLinked,
        required: false, // Optional but recommended
        description: 'Bank account linking recommended for this document type',
        actualValue: context.hasBankAccountLinked,
        requiredValue: true,
      })
    }

    // Criterion 7: Sufficient Credits
    const hasCredits = context.creditBalance >= context.creditsRequired
    criteria.push({
      name: 'Sufficient Credits',
      passed: hasCredits,
      required: true,
      description: 'Must have sufficient credits for verification',
      actualValue: context.creditBalance,
      requiredValue: context.creditsRequired,
    })
    if (!hasCredits) {
      restrictions.push({
        type: 'balance',
        description: `Insufficient credits: ${context.creditBalance}/${context.creditsRequired}`,
        resolution: 'Purchase more credits to continue',
      })
    }

    // Criterion 8: Trust Score
    const isHighValue = HIGH_VALUE_DOCUMENTS.includes(context.documentType)
    const minTrustRequired = isHighValue
      ? ELIGIBILITY_THRESHOLDS.minTrustScoreHighValue
      : ELIGIBILITY_THRESHOLDS.minTrustScore
    const trustScorePassed = context.trustScore >= minTrustRequired
    criteria.push({
      name: 'Trust Score',
      passed: trustScorePassed,
      required: true,
      description: `Trust score must meet minimum threshold${isHighValue ? ' (high-value document)' : ''}`,
      actualValue: context.trustScore,
      requiredValue: minTrustRequired,
    })
    if (!trustScorePassed) {
      restrictions.push({
        type: 'requirement',
        description: `Trust score too low: ${context.trustScore}% (minimum: ${minTrustRequired}%)`,
        resolution: 'Complete more verifications successfully to improve trust score',
      })
    }

    // Calculate overall eligibility
    const requiredCriteriaPassed = criteria
      .filter((c) => c.required)
      .every((c) => c.passed)

    const isEligible = requiredCriteriaPassed
    const reason = this.generateReason(isEligible, restrictions)
    const recommendedAction = this.determineRecommendedAction(restrictions)

    // Calculate when eligible (if cooldown)
    const eligibleAt = restrictions.find((r) => r.expiresAt)?.expiresAt

    return Result.ok({
      isEligible,
      reason,
      restrictions,
      criteria,
      recommendedAction: isEligible ? undefined : recommendedAction,
      eligibleAt,
    })
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(isEligible: boolean, restrictions: VerificationRestriction[]): string {
    if (isEligible) {
      return 'You are eligible to submit this verification.'
    }

    if (restrictions.length === 1) {
      return restrictions[0]?.description ?? 'Not eligible for verification.'
    }

    if (restrictions.length > 1) {
      return `Not eligible for verification: ${restrictions.length} requirements not met.`
    }

    return 'Not eligible for verification.'
  }

  /**
   * Determine recommended action
   */
  private static determineRecommendedAction(restrictions: VerificationRestriction[]): string {
    if (restrictions.length === 0) return 'Submit verification'

    // Priority order: suspension > requirement > balance > limit > cooldown
    const suspension = restrictions.find((r) => r.type === 'suspension')
    if (suspension) return suspension.resolution ?? 'Contact support'

    const requirement = restrictions.find((r) => r.type === 'requirement')
    if (requirement) return requirement.resolution ?? 'Complete required steps'

    const balance = restrictions.find((r) => r.type === 'balance')
    if (balance) return balance.resolution ?? 'Add credits'

    const limit = restrictions.find((r) => r.type === 'limit')
    if (limit) return limit.resolution ?? 'Wait for pending verifications'

    const cooldown = restrictions.find((r) => r.type === 'cooldown')
    if (cooldown) return cooldown.resolution ?? 'Wait for cooldown'

    return 'Contact support for assistance'
  }

  /**
   * Check if a specific document type is eligible for a user
   */
  static canVerifyDocumentType(
    documentType: DocumentType,
    userStatus: UserStatus,
    hasIdentityVerification: boolean
  ): { canVerify: boolean; reason: string } {
    if (userStatus !== 'active') {
      return {
        canVerify: false,
        reason: `Account is ${userStatus}. Only active accounts can verify documents.`,
      }
    }

    const requiresIdentity = REQUIRES_IDENTITY_VERIFICATION.includes(documentType)
    if (requiresIdentity && !hasIdentityVerification) {
      return {
        canVerify: false,
        reason: `Identity verification required for ${documentType} documents.`,
      }
    }

    return {
      canVerify: true,
      reason: `You can verify ${documentType} documents.`,
    }
  }

  /**
   * Get requirements for a document type
   */
  static getDocumentTypeRequirements(documentType: DocumentType): {
    requiresIdentityVerification: boolean
    requiresBankLinking: boolean
    isHighValue: boolean
    minTrustScore: number
  } {
    return {
      requiresIdentityVerification: REQUIRES_IDENTITY_VERIFICATION.includes(documentType),
      requiresBankLinking: REQUIRES_BANK_LINKING.includes(documentType),
      isHighValue: HIGH_VALUE_DOCUMENTS.includes(documentType),
      minTrustScore: HIGH_VALUE_DOCUMENTS.includes(documentType)
        ? ELIGIBILITY_THRESHOLDS.minTrustScoreHighValue
        : ELIGIBILITY_THRESHOLDS.minTrustScore,
    }
  }

  /**
   * Get current threshold configuration
   */
  static getThresholds(): typeof ELIGIBILITY_THRESHOLDS {
    return { ...ELIGIBILITY_THRESHOLDS }
  }
}
