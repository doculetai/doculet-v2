/**
 * Trust Score Calculation Policy
 *
 * Calculates a user's trust score based on their verification history,
 * account behavior, and various trust factors. This score influences
 * verification tier selection and auto-approval decisions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { TrustScore, type TrustFactor } from '@/domain/shared/value-objects/trust-score'

/**
 * Verification outcome
 */
export type VerificationOutcome = 'approved' | 'rejected' | 'expired' | 'cancelled'

/**
 * Historical verification record
 */
export interface VerificationRecord {
  id: string
  outcome: VerificationOutcome
  trustScoreAtTime: number
  completedAt: Date
  tier: 'ai_only' | 'bank_confirmed' | 'full'
  hadFraudSignals: boolean
  wasManuallyReviewed: boolean
}

/**
 * Input context for trust score calculation
 */
export interface TrustScoreContext {
  /** User ID */
  userId: string
  /** User's verification history */
  verificationHistory: VerificationRecord[]
  /** Account age in days */
  accountAgeDays: number
  /** Whether user has verified identity (BVN/NIN) */
  hasVerifiedIdentity: boolean
  /** Whether user has verified email */
  hasVerifiedEmail: boolean
  /** Whether user has verified phone */
  hasVerifiedPhone: boolean
  /** Whether user has 2FA enabled */
  has2FAEnabled: boolean
  /** Whether user has linked bank account */
  hasLinkedBankAccount: boolean
  /** Number of active sponsorships (as sponsor) */
  activeSponsorships: number
  /** User's subscription tier */
  subscriptionTier: 'free' | 'basic' | 'pro' | 'enterprise'
  /** Number of chargebacks */
  chargebackCount: number
  /** Number of successful referrals */
  successfulReferrals: number
  /** Current date (for testing) */
  currentDate?: Date
  /** Previous trust score (if any) */
  previousTrustScore?: number
  /** Days since last activity */
  daysSinceLastActivity: number
}

/**
 * Result of trust score calculation
 */
export interface TrustScoreResult {
  /** Calculated trust score (0-100) */
  score: number
  /** Trust score value object */
  trustScore: TrustScore
  /** Confidence level */
  confidenceLevel: 'high' | 'medium' | 'low' | 'very_low'
  /** Factors that contributed to the score */
  factors: TrustScoreFactor[]
  /** Human-readable explanation */
  reason: string
  /** Score change from previous (if available) */
  changeFromPrevious?: number
  /** Recommendations to improve score */
  improvementRecommendations: string[]
  /** Risk indicators */
  riskIndicators: string[]
  /** Score breakdown by category */
  categoryScores: CategoryScore[]
}

/**
 * Trust score factor
 */
export interface TrustScoreFactor {
  name: string
  category: 'verification' | 'account' | 'behavior' | 'engagement'
  weight: number
  score: number
  maxScore: number
  impact: 'positive' | 'negative' | 'neutral'
  description: string
}

/**
 * Category score breakdown
 */
export interface CategoryScore {
  category: string
  score: number
  maxScore: number
  percentage: number
}

/**
 * Factor weights configuration
 */
const FACTOR_WEIGHTS = {
  // Verification History (40% total)
  verificationApprovalRate: 0.20,
  verificationVolume: 0.10,
  noFraudSignals: 0.10,

  // Account Security (25% total)
  identityVerified: 0.10,
  emailVerified: 0.03,
  phoneVerified: 0.03,
  twoFactorEnabled: 0.05,
  bankAccountLinked: 0.04,

  // Account Standing (20% total)
  accountAge: 0.08,
  noChargebacks: 0.07,
  subscriptionTier: 0.05,

  // Engagement (15% total)
  sponsorships: 0.05,
  referrals: 0.05,
  activityRecency: 0.05,
} as const

/**
 * Policy for calculating trust scores
 */
