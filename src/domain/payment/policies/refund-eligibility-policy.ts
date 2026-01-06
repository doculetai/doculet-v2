/**
 * Refund Eligibility Policy
 *
 * Determines if a payment is eligible for a refund based on business rules
 * including time limits, transaction status, and usage conditions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Transaction status types for refund eligibility
 * (Local type - distinct from TransactionStatusType in value-objects)
 */
export type RefundTransactionStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'partially_refunded'

/**
 * Payment method types for refund eligibility
 * (Local type - distinct from PaymentMethod in aggregates/payment.ts)
 */
export type RefundPaymentMethod = 'card' | 'bank_transfer' | 'ussd' | 'credits' | 'promo_code'

/**
 * Input context for refund eligibility evaluation
 */
export interface RefundEligibilityContext {
  /** Transaction ID */
  transactionId: string
  /** Current transaction status */
  transactionStatus: RefundTransactionStatus
  /** Payment method used */
  paymentMethod: RefundPaymentMethod
  /** Transaction amount in kobo */
  amountKobo: number
  /** Transaction completion date */
  completedAt: Date
  /** Current date (for testing purposes) */
  currentDate?: Date
  /** Whether credits from this transaction have been used */
  creditsUsed: number
  /** Total credits purchased in this transaction */
  creditsPurchased: number
  /** Whether this is a subscription payment */
  isSubscriptionPayment: boolean
  /** Subscription billing cycle start (if applicable) */
  subscriptionCycleStart?: Date
  /** Number of previous refunds by user */
  userPreviousRefunds: number
  /** User's total transaction count */
  userTotalTransactions: number
  /** Whether user is flagged for refund abuse */
  isRefundAbuseFlagged: boolean
  /** Reason for refund request */
  refundReason?: string
  /** Whether refund is admin-initiated */
  isAdminInitiated: boolean
}

/**
 * Result of refund eligibility evaluation
 */
export interface RefundEligibilityResult {
  /** Whether refund is eligible */
  isEligible: boolean
  /** Maximum refundable amount in kobo */
  maxRefundableAmountKobo: number
  /** Whether partial refund is available */
  partialRefundAvailable: boolean
  /** Human-readable explanation */
  reason: string
  /** Evaluation criteria results */
  criteria: RefundCriterion[]
  /** Blocking reasons if not eligible */
  blockingReasons: string[]
  /** Suggested alternative if refund not available */
  alternativeSuggestion?: string
  /** Refund processing fee (if applicable) */
  processingFeeKobo: number
  /** Estimated refund processing time in days */
  estimatedProcessingDays: number
}

/**
 * Individual criterion evaluation
 */
export interface RefundCriterion {
  name: string
  passed: boolean
  required: boolean
  description: string
  actualValue?: string | number
  requiredValue?: string | number
}

/**
 * Refund policy configuration
 */
const REFUND_POLICY = {
  /** Maximum days after transaction for standard refund */
  standardRefundWindowDays: 14,
  /** Extended window for admin-initiated refunds */
  adminRefundWindowDays: 90,
  /** Minimum transaction amount for refund in kobo */
  minimumRefundAmountKobo: 50000, // 500 NGN
  /** Maximum refund rate before abuse flagging */
  maxRefundRate: 0.2, // 20%
  /** Minimum transactions before rate applies */
  minTransactionsForRateCheck: 5,
  /** Refund processing fee percentage for partial refunds */
  partialRefundFeePercent: 0,
  /** Processing time in days */
  processingDays: {
    card: 5,
    bank_transfer: 7,
    ussd: 7,
    credits: 0,
    promo_code: 0,
  },
  /** Payment methods eligible for refund */
  refundablePaymentMethods: ['card', 'bank_transfer', 'ussd'] as RefundPaymentMethod[],
} as const

/**
 * Policy for determining refund eligibility
 */
