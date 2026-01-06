/**
 * Sponsorship Eligibility Policy
 *
 * Determines if a user can sponsor another user based on various
 * eligibility criteria including KYC status, financial standing,
 * and relationship limits.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * KYC verification status
 */
export type KYCStatus = 'pending' | 'submitted' | 'verified' | 'rejected'

/**
 * Sponsor relationship type
 */
export type RelationshipType =
  | 'parent'
  | 'guardian'
  | 'sibling'
  | 'relative'
  | 'employer'
  | 'organization'
  | 'friend'
  | 'other'

/**
 * Input context for sponsorship eligibility evaluation
 */
export interface SponsorshipEligibilityContext {
  /** Potential sponsor's user ID */
  sponsorUserId: string
  /** Student being sponsored user ID */
  studentUserId: string
  /** Sponsor's KYC status */
  sponsorKYCStatus: KYCStatus
  /** Sponsor's identity verification status */
  sponsorIdentityVerified: boolean
  /** Sponsor's account age in days */
  sponsorAccountAgeDays: number
  /** Sponsor's current active sponsorships count */
  currentActiveSponsorships: number
  /** Sponsor's trust score (0-100) */
  sponsorTrustScore: number
  /** Sponsor's subscription tier */
  sponsorSubscriptionTier: 'free' | 'basic' | 'pro' | 'enterprise'
  /** Relationship type between sponsor and student */
  relationshipType: RelationshipType
  /** Whether sponsor has verified bank account */
  hasBankAccountVerified: boolean
  /** Sponsor's total completed sponsorships */
  totalCompletedSponsorships: number
  /** Number of sponsorships declined by students */
  declinedSponsorships: number
  /** Whether student already has a sponsor */
  studentHasExistingSponsor: boolean
  /** Whether sponsor and student are from same country */
  sameCountry: boolean
  /** Sponsor's country */
  sponsorCountry: string
  /** Student's country */
  studentCountry: string
  /** Sponsor's account status */
  sponsorAccountStatus: 'active' | 'suspended' | 'pending' | 'deactivated'
  /** Student's account status */
  studentAccountStatus: 'active' | 'suspended' | 'pending' | 'deactivated'
  /** Current date (for testing) */
  currentDate?: Date
}

/**
 * Result of sponsorship eligibility evaluation
 */
export interface SponsorshipEligibilityResult {
  /** Whether sponsorship is eligible */
  isEligible: boolean
  /** Human-readable explanation */
  reason: string
  /** Eligibility criteria results */
  criteria: EligibilityCriterion[]
  /** Blocking reasons if not eligible */
  blockingReasons: string[]
  /** Warnings (non-blocking issues) */
  warnings: string[]
  /** Required actions to become eligible */
  requiredActions: string[]
  /** Risk level of the sponsorship */
  riskLevel: 'low' | 'medium' | 'high'
  /** Sponsorship limit remaining */
  sponsorshipLimitRemaining: number
  /** Recommended next steps */
  recommendations: string[]
}

/**
 * Individual criterion evaluation
 */
export interface EligibilityCriterion {
  name: string
  passed: boolean
  required: boolean
  description: string
  actualValue?: string | number
  requiredValue?: string | number
}

/**
 * Sponsorship limits by tier
 */
const SPONSORSHIP_LIMITS: Record<string, number> = {
  free: 1,
  basic: 3,
  pro: 10,
  enterprise: 50,
}

/**
 * Eligibility thresholds
 */
const ELIGIBILITY_THRESHOLDS = {
  minimumAccountAgeDays: 7,
  minimumTrustScore: 50,
  maximumDeclinedRatio: 0.5,
  minimumDeclinedForRatioCheck: 3,
} as const

/**
 * High-risk relationship types that require additional verification
 */
const HIGH_RISK_RELATIONSHIPS: RelationshipType[] = ['friend', 'other']

/**
 * Policy for determining sponsorship eligibility
 */
