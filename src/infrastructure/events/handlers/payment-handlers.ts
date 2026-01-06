/**
 * Payment Event Handlers
 *
 * Handles domain events related to payments and billing.
 * Coordinates wallet updates when verification events occur.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import type {
  VerificationCompletedEvent,
  VerificationRejectedEvent,
} from '@/domain/verification/events/verification-events'
import type {
  WalletFrozenEvent,
} from '@/domain/payment/events/wallet-events'
import type {
  TransactionFailedEvent,
} from '@/domain/payment/events/transaction-events'
import type {
  SubscriptionCancelledEvent,
  SubscriptionPaymentFailedEvent,
} from '@/domain/payment/events/subscription-events'
import type {
  PaymentInitiatedEvent,
  PaymentCompletedEvent,
  PaymentFailedEvent,
  PaymentRefundedEvent,
} from '@/domain/payment/events/payment-events'
import { eventBus } from '../event-bus'

// ============================================================================
// Types
// ============================================================================

interface WalletService {
  debitForVerification(userId: string, verificationId: string, amountKobo: number): Promise<void>
  refundCredits(userId: string, amountKobo: number, reason: string): Promise<void>
  useFreeVerification(userId: string, verificationId: string): Promise<void>
}

// ============================================================================
// Service (to be injected)
// ============================================================================

let walletService: WalletService | null = null

export function setWalletService(service: WalletService): void {
  walletService = service
}

// ============================================================================
// Event Handlers
// ============================================================================

/**
 * When a verification is completed, debit the wallet
 */
async function handleVerificationCompleted(event: DomainEvent): Promise<void> {
  const typedEvent = event as VerificationCompletedEvent

  // In production, this would coordinate with wallet service
  if (process.env.NODE_ENV === 'development') {
    console.warn('[PaymentHandler] Verification completed, processing billing:', {
      verificationId: event.aggregateId,
      userId: typedEvent.userId,
      tier: typedEvent.tier,
    })
  }

  // Note: Actual billing is handled during verification creation via reservations
  // This handler is for post-verification reconciliation if needed
}

/**
 * When a verification fails, consider refunding credits
 */
async function handleVerificationRejected(event: DomainEvent): Promise<void> {
  const typedEvent = event as VerificationRejectedEvent

  // Check if this was a system error (not user's fault)
  const reason = typedEvent.reason
  const isSystemError = reason?.includes('system') || reason?.includes('error')

  if (isSystemError && walletService) {
    // Refund credits for system errors
    // Note: VerificationRejectedEvent doesn't have tier, use default
    const costKobo = getCostForTier('basic')

    await walletService.refundCredits(
      typedEvent.userId,
      costKobo,
      `Verification system error: ${reason}`
    )
  }

  if (process.env.NODE_ENV === 'development') {
    console.warn('[PaymentHandler] Verification rejected:', {
      verificationId: event.aggregateId,
      userId: typedEvent.userId,
      reason: typedEvent.reason,
      isSystemError,
    })
  }
}

/**
 * When a transaction fails, handle cleanup
 */
async function handleTransactionFailed(event: DomainEvent): Promise<void> {
  const typedEvent = event as TransactionFailedEvent

  if (process.env.NODE_ENV === 'development') {
    console.error('[PaymentHandler] Transaction failed:', {
      transactionId: event.aggregateId,
      userId: typedEvent.userId,
      reason: typedEvent.reason,
      errorCode: typedEvent.errorCode,
    })
  }

  // Analytics tracking would go here
}

/**
 * When a subscription is cancelled, handle prorations
 */
async function handleSubscriptionCancelled(event: DomainEvent): Promise<void> {
  const typedEvent = event as SubscriptionCancelledEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[PaymentHandler] Subscription cancelled:', {
      subscriptionId: event.aggregateId,
      userId: typedEvent.userId,
      reason: typedEvent.reason,
      effectiveDate: typedEvent.effectiveDate,
    })
  }

  // In production, would calculate and process prorated refund
}

/**
 * When a subscription payment fails, trigger retry logic
 */
async function handleSubscriptionPaymentFailed(event: DomainEvent): Promise<void> {
  const typedEvent = event as SubscriptionPaymentFailedEvent
  const attemptNumber = typedEvent.attemptNumber ?? 0

  if (process.env.NODE_ENV === 'development') {
    console.error('[PaymentHandler] Subscription payment failed:', {
      subscriptionId: event.aggregateId,
      userId: typedEvent.userId,
      attemptNumber,
      nextRetryAt: typedEvent.nextRetryAt,
    })
  }

  // In production, would schedule retry job
  if (attemptNumber < 3) {
    // Schedule retry via job queue (Inngest)
    console.warn('[PaymentHandler] Would schedule payment retry')
  } else {
    // Max retries reached, suspend subscription
    console.warn('[PaymentHandler] Max retries reached, would suspend subscription')
  }
}