export class RefundEligibilityPolicy {
  /**
   * Evaluate if a transaction is eligible for refund
   */
  static evaluate(context: RefundEligibilityContext): Result<RefundEligibilityResult, ValidationError> {
    const criteria: RefundCriterion[] = []
    const blockingReasons: string[] = []
    const currentDate = context.currentDate ?? new Date()

    // Criterion 1: Transaction Status
    const statusEligible = context.transactionStatus === 'completed'
    criteria.push({
      name: 'Transaction Status',
      passed: statusEligible,
      required: true,
      description: 'Transaction must be in completed status',
      actualValue: context.transactionStatus,
      requiredValue: 'completed',
    })
    if (!statusEligible) {
      blockingReasons.push(`Transaction status "${context.transactionStatus}" is not eligible for refund`)
    }

    // Criterion 2: Payment Method
    const methodEligible = REFUND_POLICY.refundablePaymentMethods.includes(context.paymentMethod)
    criteria.push({
      name: 'Payment Method',
      passed: methodEligible,
      required: true,
      description: 'Payment method must support refunds',
      actualValue: context.paymentMethod,
      requiredValue: REFUND_POLICY.refundablePaymentMethods.join(', '),
    })
    if (!methodEligible) {
      blockingReasons.push(`Payment method "${context.paymentMethod}" does not support refunds`)
    }

    // Criterion 3: Refund Window
    const daysSinceTransaction = Math.floor(
      (currentDate.getTime() - context.completedAt.getTime()) / (1000 * 60 * 60 * 24)
    )
    const windowDays = context.isAdminInitiated
      ? REFUND_POLICY.adminRefundWindowDays
      : REFUND_POLICY.standardRefundWindowDays
    const withinWindow = daysSinceTransaction <= windowDays
    criteria.push({
      name: 'Refund Window',
      passed: withinWindow,
      required: true,
      description: `Refund must be requested within ${windowDays} days`,
      actualValue: `${daysSinceTransaction} days`,
      requiredValue: `<= ${windowDays} days`,
    })
    if (!withinWindow) {
      blockingReasons.push(`Transaction is ${daysSinceTransaction} days old, exceeding ${windowDays}-day refund window`)
    }

    // Criterion 4: Minimum Amount
    const meetsMinimum = context.amountKobo >= REFUND_POLICY.minimumRefundAmountKobo
    criteria.push({
      name: 'Minimum Amount',
      passed: meetsMinimum,
      required: true,
      description: 'Transaction must meet minimum refund amount',
      actualValue: `${(context.amountKobo / 100).toLocaleString()} NGN`,
      requiredValue: `>= ${(REFUND_POLICY.minimumRefundAmountKobo / 100).toLocaleString()} NGN`,
    })
    if (!meetsMinimum) {
      blockingReasons.push(`Transaction amount is below minimum refund threshold`)
    }

    // Criterion 5: Credits Usage
    const noCreditsUsed = context.creditsUsed === 0
    criteria.push({
      name: 'Credits Unused',
      passed: noCreditsUsed,
      required: false,
      description: 'Full refund requires no credits used',
      actualValue: `${context.creditsUsed}/${context.creditsPurchased} credits used`,
      requiredValue: '0 credits used',
    })

    // Criterion 6: Refund Abuse Check
    const notAbuseFlagged = !context.isRefundAbuseFlagged
    criteria.push({
      name: 'No Refund Abuse Flag',
      passed: notAbuseFlagged,
      required: true,
      description: 'User must not be flagged for refund abuse',
      actualValue: context.isRefundAbuseFlagged ? 'Flagged' : 'Clear',
      requiredValue: 'Clear',
    })
    if (!notAbuseFlagged) {
      blockingReasons.push('Account is flagged for refund abuse - please contact support')
    }

    // Criterion 7: Refund Rate Check
    let refundRatePassed = true
    if (context.userTotalTransactions >= REFUND_POLICY.minTransactionsForRateCheck) {
      const refundRate = context.userPreviousRefunds / context.userTotalTransactions
      refundRatePassed = refundRate < REFUND_POLICY.maxRefundRate || context.isAdminInitiated
      criteria.push({
        name: 'Refund Rate',
        passed: refundRatePassed,
        required: !context.isAdminInitiated,
        description: 'User refund rate must be within acceptable limits',
        actualValue: `${Math.round(refundRate * 100)}%`,
        requiredValue: `< ${REFUND_POLICY.maxRefundRate * 100}%`,
      })
      if (!refundRatePassed) {
        blockingReasons.push('Refund rate exceeds acceptable limits - please contact support')
      }
    }

    // Criterion 8: Subscription Payment Special Rules
    if (context.isSubscriptionPayment && context.subscriptionCycleStart) {
      const daysIntoCycle = Math.floor(
        (currentDate.getTime() - context.subscriptionCycleStart.getTime()) / (1000 * 60 * 60 * 24)
      )
      const subscriptionRefundable = daysIntoCycle <= 3 // Only within first 3 days
      criteria.push({
        name: 'Subscription Grace Period',
        passed: subscriptionRefundable,
        required: true,
        description: 'Subscription refunds only within 3-day grace period',
        actualValue: `${daysIntoCycle} days into cycle`,
        requiredValue: '<= 3 days',
      })
      if (!subscriptionRefundable) {
        blockingReasons.push('Subscription is past the 3-day refund grace period')
      }
    }

    // Calculate refund eligibility and amounts
    const requiredCriteriaPassed = criteria.filter(c => c.required).every(c => c.passed)
    const isEligible = requiredCriteriaPassed

    // Calculate refundable amount
    let maxRefundableAmountKobo = 0
    let partialRefundAvailable = false

    if (isEligible || (requiredCriteriaPassed && context.creditsUsed > 0)) {
      if (noCreditsUsed) {
        maxRefundableAmountKobo = context.amountKobo
      } else {
        // Partial refund for unused credits
        const usageRatio = context.creditsUsed / context.creditsPurchased
        maxRefundableAmountKobo = Math.floor(context.amountKobo * (1 - usageRatio))
        partialRefundAvailable = maxRefundableAmountKobo >= REFUND_POLICY.minimumRefundAmountKobo
      }
    }

    const processingFeeKobo = partialRefundAvailable && !noCreditsUsed
      ? Math.floor(maxRefundableAmountKobo * (REFUND_POLICY.partialRefundFeePercent / 100))
      : 0

    const estimatedProcessingDays = REFUND_POLICY.processingDays[context.paymentMethod] ?? 7

    const reason = this.generateReason(isEligible, partialRefundAvailable, blockingReasons)
    const alternativeSuggestion = this.generateAlternativeSuggestion(isEligible, context, blockingReasons)

    return Result.ok({
      isEligible: isEligible || partialRefundAvailable,
      maxRefundableAmountKobo: maxRefundableAmountKobo - processingFeeKobo,
      partialRefundAvailable,
      reason,
      criteria,
      blockingReasons,
      alternativeSuggestion,
      processingFeeKobo,
      estimatedProcessingDays,
    })
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    isEligible: boolean,
    partialRefundAvailable: boolean,
    blockingReasons: string[]
  ): string {
    if (isEligible && !partialRefundAvailable) {
      return 'Full refund is available for this transaction.'
    }

    if (partialRefundAvailable) {
      return 'Partial refund is available - some credits have been used.'
    }

    if (blockingReasons.length === 1) {
      return `Refund not available: ${blockingReasons[0]}.`
    }

    if (blockingReasons.length > 1) {
      return `Refund not available: ${blockingReasons.length} criteria not met.`
    }

    return 'Refund not available for this transaction.'
  }

  /**
   * Generate alternative suggestion
   */
  private static generateAlternativeSuggestion(
    isEligible: boolean,
    context: RefundEligibilityContext,
    blockingReasons: string[]
  ): string | undefined {
    if (isEligible) return undefined

    if (blockingReasons.some(r => r.includes('window'))) {
      return 'Contact customer support for exceptions to the refund window policy.'
    }

    if (blockingReasons.some(r => r.includes('abuse'))) {
      return 'Your account has been flagged. Please contact support to resolve this issue.'
    }

    if (context.paymentMethod === 'credits' || context.paymentMethod === 'promo_code') {
      return 'Credits and promotional payments are non-refundable but remain in your account.'
    }

    return 'Contact customer support for assistance with this transaction.'
  }

  /**
   * Get current policy configuration
   */
  static getPolicy(): typeof REFUND_POLICY {
    return { ...REFUND_POLICY }
  }
}