export class TrustScoreCalculationPolicy {
  /**
   * Calculate trust score for a user
   */
  static calculate(context: TrustScoreContext): Result<TrustScoreResult, ValidationError> {
    const currentDate = context.currentDate ?? new Date()
    const factors: TrustScoreFactor[] = []
    const improvementRecommendations: string[] = []
    const riskIndicators: string[] = []

    // Calculate verification history factors
    this.calculateVerificationFactors(context, factors, improvementRecommendations, riskIndicators)

    // Calculate account security factors
    this.calculateAccountSecurityFactors(context, factors, improvementRecommendations)

    // Calculate account standing factors
    this.calculateAccountStandingFactors(context, currentDate, factors, improvementRecommendations, riskIndicators)

    // Calculate engagement factors
    this.calculateEngagementFactors(context, factors, improvementRecommendations)

    // Calculate weighted score
    const trustFactors: TrustFactor[] = factors.map(f => ({
      name: f.name,
      weight: f.weight,
      score: f.score,
      maxScore: f.maxScore,
    }))

    const trustScore = TrustScore.calculate(trustFactors)

    // Calculate category scores
    const categoryScores = this.calculateCategoryScores(factors)

    // Calculate change from previous
    const changeFromPrevious = context.previousTrustScore !== undefined
      ? trustScore.value - context.previousTrustScore
      : undefined

    const reason = this.generateReason(trustScore, factors, changeFromPrevious)

    return Result.ok({
      score: trustScore.value,
      trustScore,
      confidenceLevel: trustScore.confidenceLevel,
      factors,
      reason,
      changeFromPrevious,
      improvementRecommendations,
      riskIndicators,
      categoryScores,
    })
  }

  /**
   * Calculate verification history factors
   */
  private static calculateVerificationFactors(
    context: TrustScoreContext,
    factors: TrustScoreFactor[],
    recommendations: string[],
    risks: string[]
  ): void {
    const { verificationHistory } = context

    // Approval rate factor
    if (verificationHistory.length > 0) {
      const approved = verificationHistory.filter(v => v.outcome === 'approved').length
      const total = verificationHistory.length
      const approvalRate = approved / total
      const score = Math.round(approvalRate * 100)

      factors.push({
        name: 'Verification Approval Rate',
        category: 'verification',
        weight: FACTOR_WEIGHTS.verificationApprovalRate,
        score,
        maxScore: 100,
        impact: score >= 80 ? 'positive' : score >= 50 ? 'neutral' : 'negative',
        description: `${Math.round(approvalRate * 100)}% approval rate (${approved}/${total})`,
      })

      if (approvalRate < 0.8) {
        recommendations.push('Improve document quality to increase approval rate')
      }
      if (approvalRate < 0.5) {
        risks.push('Low verification approval rate')
      }
    } else {
      factors.push({
        name: 'Verification Approval Rate',
        category: 'verification',
        weight: FACTOR_WEIGHTS.verificationApprovalRate,
        score: 50, // Neutral for new users
        maxScore: 100,
        impact: 'neutral',
        description: 'No verification history yet',
      })
      recommendations.push('Complete your first verification to build trust history')
    }

    // Verification volume factor
    const verificationCount = verificationHistory.length
    const volumeScore = Math.min(100, verificationCount * 10) // Max at 10 verifications
    factors.push({
      name: 'Verification Volume',
      category: 'verification',
      weight: FACTOR_WEIGHTS.verificationVolume,
      score: volumeScore,
      maxScore: 100,
      impact: volumeScore >= 50 ? 'positive' : 'neutral',
      description: `${verificationCount} verification(s) completed`,
    })

    // No fraud signals factor
    const verificationsWithFraud = verificationHistory.filter(v => v.hadFraudSignals).length
    const noFraudScore = verificationHistory.length > 0
      ? Math.round((1 - verificationsWithFraud / verificationHistory.length) * 100)
      : 100

    factors.push({
      name: 'Clean Verification History',
      category: 'verification',
      weight: FACTOR_WEIGHTS.noFraudSignals,
      score: noFraudScore,
      maxScore: 100,
      impact: noFraudScore >= 90 ? 'positive' : noFraudScore >= 70 ? 'neutral' : 'negative',
      description: verificationsWithFraud === 0
        ? 'No fraud signals detected'
        : `${verificationsWithFraud} verification(s) had fraud signals`,
    })

    if (verificationsWithFraud > 0) {
      risks.push(`${verificationsWithFraud} verification(s) flagged for fraud signals`)
    }
  }

