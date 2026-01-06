/**
 * Credit Usage Policy
 *
 * Determines credit consumption rules based on operation type,
 * user tier, and credit balance. Calculates required credits,
 * bonus credits, and whether an operation can proceed.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'

/**
 * User subscription tier for credit usage evaluation
 */
export type UserTier = 'free' | 'basic' | 'pro' | 'enterprise'

/**
 * Operation types that consume credits
 */
export type OperationType =
  | 'verification_ai_only'
  | 'verification_bank_confirmed'
  | 'verification_full'
  | 'document_share'
  | 'bulk_export'
  | 'api_call'
  | 'premium_report'

/**
 * Credit balance information (for policy evaluation)
 */
export interface CreditBalanceInfo {
  /** Available regular credits */
  regularCredits: number
  /** Available bonus credits */
  bonusCredits: number
  /** Credits expiring within 30 days */
  expiringCredits: number
  /** Date of next expiration */
  expirationDate?: Date
}

/**
 * Input context for credit usage evaluation
 */
export interface CreditUsageContext {
  /** Current credit balance */
  creditBalance: CreditBalanceInfo
  /** Type of operation being performed */
  operationType: OperationType
  /** User's subscription tier */
  userTier: UserTier
  /** Number of operations (for bulk operations) */
  quantity: number
  /** Whether user has unlimited plan */
  hasUnlimitedPlan: boolean
  /** Monthly usage count for rate limiting */
  monthlyUsageCount: number
  /** Current date for evaluation */
  currentDate?: Date
  /** Whether this is a priority/rush operation */
  isPriority: boolean
  /** Document value (for high-value document surcharges) */
  documentValue?: number
}

/**
 * Credit usage criterion evaluation
 */
export interface UsageCriterion {
  name: string
  passed: boolean
  required: boolean
  description: string
  actualValue?: number | string | boolean
  requiredValue?: number | string | boolean
}

/**
 * Result of credit usage evaluation
 */
export interface CreditUsageResult {
  /** Total credits required */
  creditsRequired: number
  /** Base credits (before modifiers) */
  baseCredits: number
  /** Bonus credits that will be applied (deducted from bonus balance first) */
  bonusCreditsToUse: number
  /** Regular credits to deduct */
  regularCreditsToDeduct: number
  /** Any discount applied */
  discountPercent: number
  /** Whether the operation can proceed */
  canProceed: boolean
  /** Human-readable reason */
  reason: string
  /** Detailed criteria evaluation */
  criteria: UsageCriterion[]
  /** Credits remaining after operation */
  creditsRemaining: {
    regular: number
    bonus: number
  }
  /** Warnings (e.g., low balance) */
  warnings: string[]
  /** Priority surcharge if applicable */
  prioritySurcharge: number
}

/**
 * Base credit costs per operation type
 */
const OPERATION_CREDITS: Record<OperationType, number> = {
  verification_ai_only: 1,
  verification_bank_confirmed: 3,
  verification_full: 5,
  document_share: 0, // Free
  bulk_export: 2,
  api_call: 0.5,
  premium_report: 10,
}

/**
 * Tier discounts on credit usage
 */
const TIER_DISCOUNTS: Record<UserTier, number> = {
  free: 0,
  basic: 0.05,
  pro: 0.10,
  enterprise: 0.20,
}

/**
 * Monthly free allowances by tier
 */
const MONTHLY_FREE_ALLOWANCES: Record<UserTier, Record<OperationType, number>> = {
  free: {
    verification_ai_only: 2,
    verification_bank_confirmed: 0,
    verification_full: 0,
    document_share: 5,
    bulk_export: 0,
    api_call: 10,
    premium_report: 0,
  },
  basic: {
    verification_ai_only: 5,
    verification_bank_confirmed: 2,
    verification_full: 0,
    document_share: 20,
    bulk_export: 2,
    api_call: 50,
    premium_report: 0,
  },
  pro: {
    verification_ai_only: 15,
    verification_bank_confirmed: 5,
    verification_full: 2,
    document_share: Infinity,
    bulk_export: 5,
    api_call: 200,
    premium_report: 1,
  },
  enterprise: {
    verification_ai_only: Infinity,
    verification_bank_confirmed: Infinity,
    verification_full: 10,
    document_share: Infinity,
    bulk_export: Infinity,
    api_call: Infinity,
    premium_report: 5,
  },
}

/**
 * Priority surcharge percentage
 */
const PRIORITY_SURCHARGE = 0.50 // 50% extra for priority

