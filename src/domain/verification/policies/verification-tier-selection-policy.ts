/**
 * Verification Tier Selection Policy
 *
 * Determines which verification tier to use based on document type,
 * user history, and risk score. This policy encapsulates the business
 * rules for selecting the appropriate level of verification.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { VerificationTier, type VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

/**
 * Input context for tier selection
 */
export interface TierSelectionContext {
  /** Type of document being verified */
  documentType: DocumentTypeValue
  /** User's historical trust score (if available) */
  userTrustScore?: TrustScore
  /** Number of previous verifications by user */
  previousVerificationCount: number
  /** Number of failed verifications in last 30 days */
  recentFailedVerifications: number
  /** Current risk assessment */
  riskLevel?: RiskLevelType
  /** Whether user is a first-time verifier */
  isFirstTimeUser: boolean
  /** Whether document contains high-value claims (e.g., large amounts) */
  containsHighValueClaims: boolean
  /** User's subscription tier */
  userSubscriptionTier?: 'free' | 'basic' | 'pro' | 'enterprise'
  /** Sponsor-requested minimum tier */
  sponsorRequiredMinimumTier?: VerificationTierType
}

/**
 * Result of tier selection evaluation
 */
export interface TierSelectionResult {
  /** Selected verification tier */
  selectedTier: VerificationTier
  /** Human-readable explanation for the selection */
  reason: string
  /** Factors that contributed to the decision */
  factors: TierSelectionFactor[]
  /** Whether the tier was upgraded from default */
  wasUpgraded: boolean
  /** Original tier before any upgrades */
  originalTier?: VerificationTier
  /** Confidence in this tier selection (0-100) */
  confidence: number
}

/**
 * Factor that contributed to tier selection
 */
export interface TierSelectionFactor {
  name: string
  impact: 'upgrade' | 'downgrade' | 'neutral'
  weight: number
  description: string
}

/**
 * Document type to default tier mapping
 */
const DOCUMENT_TYPE_DEFAULT_TIERS: Record<DocumentTypeValue, VerificationTierType> = {
  bank_statement: 'bank_confirmed',
  proof_of_funds: 'full',
  sponsorship_letter: 'ai_only',
  identity_document: 'full',
  employment_letter: 'ai_only',
  tax_return: 'bank_confirmed',
  scholarship_letter: 'ai_only',
  loan_approval: 'bank_confirmed',
  property_valuation: 'ai_only',
  investment_portfolio: 'bank_confirmed',
  other: 'ai_only',
}

/**
 * Risk level tier requirements
 */
const RISK_LEVEL_MINIMUM_TIERS: Record<RiskLevelType, VerificationTierType> = {
  low: 'ai_only',
  medium: 'bank_confirmed',
  high: 'full',
  critical: 'full',
}

/**
 * Policy for selecting verification tiers
 */
export class VerificationTierSelectionPolicy {
  /**
   * Evaluate the context and determine the appropriate verification tier
   */
  static evaluate(context: TierSelectionContext): Result<TierSelectionResult, ValidationError> {
    const factors: TierSelectionFactor[] = []
    let currentTier = this.getDefaultTierForDocumentType(context.documentType)
    const originalTier = currentTier

    // Factor 1: Document type base tier
    factors.push({
      name: 'Document Type',
      impact: 'neutral',
      weight: 0.3,
      description: `Base tier for ${context.documentType}: ${currentTier.value}`,
    })

    // Factor 2: User trust score
    if (context.userTrustScore) {
      const trustScoreFactor = this.evaluateTrustScoreFactor(context.userTrustScore, currentTier)
      factors.push(trustScoreFactor.factor)
      if (trustScoreFactor.newTier) {
        currentTier = trustScoreFactor.newTier
      }
    }

    // Factor 3: First-time user
    if (context.isFirstTimeUser) {
      factors.push({
        name: 'First-Time User',
        impact: 'upgrade',
        weight: 0.15,
        description: 'First-time users require additional verification',
      })
      currentTier = this.upgradeTier(currentTier)
    }

    // Factor 4: Recent failed verifications
    if (context.recentFailedVerifications > 0) {
      const failureFactor = this.evaluateFailureHistoryFactor(context.recentFailedVerifications)
      factors.push(failureFactor.factor)
      if (failureFactor.upgrade) {
        currentTier = this.upgradeTier(currentTier)
      }
    }

    // Factor 5: Risk level
    if (context.riskLevel) {
      const riskFactor = this.evaluateRiskLevelFactor(context.riskLevel, currentTier)
      factors.push(riskFactor.factor)
      if (riskFactor.newTier) {
        currentTier = riskFactor.newTier
      }
    }

    // Factor 6: High-value claims
    if (context.containsHighValueClaims) {
      factors.push({
        name: 'High-Value Claims',
        impact: 'upgrade',
        weight: 0.2,
        description: 'Documents with high-value claims require full verification',
      })
      currentTier = VerificationTier.FULL
    }

    // Factor 7: Sponsor requirements
    if (context.sponsorRequiredMinimumTier) {
      const sponsorTier = VerificationTier.fromString(context.sponsorRequiredMinimumTier)
      if (sponsorTier.isHigherThan(currentTier)) {
        factors.push({
          name: 'Sponsor Requirement',
          impact: 'upgrade',
          weight: 0.25,
          description: `Sponsor requires minimum tier: ${sponsorTier.name}`,
        })
        currentTier = sponsorTier
      }
    }

    // Factor 8: Subscription tier limits
    if (context.userSubscriptionTier) {
      const subscriptionLimit = this.getSubscriptionTierLimit(context.userSubscriptionTier)
      if (currentTier.isHigherThan(subscriptionLimit)) {
        factors.push({
          name: 'Subscription Limit',
          impact: 'downgrade',
          weight: 0.1,
          description: `User subscription limits access to: ${subscriptionLimit.name}`,
        })
        currentTier = subscriptionLimit
      }
    }

    const wasUpgraded = currentTier.isHigherThan(originalTier)
    const confidence = this.calculateConfidence(factors, context)

    const reason = this.generateReason(currentTier, factors, wasUpgraded)

    return Result.ok({
      selectedTier: currentTier,
      reason,
      factors,
      wasUpgraded,
      originalTier: wasUpgraded ? originalTier : undefined,
      confidence,
    })
  }