  /**
   * Calculate account security factors
   */
  private static calculateAccountSecurityFactors(
    context: TrustScoreContext,
    factors: TrustScoreFactor[],
    recommendations: string[]
  ): void {
    // Identity verification
    factors.push({
      name: 'Identity Verified',
      category: 'account',
      weight: FACTOR_WEIGHTS.identityVerified,
      score: context.hasVerifiedIdentity ? 100 : 0,
      maxScore: 100,
      impact: context.hasVerifiedIdentity ? 'positive' : 'negative',
      description: context.hasVerifiedIdentity ? 'BVN/NIN verified' : 'Identity not verified',
    })
    if (!context.hasVerifiedIdentity) {
      recommendations.push('Verify your identity with BVN or NIN')
    }

    // Email verification
    factors.push({
      name: 'Email Verified',
      category: 'account',
      weight: FACTOR_WEIGHTS.emailVerified,
      score: context.hasVerifiedEmail ? 100 : 0,
      maxScore: 100,
      impact: context.hasVerifiedEmail ? 'positive' : 'negative',
      description: context.hasVerifiedEmail ? 'Email verified' : 'Email not verified',
    })
    if (!context.hasVerifiedEmail) {
      recommendations.push('Verify your email address')
    }

    // Phone verification
    factors.push({
      name: 'Phone Verified',
      category: 'account',
      weight: FACTOR_WEIGHTS.phoneVerified,
      score: context.hasVerifiedPhone ? 100 : 0,
      maxScore: 100,
      impact: context.hasVerifiedPhone ? 'positive' : 'neutral',
      description: context.hasVerifiedPhone ? 'Phone verified' : 'Phone not verified',
    })
    if (!context.hasVerifiedPhone) {
      recommendations.push('Verify your phone number')
    }

    // 2FA enabled
    factors.push({
      name: 'Two-Factor Authentication',
      category: 'account',
      weight: FACTOR_WEIGHTS.twoFactorEnabled,
      score: context.has2FAEnabled ? 100 : 0,
      maxScore: 100,
      impact: context.has2FAEnabled ? 'positive' : 'neutral',
      description: context.has2FAEnabled ? '2FA enabled' : '2FA not enabled',
    })
    if (!context.has2FAEnabled) {
      recommendations.push('Enable two-factor authentication for better security')
    }

    // Bank account linked
    factors.push({
      name: 'Bank Account Linked',
      category: 'account',
      weight: FACTOR_WEIGHTS.bankAccountLinked,
      score: context.hasLinkedBankAccount ? 100 : 0,
      maxScore: 100,
      impact: context.hasLinkedBankAccount ? 'positive' : 'neutral',
      description: context.hasLinkedBankAccount ? 'Bank account linked' : 'No bank account linked',
    })
    if (!context.hasLinkedBankAccount) {
      recommendations.push('Link a bank account for faster verifications')
    }
  }

  /**
   * Calculate account standing factors
   */
  private static calculateAccountStandingFactors(
    context: TrustScoreContext,
    _currentDate: Date,
    factors: TrustScoreFactor[],
    recommendations: string[],
    risks: string[]
  ): void {
    // Account age (max score at 365 days)
    const ageScore = Math.min(100, Math.round((context.accountAgeDays / 365) * 100))
    factors.push({
      name: 'Account Age',
      category: 'behavior',
      weight: FACTOR_WEIGHTS.accountAge,
      score: ageScore,
      maxScore: 100,
      impact: ageScore >= 50 ? 'positive' : 'neutral',
      description: `Account is ${context.accountAgeDays} days old`,
    })

    // No chargebacks
    const chargebackScore = context.chargebackCount === 0 ? 100 : Math.max(0, 100 - context.chargebackCount * 50)
    factors.push({
      name: 'No Chargebacks',
      category: 'behavior',
      weight: FACTOR_WEIGHTS.noChargebacks,
      score: chargebackScore,
      maxScore: 100,
      impact: context.chargebackCount === 0 ? 'positive' : 'negative',
      description: context.chargebackCount === 0
        ? 'No chargebacks'
        : `${context.chargebackCount} chargeback(s)`,
    })
    if (context.chargebackCount > 0) {
      risks.push(`${context.chargebackCount} chargeback(s) on record`)
    }

    // Subscription tier
    const tierScores: Record<string, number> = {
      free: 25,
      basic: 50,
      pro: 75,
      enterprise: 100,
    }
    factors.push({
      name: 'Subscription Tier',
      category: 'behavior',
      weight: FACTOR_WEIGHTS.subscriptionTier,
      score: tierScores[context.subscriptionTier] ?? 25,
      maxScore: 100,
      impact: context.subscriptionTier !== 'free' ? 'positive' : 'neutral',
      description: `${context.subscriptionTier} plan subscriber`,
    })
    if (context.subscriptionTier === 'free') {
      recommendations.push('Upgrade your subscription for better trust score')
    }
  }

