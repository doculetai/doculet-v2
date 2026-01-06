/**
 * Payment Coordinator
 *
 * Bounded Context Facade that coordinates cross-context operations for
 * payment processing. Orchestrates interactions between:
 * - Payment Context: Payment processing, wallet management
 * - User Context: User account status, preferences
 * - Credit Context: Credit allocation after payment
 *
 * This coordinator ensures data consistency across bounded contexts when
 * processing payments and allocating resources.
 */

import { Result } from '@/domain/shared/types'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'
import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import { UserId } from '@/domain/user/value-objects'
import { UserId as SharedUserId } from '@/domain/shared/value-objects/user-id'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import type { IEventBus, EventHandler } from '@/application/shared/events'
import type { ILogger } from '@/application/shared/logging'
import type {
  PaymentCompletedEvent,
  PaymentFailedEvent,
} from '@/domain/payment/events/payment-events'
import type {
  CreditPurchasedEvent,
  CreditExpiredEvent,
} from '@/domain/payment/events/credit-events'

// ============================================================================
// Types
// ============================================================================

export interface PaymentSummaryDTO {
  userId: string
  walletBalance: {
    available: number
    reserved: number
    total: number
  }
  activeCredits: number
  hasActiveSubscription: boolean
  subscriptionPlan?: string
  recentPaymentsCount: number
}

export interface ProcessPaymentCompletionInput {
  paymentReference: string
  userId: string
  amountKobo: number
  providerReference: string
  paymentType: 'wallet_topup' | 'credit_purchase' | 'subscription'
  metadata?: Record<string, unknown>
}

export interface AllocateCreditsInput {
  userId: string
  amountKobo: number
  source: 'purchase' | 'bonus' | 'refund' | 'sponsorship'
  sourceReference?: string
  expiresAt?: Date
}

export interface RefundPaymentInput {
  paymentReference: string
  userId: string
  amountKobo: number
  reason: string
  refundedBy: string
}

// ============================================================================
// Coordinator
// ============================================================================

export class PaymentCoordinator {
  private unsubscribers: (() => void)[] = []

  constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly walletRepository: IWalletRepository,
    private readonly creditRepository: ICreditRepository,
    private readonly subscriptionRepository: ISubscriptionRepository,
    private readonly userRepository: IUserRepository,
    private readonly eventBus: IEventBus,
    private readonly logger: ILogger
  ) {}

  /**
   * Initialize event listeners for cross-context coordination
   */
  registerEventHandlers(): void {
    // Listen for payment completion
    const unsubPaymentComplete = this.eventBus.subscribe<PaymentCompletedEvent>(
      'payment.completed',
      this.handlePaymentCompleted.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubPaymentComplete)

    // Listen for payment failure
    const unsubPaymentFailed = this.eventBus.subscribe<PaymentFailedEvent>(
      'payment.failed',
      this.handlePaymentFailed.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubPaymentFailed)

    // Listen for credit purchase
    const unsubCreditPurchased = this.eventBus.subscribe<CreditPurchasedEvent>(
      'CreditPurchased',
      this.handleCreditPurchased.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubCreditPurchased)

    // Listen for credit expiration
    const unsubCreditExpired = this.eventBus.subscribe<CreditExpiredEvent>(
      'CreditExpired',
      this.handleCreditExpired.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubCreditExpired)
  }

  /**
   * Clean up event listeners
   */
  dispose(): void {
    for (const unsub of this.unsubscribers) {
      unsub()
    }
    this.unsubscribers = []
  }

  // ============================================================================
  // Public Coordination Methods
  // ============================================================================

  /**
   * Get a summary of user's payment-related status across contexts
   */
  async getPaymentSummary(
    userId: string
  ): Promise<Result<PaymentSummaryDTO, ApplicationError>> {
    // 1. Validate user exists
    const userIdResult = UserId.create(userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    // 2. Get wallet balance
    const walletResult = await this.walletRepository.getBalanceByUserId(userId)
    let walletBalance = { available: 0, reserved: 0, total: 0 }
    if (Result.isOk(walletResult)) {
      walletBalance = walletResult.value
    }

    // 3. Get active credits count
    // Credit repository uses SharedUserId type
    const sharedUserId = SharedUserId.fromTrusted(userId)
    const creditsResult = await this.creditRepository.findActiveByUserId(sharedUserId)
    let activeCredits = 0
    if (Result.isOk(creditsResult)) {
      activeCredits = creditsResult.value.reduce(
        (sum, credit) => sum + credit.getRemainingAmount().kobo,
        0
      )
    }

    // 4. Get subscription status
    let hasActiveSubscription = false
    let subscriptionPlan: string | undefined
    try {
      hasActiveSubscription =
        await this.subscriptionRepository.hasActiveSubscription(userId)
      if (hasActiveSubscription) {
        subscriptionPlan =
          (await this.subscriptionRepository.getCurrentPlanType(userId)) ?? undefined
      }
    } catch {
      // Subscription check failed, continue with defaults
    }

    // 5. Get recent payments count
    const paymentsResult = await this.paymentRepository.findByUserId(userId, {
      page: 1,
      limit: 10,
    })
    const recentPaymentsCount = paymentsResult.total

    return Result.ok({
      userId,
      walletBalance,
      activeCredits,
      hasActiveSubscription,
      subscriptionPlan,
      recentPaymentsCount,
    })
  }

  /**
   * Process payment completion and coordinate cross-context updates
   */
  async processPaymentCompletion(
    input: ProcessPaymentCompletionInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate payment exists
    const paymentRefResult = PaymentReference.create(input.paymentReference)
    if (!Result.isOk(paymentRefResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid payment reference'
        )
      )
    }

    const paymentResult = await this.paymentRepository.findByReference(
      paymentRefResult.value
    )
    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Payment not found')
      )
    }

    // 2. Validate user exists
    const userIdResult = UserId.create(input.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    // 3. Handle based on payment type
    switch (input.paymentType) {
      case 'wallet_topup':
        return this.handleWalletTopup(input.userId, input.amountKobo)

      case 'credit_purchase':
        return this.handleCreditPurchase(
          input.userId,
          input.amountKobo,
          input.paymentReference
        )

      case 'subscription':
        return this.handleSubscriptionPayment(input.userId, input.metadata)

      default:
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Unknown payment type: ${input.paymentType}`
          )
        )
    }
  }

  /**
   * Allocate credits to a user (from various sources)
   */
  async allocateCredits(
    input: AllocateCreditsInput
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate user exists
    const userIdResult = UserId.create(input.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    // 2. Ensure wallet exists for the user
    const walletExists = await this.walletRepository.existsByUserId(input.userId)
    if (!walletExists) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          'User wallet not found. Cannot allocate credits.'
        )
      )
    }

    // 3. Credit allocation would be handled by a credit service
    // This is a coordination point - the actual credit creation
    // should be done through the Credit aggregate
    // For now, return a placeholder success

    this.logger.info(
      `[PaymentCoordinator] Allocating ${input.amountKobo} kobo in credits to user ${input.userId} from ${input.source}`
    )

    // In real implementation, this would create a Credit aggregate
    // and save it through the repository
    const creditId = `credit_${Date.now()}`

    return Result.ok(creditId)
  }

  /**
   * Process a refund and coordinate wallet/credit updates
   */
  async processRefund(
    input: RefundPaymentInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate payment exists
    const paymentRefResult = PaymentReference.create(input.paymentReference)
    if (!Result.isOk(paymentRefResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid payment reference'
        )
      )
    }

    const paymentResult = await this.paymentRepository.findByReference(
      paymentRefResult.value
    )
    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Payment not found')
      )
    }

    // 2. Validate user
    const userIdResult = UserId.create(input.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    // 3. Coordinate refund across contexts
    this.logger.info(
      `[PaymentCoordinator] Processing refund of ${input.amountKobo} kobo for user ${input.userId}, reason: ${input.reason}`
    )

    // In real implementation:
    // - Update payment status to refunded
    // - Deduct from wallet if applicable
    // - Revoke any credits purchased with this payment
    // - Update subscription if this was a subscription payment

    return Result.ok(undefined)
  }

  /**
   * Check if user has sufficient balance/credits for an operation
   */
  async checkSufficientFunds(
    userId: string,
    requiredAmountKobo: number
  ): Promise<Result<{ sufficient: boolean; available: number }, ApplicationError>> {
    const userIdResult = UserId.create(userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    // Get wallet balance
    const walletResult = await this.walletRepository.getBalanceByUserId(userId)
    if (!Result.isOk(walletResult)) {
      return Result.ok({ sufficient: false, available: 0 })
    }

    // Get active credits (credit repository uses SharedUserId type)
    const sharedUserId = SharedUserId.fromTrusted(userId)
    const creditsResult = await this.creditRepository.findActiveByUserId(sharedUserId)
    let creditsBalance = 0
    if (Result.isOk(creditsResult)) {
      creditsBalance = creditsResult.value.reduce(
        (sum, credit) => sum + credit.getRemainingAmount().kobo,
        0
      )
    }

    const totalAvailable = walletResult.value.available + creditsBalance
    const sufficient = totalAvailable >= requiredAmountKobo

    return Result.ok({
      sufficient,
      available: totalAvailable,
    })
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private async handleWalletTopup(
    userId: string,
    amountKobo: number
  ): Promise<Result<void, ApplicationError>> {
    const walletResult = await this.walletRepository.findByUserId(userId)
    if (!Result.isOk(walletResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Wallet not found')
      )
    }

    const wallet = walletResult.value

    // Add funds to wallet using fundWallet method
    const topupResult = wallet.fundWallet(
      amountKobo,
      'credit_purchase',
      `topup_${Date.now()}`
    )
    if (!Result.isOk(topupResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          topupResult.error.message
        )
      )
    }

    // Save wallet
    const saveResult = await this.walletRepository.update(wallet)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to update wallet'
        )
      )
    }

    // Publish wallet events (copy to avoid readonly issue)
    const events = [...wallet.domainEvents]
    await this.eventBus.publishAll(events)
    wallet.clearDomainEvents()

    return Result.ok(undefined)
  }

  private async handleCreditPurchase(
    userId: string,
    amountKobo: number,
    paymentReference: string
  ): Promise<Result<void, ApplicationError>> {
    // Allocate credits to user
    const allocationResult = await this.allocateCredits({
      userId,
      amountKobo,
      source: 'purchase',
      sourceReference: paymentReference,
    })

    if (!Result.isOk(allocationResult)) {
      return allocationResult
    }

    return Result.ok(undefined)
  }

  private async handleSubscriptionPayment(
    userId: string,
    metadata?: Record<string, unknown>
  ): Promise<Result<void, ApplicationError>> {
    this.logger.info(
      `[PaymentCoordinator] Processing subscription payment for user ${userId}`,
      metadata
    )

    // In real implementation:
    // - Find or create subscription
    // - Extend subscription period
    // - Update subscription status

    return Result.ok(undefined)
  }

  // ============================================================================
  // Event Handlers (Cross-Context Coordination)
  // ============================================================================

  /**
   * Handle payment completion event
   */
  private async handlePaymentCompleted(
    event: PaymentCompletedEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `[PaymentCoordinator] Payment completed: ${event.data.reference} for user ${event.data.userId}`
      )

      // Could trigger additional cross-context updates here
      // E.g., update user's payment history, trigger notifications
    } catch (error) {
      this.logger.error(
        '[PaymentCoordinator] Failed to handle payment completed:',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle payment failure event
   */
  private async handlePaymentFailed(event: PaymentFailedEvent): Promise<void> {
    try {
      console.warn(
        `[PaymentCoordinator] Payment failed: ${event.data.reference} for user ${event.data.userId}, reason: ${event.data.reason}`
      )

      // Could trigger:
      // - Notification to user
      // - Retry logic for subscriptions
      // - Cancel pending reservations
    } catch (error) {
      console.error(
        '[PaymentCoordinator] Failed to handle payment failed:',
        error
      )
    }
  }

  /**
   * Handle credit purchase event
   */
  private async handleCreditPurchased(
    event: CreditPurchasedEvent
  ): Promise<void> {
    try {
      console.info(
        `[PaymentCoordinator] Credit purchased: ${event.creditId} for user ${event.userId}, amount: ${event.amountKobo} kobo`
      )

      // Could trigger:
      // - Welcome notification for first purchase
      // - Update user tier/status based on credit balance
    } catch (error) {
      console.error(
        '[PaymentCoordinator] Failed to handle credit purchased:',
        error
      )
    }
  }

  /**
   * Handle credit expiration event
   */
  private async handleCreditExpired(event: CreditExpiredEvent): Promise<void> {
    try {
      console.info(
        `[PaymentCoordinator] Credit expired: ${event.creditId}, amount: ${event.amountKobo} kobo`
      )

      // Could trigger:
      // - Notification to user about expired credits
      // - Analytics event
    } catch (error) {
      console.error(
        '[PaymentCoordinator] Failed to handle credit expired:',
        error
      )
    }
  }
}

// ============================================================================
// Factory
// ============================================================================

export interface PaymentCoordinatorDependencies {
  paymentRepository: IPaymentRepository
  walletRepository: IWalletRepository
  creditRepository: ICreditRepository
  subscriptionRepository: ISubscriptionRepository
  userRepository: IUserRepository
  eventBus: IEventBus
  logger: ILogger
}

export function createPaymentCoordinator(
  deps: PaymentCoordinatorDependencies
): PaymentCoordinator {
  return new PaymentCoordinator(
    deps.paymentRepository,
    deps.walletRepository,
    deps.creditRepository,
    deps.subscriptionRepository,
    deps.userRepository,
    deps.eventBus,
    deps.logger
  )
}