/**
 * Low balance warning threshold
 */
const LOW_BALANCE_THRESHOLD = 5

/**
 * High value document threshold (NGN)
 */
const HIGH_VALUE_THRESHOLD = 10000000 // 10 million NGN

/**
 * Policy for determining credit usage
 */
export class CreditUsagePolicy {
  /**
   * Evaluate credit usage for an operation
   */
  static evaluate(context: CreditUsageContext): Result<CreditUsageResult, ValidationError> {
    const criteria: UsageCriterion[] = []
    const warnings: string[] = []

    // Check unlimited plan
    if (context.hasUnlimitedPlan) {
      return Result.ok({
        creditsRequired: 0,
        baseCredits: 0,
        bonusCreditsToUse: 0,
        regularCreditsToDeduct: 0,
        discountPercent: 100,
        canProceed: true,
        reason: 'Unlimited plan - no credits required.',
        criteria: [
          {
            name: 'Unlimited Plan',
            passed: true,
            required: false,
            description: 'User has unlimited plan',
            actualValue: true,
            requiredValue: true,
          },
        ],
        creditsRemaining: {
          regular: context.creditBalance.regularCredits,
          bonus: context.creditBalance.bonusCredits,
        },
        warnings: [],
        prioritySurcharge: 0,
      })
    }

    // Calculate base credits
    const baseCreditsPerOperation = OPERATION_CREDITS[context.operationType]
    const baseCredits = baseCreditsPerOperation * context.quantity

    // Check free allowance
    const freeAllowance = MONTHLY_FREE_ALLOWANCES[context.userTier][context.operationType]
    const freeOperationsRemaining = Math.max(0, freeAllowance - context.monthlyUsageCount)
    const operationsCoveredByFree = Math.min(context.quantity, freeOperationsRemaining)
    const operationsToCharge = context.quantity - operationsCoveredByFree

    criteria.push({
      name: 'Free Allowance',
      passed: operationsCoveredByFree > 0 || freeAllowance === 0,
      required: false,
      description: 'Monthly free operations for your tier',
      actualValue: freeOperationsRemaining,
      requiredValue: 0,
    })

    // Calculate credits after free allowance
    let creditsAfterFree = baseCreditsPerOperation * operationsToCharge

    // Apply tier discount
    const tierDiscount = TIER_DISCOUNTS[context.userTier]
    const discountAmount = creditsAfterFree * tierDiscount
    creditsAfterFree = creditsAfterFree - discountAmount

    // Apply priority surcharge
    let prioritySurcharge = 0
    if (context.isPriority && creditsAfterFree > 0) {
      prioritySurcharge = creditsAfterFree * PRIORITY_SURCHARGE
      creditsAfterFree += prioritySurcharge
    }

    // Apply high-value surcharge
    if (context.documentValue && context.documentValue > HIGH_VALUE_THRESHOLD) {
      const highValueSurcharge = creditsAfterFree * 0.25 // 25% extra
      creditsAfterFree += highValueSurcharge
    }

    // Round to nearest 0.5
    const creditsRequired = Math.ceil(creditsAfterFree * 2) / 2

    // Calculate how to use credits (bonus first)
    const totalAvailable = context.creditBalance.regularCredits + context.creditBalance.bonusCredits
    const bonusCreditsToUse = Math.min(context.creditBalance.bonusCredits, creditsRequired)
    const regularCreditsToDeduct = Math.min(
      context.creditBalance.regularCredits,
      creditsRequired - bonusCreditsToUse
    )
    const totalToDeduct = bonusCreditsToUse + regularCreditsToDeduct

    // Check sufficient credits
    const hasSufficientCredits = totalToDeduct >= creditsRequired
    criteria.push({
      name: 'Sufficient Credits',
      passed: hasSufficientCredits,
      required: true,
      description: 'Must have enough credits for operation',
      actualValue: totalAvailable,
      requiredValue: creditsRequired,
    })

    // Add low balance warning
    const remainingAfter = totalAvailable - creditsRequired
    if (remainingAfter < LOW_BALANCE_THRESHOLD && remainingAfter >= 0) {
      warnings.push(`Low credit balance: ${remainingAfter.toFixed(1)} credits remaining after this operation`)
    }

    // Add expiring credits warning
    if (context.creditBalance.expiringCredits > 0 && context.creditBalance.expirationDate) {
      const daysUntilExpiration = Math.ceil(
        (context.creditBalance.expirationDate.getTime() - (context.currentDate ?? new Date()).getTime()) /
          (1000 * 60 * 60 * 24)
      )
      if (daysUntilExpiration <= 7) {
        warnings.push(
          `${context.creditBalance.expiringCredits} credits expiring in ${daysUntilExpiration} day(s)`
        )
      }
    }

    const canProceed = hasSufficientCredits
    const reason = this.generateReason(
      canProceed,
      creditsRequired,
      operationsCoveredByFree,
      tierDiscount,
      context.isPriority
    )

    const discountPercent = tierDiscount * 100 + (operationsCoveredByFree > 0 ? 100 * (operationsCoveredByFree / context.quantity) : 0)

    return Result.ok({
      creditsRequired,
      baseCredits,
      bonusCreditsToUse,
      regularCreditsToDeduct,
      discountPercent: Math.round(discountPercent),
      canProceed,
      reason,
      criteria,
      creditsRemaining: {
        regular: context.creditBalance.regularCredits - regularCreditsToDeduct,
        bonus: context.creditBalance.bonusCredits - bonusCreditsToUse,
      },
      warnings,
      prioritySurcharge,
    })
  }