  /**
   * Calculate engagement factors
   */
  private static calculateEngagementFactors(
    context: TrustScoreContext,
    factors: TrustScoreFactor[],
    recommendations: string[]
  ): void {
    // Sponsorships
    const sponsorshipScore = Math.min(100, context.activeSponsorships * 25)
    factors.push({
      name: 'Active Sponsorships',
      category: 'engagement',
      weight: FACTOR_WEIGHTS.sponsorships,
      score: sponsorshipScore,
      maxScore: 100,
      impact: sponsorshipScore > 0 ? 'positive' : 'neutral',
      description: `${context.activeSponsorships} active sponsorship(s)`,
    })

    // Referrals
    const referralScore = Math.min(100, context.successfulReferrals * 20)
    factors.push({
      name: 'Successful Referrals',
      category: 'engagement',
      weight: FACTOR_WEIGHTS.referrals,
      score: referralScore,
      maxScore: 100,
      impact: referralScore > 0 ? 'positive' : 'neutral',
      description: `${context.successfulReferrals} successful referral(s)`,
    })
    if (context.successfulReferrals === 0) {
      recommendations.push('Refer friends to earn bonus credits and improve trust score')
    }

    // Activity recency
    const activityScore = context.daysSinceLastActivity <= 7 ? 100
      : context.daysSinceLastActivity <= 30 ? 75
      : context.daysSinceLastActivity <= 90 ? 50
      : 25
    factors.push({
      name: 'Recent Activity',
      category: 'engagement',
      weight: FACTOR_WEIGHTS.activityRecency,
      score: activityScore,
      maxScore: 100,
      impact: activityScore >= 75 ? 'positive' : activityScore >= 50 ? 'neutral' : 'negative',
      description: context.daysSinceLastActivity <= 7
        ? 'Active in the last week'
        : `${context.daysSinceLastActivity} days since last activity`,
    })
  }

  /**
   * Calculate category scores
   */
  private static calculateCategoryScores(factors: TrustScoreFactor[]): CategoryScore[] {
    const categories = ['verification', 'account', 'behavior', 'engagement']

    return categories.map(category => {
      const categoryFactors = factors.filter(f => f.category === category)
      const totalWeight = categoryFactors.reduce((sum, f) => sum + f.weight, 0)
      const weightedScore = categoryFactors.reduce(
        (sum, f) => sum + (f.score / f.maxScore) * f.weight,
        0
      )
      const score = totalWeight > 0 ? (weightedScore / totalWeight) * 100 : 0

      return {
        category: category.charAt(0).toUpperCase() + category.slice(1),
        score: Math.round(score),
        maxScore: 100,
        percentage: Math.round(score),
      }
    })
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    trustScore: TrustScore,
    factors: TrustScoreFactor[],
    changeFromPrevious?: number
  ): string {
    const positiveFactors = factors.filter(f => f.impact === 'positive')
    const negativeFactors = factors.filter(f => f.impact === 'negative')

    let reason = `Trust score: ${trustScore.value}% (${trustScore.confidenceLevel} confidence).`

    if (positiveFactors.length > 0) {
      reason += ` Strengths: ${positiveFactors.slice(0, 2).map(f => f.name).join(', ')}.`
    }

    if (negativeFactors.length > 0) {
      reason += ` Areas to improve: ${negativeFactors.slice(0, 2).map(f => f.name).join(', ')}.`
    }

    if (changeFromPrevious !== undefined) {
      if (changeFromPrevious > 0) {
        reason += ` Score increased by ${changeFromPrevious.toFixed(1)} points.`
      } else if (changeFromPrevious < 0) {
        reason += ` Score decreased by ${Math.abs(changeFromPrevious).toFixed(1)} points.`
      }
    }

    return reason
  }

  /**
   * Get factor weights
   */
  static getFactorWeights(): typeof FACTOR_WEIGHTS {
    return { ...FACTOR_WEIGHTS }
  }
}