/**
 * Handle wallet frozen events
 */
async function handleWalletFrozen(event: DomainEvent): Promise<void> {
  const typedEvent = event as WalletFrozenEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[PaymentHandler] Wallet frozen:', {
      walletId: event.aggregateId,
      userId: typedEvent.userId,
      reason: typedEvent.reason,
      frozenBy: typedEvent.frozenBy,
    })
  }

  // In production, would cancel pending reservations
}

/**
 * Handle payment initiated events
 */
async function handlePaymentInitiated(event: DomainEvent): Promise<void> {
  const typedEvent = event as PaymentInitiatedEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[PaymentHandler] Payment initiated:', {
      paymentId: event.aggregateId,
      userId: typedEvent.data.userId,
      amountKobo: typedEvent.data.amountKobo,
      reference: typedEvent.data.reference,
    })
  }

  // In production, could send payment link email or track analytics
}

/**
 * Handle payment completed events
 */
async function handlePaymentCompleted(event: DomainEvent): Promise<void> {
  const typedEvent = event as PaymentCompletedEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[PaymentHandler] Payment completed:', {
      paymentId: event.aggregateId,
      userId: typedEvent.data.userId,
      amountKobo: typedEvent.data.amountKobo,
      reference: typedEvent.data.reference,
      providerReference: typedEvent.data.providerReference,
    })
  }

  // In production, could send payment confirmation email
  // Wallet funding is handled in the command handler, not here
}

/**
 * Handle payment failed events
 */
async function handlePaymentFailed(event: DomainEvent): Promise<void> {
  const typedEvent = event as PaymentFailedEvent

  if (process.env.NODE_ENV === 'development') {
    console.error('[PaymentHandler] Payment failed:', {
      paymentId: event.aggregateId,
      userId: typedEvent.data.userId,
      amountKobo: typedEvent.data.amountKobo,
      reference: typedEvent.data.reference,
      reason: typedEvent.data.reason,
      errorCode: typedEvent.data.code,
    })
  }

  // In production, could send payment failure notification
  // Could trigger retry logic or alternative payment methods
}

/**
 * Handle payment refunded events
 */
async function handlePaymentRefunded(event: DomainEvent): Promise<void> {
  const typedEvent = event as PaymentRefundedEvent

  if (process.env.NODE_ENV === 'development') {
    console.warn('[PaymentHandler] Payment refunded:', {
      paymentId: event.aggregateId,
      userId: typedEvent.data.userId,
      amountKobo: typedEvent.data.amountKobo,
      refundAmountKobo: typedEvent.data.amountKobo, // Refund amount equals original amount
      reference: typedEvent.data.reference,
      refundReference: typedEvent.data.refundReference,
      reason: typedEvent.data.reason,
    })
  }

  // In production, could send refund confirmation email
  // Wallet debiting is handled in the command handler, not here
}

// ============================================================================
// Helpers
// ============================================================================

function getCostForTier(tier: string): number {
  const costs: Record<string, number> = {
    basic: 50000, // 500 NGN
    standard: 100000, // 1000 NGN
    premium: 200000, // 2000 NGN
    enterprise: 300000, // 3000 NGN
  }
  return costs[tier] ?? costs.basic ?? 50000
}

// ============================================================================
// Registration
// ============================================================================

export function registerPaymentHandlers(): void {
  // Verification events
  eventBus.subscribe('verification.completed', handleVerificationCompleted)
  eventBus.subscribe('verification.rejected', handleVerificationRejected)
  
  // Transaction events
  eventBus.subscribe('transaction.failed', handleTransactionFailed)
  
  // Subscription events
  eventBus.subscribe('subscription.cancelled', handleSubscriptionCancelled)
  eventBus.subscribe('subscription.payment_failed', handleSubscriptionPaymentFailed)
  
  // Wallet events
  eventBus.subscribe('wallet.frozen', handleWalletFrozen)
  
  // Payment events (PayStack integration)
  eventBus.subscribe('payment.initiated', handlePaymentInitiated)
  eventBus.subscribe('payment.completed', handlePaymentCompleted)
  eventBus.subscribe('payment.failed', handlePaymentFailed)
  eventBus.subscribe('payment.refunded', handlePaymentRefunded)
}