  /**
   * Get credits required for a verification tier
   */
  static getVerificationCredits(tier: VerificationTierType): number {
    const mapping: Record<VerificationTierType, OperationType> = {
      ai_only: 'verification_ai_only',
      bank_confirmed: 'verification_bank_confirmed',
      full: 'verification_full',
    }
    return OPERATION_CREDITS[mapping[tier]]
  }

  /**
   * Get free allowance for a tier
   */
  static getFreeAllowance(userTier: UserTier, operationType: OperationType): number {
    return MONTHLY_FREE_ALLOWANCES[userTier][operationType]
  }

  /**
   * Check if operation type is free for tier
   */
  static isFreeForTier(userTier: UserTier, operationType: OperationType): boolean {
    return MONTHLY_FREE_ALLOWANCES[userTier][operationType] > 0 ||
      MONTHLY_FREE_ALLOWANCES[userTier][operationType] === Infinity
  }

  /**
   * Get tier discount percentage
   */
  static getTierDiscount(userTier: UserTier): number {
    return TIER_DISCOUNTS[userTier]
  }

  /**
   * Calculate estimated monthly cost based on usage
   */
  static estimateMonthlyUsage(
    userTier: UserTier,
    expectedOperations: Record<OperationType, number>
  ): {
    totalCredits: number
    breakdown: Array<{ operation: OperationType; credits: number; freeUsed: number }>
  } {
    const breakdown: Array<{ operation: OperationType; credits: number; freeUsed: number }> = []
    let totalCredits = 0

    for (const [op, count] of Object.entries(expectedOperations) as [OperationType, number][]) {
      const freeAllowance = MONTHLY_FREE_ALLOWANCES[userTier][op]
      const freeUsed = Math.min(count, freeAllowance === Infinity ? count : freeAllowance)
      const chargedOperations = count - freeUsed
      const baseCredits = chargedOperations * OPERATION_CREDITS[op]
      const afterDiscount = baseCredits * (1 - TIER_DISCOUNTS[userTier])

      breakdown.push({
        operation: op,
        credits: afterDiscount,
        freeUsed,
      })
      totalCredits += afterDiscount
    }

    return {
      totalCredits: Math.ceil(totalCredits * 2) / 2, // Round to nearest 0.5
      breakdown,
    }
  }

  /**
   * Get all operation costs
   */
  static getOperationCosts(): typeof OPERATION_CREDITS {
    return { ...OPERATION_CREDITS }
  }

  /**
   * Get all tier discounts
   */
  static getTierDiscounts(): typeof TIER_DISCOUNTS {
    return { ...TIER_DISCOUNTS }
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    canProceed: boolean,
    creditsRequired: number,
    freeOperations: number,
    tierDiscount: number,
    isPriority: boolean
  ): string {
    if (!canProceed) {
      return `Insufficient credits. ${creditsRequired} credits required.`
    }

    const parts: string[] = []

    if (freeOperations > 0) {
      parts.push(`${freeOperations} operation(s) covered by free allowance`)
    }

    if (creditsRequired > 0) {
      parts.push(`${creditsRequired} credits required`)
    } else if (freeOperations > 0) {
      return 'No credits required - covered by free allowance.'
    }

    if (tierDiscount > 0) {
      parts.push(`${Math.round(tierDiscount * 100)}% tier discount applied`)
    }

    if (isPriority) {
      parts.push('priority surcharge applied')
    }

    return parts.join(', ') + '.'
  }
}