  /**
   * Get the default tier for a document type
   */
  private static getDefaultTierForDocumentType(documentType: DocumentTypeValue): VerificationTier {
    const tierType = DOCUMENT_TYPE_DEFAULT_TIERS[documentType] ?? 'ai_only'
    return VerificationTier.fromString(tierType)
  }

  /**
   * Evaluate trust score factor
   */
  private static evaluateTrustScoreFactor(
    trustScore: TrustScore,
    currentTier: VerificationTier
  ): { factor: TierSelectionFactor; newTier?: VerificationTier } {
    if (trustScore.isVeryLowConfidence()) {
      return {
        factor: {
          name: 'Low Trust Score',
          impact: 'upgrade',
          weight: 0.3,
          description: `User trust score ${trustScore.value}% is very low, requiring full verification`,
        },
        newTier: VerificationTier.FULL,
      }
    }

    if (trustScore.isHighConfidence() && currentTier.equals(VerificationTier.FULL)) {
      return {
        factor: {
          name: 'High Trust Score',
          impact: 'downgrade',
          weight: 0.2,
          description: `User trust score ${trustScore.value}% allows reduced verification`,
        },
        newTier: VerificationTier.BANK_CONFIRMED,
      }
    }

    return {
      factor: {
        name: 'Trust Score',
        impact: 'neutral',
        weight: 0.15,
        description: `User trust score ${trustScore.value}% is acceptable`,
      },
    }
  }

  /**
   * Evaluate failure history factor
   */
  private static evaluateFailureHistoryFactor(
    failedCount: number
  ): { factor: TierSelectionFactor; upgrade: boolean } {
    if (failedCount >= 3) {
      return {
        factor: {
          name: 'Verification Failure History',
          impact: 'upgrade',
          weight: 0.25,
          description: `${failedCount} failed verifications in last 30 days requires stricter verification`,
        },
        upgrade: true,
      }
    }

    return {
      factor: {
        name: 'Verification History',
        impact: 'neutral',
        weight: 0.1,
        description: `${failedCount} failed verification(s) in last 30 days`,
      },
      upgrade: false,
    }
  }

  /**
   * Evaluate risk level factor
   */
  private static evaluateRiskLevelFactor(
    riskLevel: RiskLevelType,
    currentTier: VerificationTier
  ): { factor: TierSelectionFactor; newTier?: VerificationTier } {
    const minimumTier = VerificationTier.fromString(RISK_LEVEL_MINIMUM_TIERS[riskLevel])

    if (minimumTier.isHigherThan(currentTier)) {
      return {
        factor: {
          name: 'Risk Level',
          impact: 'upgrade',
          weight: 0.25,
          description: `${riskLevel} risk level requires minimum tier: ${minimumTier.name}`,
        },
        newTier: minimumTier,
      }
    }

    return {
      factor: {
        name: 'Risk Level',
        impact: 'neutral',
        weight: 0.1,
        description: `${riskLevel} risk level is compatible with selected tier`,
      },
    }
  }

  /**
   * Get the maximum tier allowed by subscription
   */
  private static getSubscriptionTierLimit(
    subscription: 'free' | 'basic' | 'pro' | 'enterprise'
  ): VerificationTier {
    switch (subscription) {
      case 'free':
        return VerificationTier.AI_ONLY
      case 'basic':
        return VerificationTier.BANK_CONFIRMED
      case 'pro':
      case 'enterprise':
        return VerificationTier.FULL
      default:
        return VerificationTier.AI_ONLY
    }
  }

  /**
   * Upgrade to next tier level
   */
  private static upgradeTier(tier: VerificationTier): VerificationTier {
    if (tier.equals(VerificationTier.AI_ONLY)) {
      return VerificationTier.BANK_CONFIRMED
    }
    return VerificationTier.FULL
  }

  /**
   * Calculate confidence in the tier selection
   */
  private static calculateConfidence(
    factors: TierSelectionFactor[],
    context: TierSelectionContext
  ): number {
    let confidence = 70 // Base confidence

    // Increase confidence with more data
    if (context.userTrustScore) confidence += 10
    if (context.previousVerificationCount > 5) confidence += 5
    if (context.riskLevel) confidence += 5

    // Decrease confidence with conflicting factors
    const upgrades = factors.filter(f => f.impact === 'upgrade').length
    const downgrades = factors.filter(f => f.impact === 'downgrade').length
    if (upgrades > 0 && downgrades > 0) {
      confidence -= 10
    }

    return Math.min(100, Math.max(0, confidence))
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    tier: VerificationTier,
    factors: TierSelectionFactor[],
    wasUpgraded: boolean
  ): string {
    const upgradeFactors = factors.filter(f => f.impact === 'upgrade')

    if (upgradeFactors.length === 0) {
      return `Selected ${tier.name} tier based on document type requirements.`
    }

    const topFactor = upgradeFactors.sort((a, b) => b.weight - a.weight)[0]

    if (wasUpgraded) {
      return `Upgraded to ${tier.name} tier: ${topFactor?.description ?? 'Additional verification required'}.`
    }

    return `Selected ${tier.name} tier: ${topFactor?.description ?? 'Standard verification applied'}.`
  }
}