export class SponsorshipEligibilityPolicy {
  /**
   * Evaluate if a user can sponsor another user
   */
  static evaluate(context: SponsorshipEligibilityContext): Result<SponsorshipEligibilityResult, ValidationError> {
    const criteria: EligibilityCriterion[] = []
    const blockingReasons: string[] = []
    const warnings: string[] = []
    const requiredActions: string[] = []

    // Criterion 1: Sponsor account status
    const accountActive = context.sponsorAccountStatus === 'active'
    criteria.push({
      name: 'Sponsor Account Active',
      passed: accountActive,
      required: true,
      description: 'Sponsor account must be active',
      actualValue: context.sponsorAccountStatus,
      requiredValue: 'active',
    })
    if (!accountActive) {
      blockingReasons.push('Sponsor account is not active')
      if (context.sponsorAccountStatus === 'suspended') {
        requiredActions.push('Resolve account suspension')
      } else if (context.sponsorAccountStatus === 'pending') {
        requiredActions.push('Complete account verification')
      }
    }

    // Criterion 2: Student account status
    const studentActive = context.studentAccountStatus === 'active' || context.studentAccountStatus === 'pending'
    criteria.push({
      name: 'Student Account Eligible',
      passed: studentActive,
      required: true,
      description: 'Student account must be active or pending',
      actualValue: context.studentAccountStatus,
      requiredValue: 'active or pending',
    })
    if (!studentActive) {
      blockingReasons.push('Student account is not eligible for sponsorship')
    }

    // Criterion 3: KYC Status
    const kycVerified = context.sponsorKYCStatus === 'verified'
    criteria.push({
      name: 'KYC Verified',
      passed: kycVerified,
      required: true,
      description: 'Sponsor must have verified KYC',
      actualValue: context.sponsorKYCStatus,
      requiredValue: 'verified',
    })
    if (!kycVerified) {
      blockingReasons.push('Sponsor KYC verification incomplete')
      requiredActions.push('Complete KYC verification')
    }

    // Criterion 4: Identity Verified
    criteria.push({
      name: 'Identity Verified',
      passed: context.sponsorIdentityVerified,
      required: true,
      description: 'Sponsor must have verified identity',
      actualValue: context.sponsorIdentityVerified ? 'Yes' : 'No',
      requiredValue: 'Yes',
    })
    if (!context.sponsorIdentityVerified) {
      blockingReasons.push('Sponsor identity not verified')
      requiredActions.push('Verify identity with BVN or NIN')
    }

    // Criterion 5: Account Age
    const accountAgeSufficient = context.sponsorAccountAgeDays >= ELIGIBILITY_THRESHOLDS.minimumAccountAgeDays
    criteria.push({
      name: 'Account Age',
      passed: accountAgeSufficient,
      required: true,
      description: 'Sponsor account must be established',
      actualValue: `${context.sponsorAccountAgeDays} days`,
      requiredValue: `>= ${ELIGIBILITY_THRESHOLDS.minimumAccountAgeDays} days`,
    })
    if (!accountAgeSufficient) {
      blockingReasons.push(`Account must be at least ${ELIGIBILITY_THRESHOLDS.minimumAccountAgeDays} days old`)
    }

    // Criterion 6: Sponsorship Limit
    const sponsorshipLimit = SPONSORSHIP_LIMITS[context.sponsorSubscriptionTier] ?? 1
    const withinLimit = context.currentActiveSponsorships < sponsorshipLimit
    criteria.push({
      name: 'Sponsorship Limit',
      passed: withinLimit,
      required: true,
      description: 'Must not exceed active sponsorship limit',
      actualValue: `${context.currentActiveSponsorships}/${sponsorshipLimit}`,
      requiredValue: `< ${sponsorshipLimit}`,
    })
    if (!withinLimit) {
      blockingReasons.push(`Maximum active sponsorships reached (${sponsorshipLimit})`)
      requiredActions.push('Upgrade subscription for more sponsorship slots')
    }

    // Criterion 7: Trust Score
    const trustScoreSufficient = context.sponsorTrustScore >= ELIGIBILITY_THRESHOLDS.minimumTrustScore
    criteria.push({
      name: 'Trust Score',
      passed: trustScoreSufficient,
      required: true,
      description: 'Sponsor must have sufficient trust score',
      actualValue: context.sponsorTrustScore,
      requiredValue: `>= ${ELIGIBILITY_THRESHOLDS.minimumTrustScore}`,
    })
    if (!trustScoreSufficient) {
      blockingReasons.push(`Trust score ${context.sponsorTrustScore} is below minimum ${ELIGIBILITY_THRESHOLDS.minimumTrustScore}`)
      requiredActions.push('Improve trust score through verified activities')
    }

    // Criterion 8: Bank Account Verified (optional but recommended)
    criteria.push({
      name: 'Bank Account Verified',
      passed: context.hasBankAccountVerified,
      required: false,
      description: 'Verified bank account recommended',
      actualValue: context.hasBankAccountVerified ? 'Yes' : 'No',
      requiredValue: 'Recommended',
    })
    if (!context.hasBankAccountVerified) {
      warnings.push('Verified bank account is recommended for sponsorship')
    }

    // Criterion 9: Student existing sponsor check
    if (context.studentHasExistingSponsor) {
      criteria.push({
        name: 'Student Available',
        passed: false,
        required: false,
        description: 'Student should not have existing sponsor',
        actualValue: 'Has sponsor',
        requiredValue: 'No existing sponsor',
      })
      warnings.push('Student already has an active sponsor - will become secondary sponsor')
    }

    // Criterion 10: Declined sponsorship ratio check
    if (context.totalCompletedSponsorships + context.declinedSponsorships >= ELIGIBILITY_THRESHOLDS.minimumDeclinedForRatioCheck) {
      const total = context.totalCompletedSponsorships + context.declinedSponsorships
      const declinedRatio = context.declinedSponsorships / total
      const ratioAcceptable = declinedRatio < ELIGIBILITY_THRESHOLDS.maximumDeclinedRatio

      criteria.push({
        name: 'Acceptance Rate',
        passed: ratioAcceptable,
        required: false,
        description: 'Sponsorship acceptance rate should be healthy',
        actualValue: `${Math.round((1 - declinedRatio) * 100)}%`,
        requiredValue: `>= ${Math.round((1 - ELIGIBILITY_THRESHOLDS.maximumDeclinedRatio) * 100)}%`,
      })

      if (!ratioAcceptable) {
        warnings.push('High rate of declined sponsorships may indicate issues')
      }
    }

    // Criterion 11: Relationship type risk check
    const isHighRiskRelationship = HIGH_RISK_RELATIONSHIPS.includes(context.relationshipType)
    if (isHighRiskRelationship) {
      criteria.push({
        name: 'Relationship Verification',
        passed: true, // Pass but with warning
        required: false,
        description: 'Relationship type requires additional verification',
        actualValue: context.relationshipType,
        requiredValue: 'Family/Guardian preferred',
      })
      warnings.push(`"${context.relationshipType}" relationship may require additional documentation`)
    }

    // Criterion 12: Cross-border sponsorship
    if (!context.sameCountry) {
      criteria.push({
        name: 'Cross-Border Sponsorship',
        passed: true, // Allow but with warning
        required: false,
        description: 'International sponsorship may have additional requirements',
        actualValue: `${context.sponsorCountry} -> ${context.studentCountry}`,
        requiredValue: 'Same country preferred',
      })
      warnings.push('Cross-border sponsorship may require additional documentation')
    }

    // Calculate eligibility
    const requiredCriteriaPassed = criteria.filter(c => c.required).every(c => c.passed)
    const isEligible = requiredCriteriaPassed

    // Calculate risk level
    const riskLevel = this.calculateRiskLevel(context, criteria, warnings)

    // Calculate remaining limit
    const sponsorshipLimitRemaining = Math.max(0, sponsorshipLimit - context.currentActiveSponsorships)

    // Generate recommendations
    const recommendations = this.generateRecommendations(context, isEligible, warnings)

    const reason = this.generateReason(isEligible, blockingReasons, warnings)

    return Result.ok({
      isEligible,
      reason,
      criteria,
      blockingReasons,
      warnings,
      requiredActions,
      riskLevel,
      sponsorshipLimitRemaining,
      recommendations,
    })
  }

  /**
   * Calculate risk level
   */
  private static calculateRiskLevel(
    context: SponsorshipEligibilityContext,
    criteria: EligibilityCriterion[],
    warnings: string[]
  ): SponsorshipEligibilityResult['riskLevel'] {
    let riskScore = 0

    // High-risk relationship
    if (HIGH_RISK_RELATIONSHIPS.includes(context.relationshipType)) {
      riskScore += 2
    }

    // Cross-border
    if (!context.sameCountry) {
      riskScore += 1
    }

    // Low trust score
    if (context.sponsorTrustScore < 70) {
      riskScore += 1
    }

    // New account
    if (context.sponsorAccountAgeDays < 30) {
      riskScore += 1
    }

    // Warnings
    riskScore += warnings.length * 0.5

    // Failed optional criteria
    const failedOptional = criteria.filter(c => !c.required && !c.passed).length
    riskScore += failedOptional * 0.5

    if (riskScore >= 4) return 'high'
    if (riskScore >= 2) return 'medium'
    return 'low'
  }

  /**
   * Generate recommendations
   */
  private static generateRecommendations(
    context: SponsorshipEligibilityContext,
    isEligible: boolean,
    warnings: string[]
  ): string[] {
    const recommendations: string[] = []

    if (!isEligible) {
      recommendations.push('Complete all required verification steps to become eligible')
    }

    if (!context.hasBankAccountVerified) {
      recommendations.push('Link and verify a bank account for smoother attestations')
    }

    if (context.sponsorTrustScore < 80) {
      recommendations.push('Improve trust score by completing more successful sponsorships')
    }

    const sponsorshipLimit = SPONSORSHIP_LIMITS[context.sponsorSubscriptionTier] ?? 1
    if (context.currentActiveSponsorships >= sponsorshipLimit - 1) {
      recommendations.push('Consider upgrading subscription for additional sponsorship slots')
    }

    if (warnings.length > 0 && isEligible) {
      recommendations.push('Prepare additional documentation for faster approval')
    }

    return recommendations.slice(0, 3)
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    isEligible: boolean,
    blockingReasons: string[],
    warnings: string[]
  ): string {
    if (isEligible) {
      if (warnings.length === 0) {
        return 'Sponsorship is eligible with no concerns.'
      }
      return `Sponsorship is eligible with ${warnings.length} warning(s): ${warnings[0]}.`
    }

    if (blockingReasons.length === 1) {
      return `Sponsorship not eligible: ${blockingReasons[0]}.`
    }

    return `Sponsorship not eligible due to ${blockingReasons.length} issues: ${blockingReasons.slice(0, 2).join('; ')}.`
  }

  /**
   * Get sponsorship limits
   */
  static getSponsorshipLimits(): typeof SPONSORSHIP_LIMITS {
    return { ...SPONSORSHIP_LIMITS }
  }

  /**
   * Get eligibility thresholds
   */
  static getEligibilityThresholds(): typeof ELIGIBILITY_THRESHOLDS {
    return { ...ELIGIBILITY_THRESHOLDS }
  }
}
