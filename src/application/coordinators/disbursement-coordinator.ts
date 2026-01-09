/**
 * Disbursement Coordinator
 *
 * Bounded Context Facade that coordinates cross-context operations for
 * sponsor disbursements. Orchestrates interactions between:
 * - Sponsorship Context: Disbursement lifecycle, sponsor management
 * - Payment Context: Wallet operations, payment processing
 * - Notification Context: Alerts to students/sponsors
 * - Audit Context: Recording financial operations
 *
 * This coordinator ensures data consistency across bounded contexts when
 * processing disbursements and updating related entities.
 */

import { Result } from '@/domain/shared/types'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import type { IDisbursementRepository, DisbursementData } from '@/domain/sponsorship/repositories/disbursement-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { IEventBus, EventHandler } from '@/application/shared/events'
import type { ILogger } from '@/application/shared/logging'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type {
  DisbursementApprovedEvent,
  DisbursementProcessingEvent,
  DisbursementCompletedEvent,
  DisbursementFailedEvent,
  DisbursementCancelledEvent,
} from '@/domain/sponsorship/events/disbursement-events'
// Types removed - not currently used
// import type { DisbursementStatusType, DisbursementPurposeType } from '@/domain/sponsorship/repositories/disbursement-repository'

// ============================================================================
// Types
// ============================================================================

export interface DisbursementSummaryDTO {
  sponsorId: string
  totalDisbursements: number
  pendingCount: number
  approvedCount: number
  completedCount: number
  failedCount: number
  totalAmountKobo: number
  completedAmountKobo: number
  pendingAmountKobo: number
}

export interface ProcessDisbursementInput {
  disbursementId: string
  processedBy: string
}

export interface CompleteDisbursementInput {
  disbursementId: string
  transactionId: string
  paymentReference: string
}

export interface FailDisbursementInput {
  disbursementId: string
  reason: string
}

export interface RefundDisbursementInput {
  disbursementId: string
  reason: string
  refundedBy: string
}

export interface DisbursementWithSponsorshipDTO extends DisbursementData {
  sponsorName?: string
  recipientName?: string
  sponsorshipStatus?: string
}

// ============================================================================
// Coordinator
// ============================================================================

export class DisbursementCoordinator {
  private unsubscribers: (() => void)[] = []

  constructor(
    private readonly disbursementRepository: IDisbursementRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository,
    private readonly walletRepository: IWalletRepository,
    private readonly eventBus: IEventBus,
    private readonly logger: ILogger
  ) {}

  /**
   * Initialize event listeners for cross-context coordination
   */
  registerEventHandlers(): void {
    // Listen for disbursement approval
    const unsubApproved = this.eventBus.subscribe<DisbursementApprovedEvent>(
      'disbursement.approved',
      this.handleDisbursementApproved.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubApproved)

    // Listen for disbursement processing start
    const unsubProcessing = this.eventBus.subscribe<DisbursementProcessingEvent>(
      'disbursement.processing',
      this.handleDisbursementProcessing.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubProcessing)

    // Listen for disbursement completion
    const unsubCompleted = this.eventBus.subscribe<DisbursementCompletedEvent>(
      'disbursement.completed',
      this.handleDisbursementCompleted.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubCompleted)

    // Listen for disbursement failure
    const unsubFailed = this.eventBus.subscribe<DisbursementFailedEvent>(
      'disbursement.failed',
      this.handleDisbursementFailed.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubFailed)

    // Listen for disbursement cancellation
    const unsubCancelled = this.eventBus.subscribe<DisbursementCancelledEvent>(
      'disbursement.cancelled',
      this.handleDisbursementCancelled.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubCancelled)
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
   * Get disbursement summary for a sponsor
   */
  async getSponsorDisbursementSummary(
    sponsorId: string
  ): Promise<Result<DisbursementSummaryDTO, ApplicationError>> {
    try {
      const statsResult = await this.disbursementRepository.getSponsorStats(sponsorId)
      if (!Result.isOk(statsResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.PERSISTENCE_ERROR,
            'Failed to get disbursement statistics'
          )
        )
      }

      const stats = statsResult.value

      return Result.ok({
        sponsorId,
        totalDisbursements: stats.total,
        pendingCount: stats.pending,
        approvedCount: stats.approved,
        completedCount: stats.completed,
        failedCount: stats.failed,
        totalAmountKobo: stats.totalAmountKobo,
        completedAmountKobo: stats.completedAmountKobo,
        pendingAmountKobo: stats.totalAmountKobo - stats.completedAmountKobo,
      })
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          error instanceof Error ? error.message : 'Unknown error'
        )
      )
    }
  }

  /**
   * Check if sponsor can afford a disbursement
   */
  async canSponsorAffordDisbursement(
    sponsorId: string,
    amountKobo: number
  ): Promise<Result<boolean, ApplicationError>> {
    try {
      // 1. Get sponsor's wallet
      const userId = UserId.fromTrusted(sponsorId)
      const walletResult = await this.walletRepository.findByUserId(userId)

      if (!Result.isOk(walletResult) || !walletResult.value) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.NOT_FOUND, 'Sponsor wallet not found')
        )
      }

      const wallet = walletResult.value

      // 2. Check available balance (balance - reserved)
      const availableBalance = wallet.balance.amount.amountInSmallestUnit -
        (wallet.reservedBalance?.amount?.amountInSmallestUnit ?? 0)

      return Result.ok(availableBalance >= amountKobo)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          error instanceof Error ? error.message : 'Unknown error'
        )
      )
    }
  }

  /**
   * Process a disbursement with wallet reservation
   */
  async processWithWalletReservation(
    input: ProcessDisbursementInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate disbursement ID
    if (!DisbursementId.isValid(input.disbursementId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid disbursement ID'
        )
      )
    }

    const disbursementId = DisbursementId.fromString(input.disbursementId)

    // 2. Load disbursement
    const disbursementResult = await this.disbursementRepository.findById(disbursementId)
    if (!Result.isOk(disbursementResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Disbursement not found')
      )
    }

    const disbursement = disbursementResult.value

    // 3. Check if sponsor can afford
    const canAffordResult = await this.canSponsorAffordDisbursement(
      disbursement.sponsorId.value,
      disbursement.amount.amountInSmallestUnit
    )

    if (!Result.isOk(canAffordResult) || !canAffordResult.value) {
      // Fail the disbursement if sponsor can't afford
      const failResult = disbursement.fail('Insufficient sponsor funds')
      if (!Result.isOk(failResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APPLICATION_ERROR,
            failResult.error.message
          )
        )
      }

      await this.disbursementRepository.update(disbursement)

      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsor has insufficient funds for this disbursement'
        )
      )
    }

    // 4. Reserve funds in wallet
    const userId = UserId.fromTrusted(disbursement.sponsorId.value)
    const walletResult = await this.walletRepository.findByUserId(userId)

    if (!Result.isOk(walletResult) || !walletResult.value) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Sponsor wallet not found')
      )
    }

    const wallet = walletResult.value

    // Reserve the funds
    const reserveResult = wallet.reserve(
      disbursement.amount.amountInSmallestUnit,
      `disbursement:${input.disbursementId}`,
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 day expiry
    )

    if (!Result.isOk(reserveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          reserveResult.error.message
        )
      )
    }

    // Save wallet with reservation
    const saveWalletResult = await this.walletRepository.update(wallet)
    if (!Result.isOk(saveWalletResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to reserve funds in wallet'
        )
      )
    }

    // 5. Start processing disbursement
    const processResult = disbursement.startProcessing(input.processedBy)
    if (!Result.isOk(processResult)) {
      // Rollback wallet reservation
      wallet.releaseReservation(`disbursement:${input.disbursementId}`)
      await this.walletRepository.update(wallet)

      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          processResult.error.message
        )
      )
    }

    // 6. Save disbursement
    const saveDisbursementResult = await this.disbursementRepository.update(disbursement)
    if (!Result.isOk(saveDisbursementResult)) {
      // Rollback wallet reservation
      wallet.releaseReservation(`disbursement:${input.disbursementId}`)
      await this.walletRepository.update(wallet)

      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to save disbursement'
        )
      )
    }

    // 7. Publish domain events
    const events = [...disbursement.domainEvents]
    await this.eventBus.publishAll(events)
    disbursement.clearDomainEvents()

    this.logger.info('Disbursement processing started with wallet reservation', {
      disbursementId: input.disbursementId,
      sponsorId: disbursement.sponsorId.value,
      amountKobo: disbursement.amount.amountInSmallestUnit,
    })

    return Result.ok(undefined)
  }

  /**
   * Complete disbursement and debit wallet
   */
  async completeWithWalletDebit(
    input: CompleteDisbursementInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate disbursement ID
    if (!DisbursementId.isValid(input.disbursementId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid disbursement ID'
        )
      )
    }

    const disbursementId = DisbursementId.fromString(input.disbursementId)

    // 2. Load disbursement
    const disbursementResult = await this.disbursementRepository.findById(disbursementId)
    if (!Result.isOk(disbursementResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Disbursement not found')
      )
    }

    const disbursement = disbursementResult.value

    // 3. Complete the disbursement
    const completeResult = disbursement.complete(
      input.transactionId,
      input.paymentReference
    )
    if (!Result.isOk(completeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          completeResult.error.message
        )
      )
    }

    // 4. Convert reservation to debit
    const userId = UserId.fromTrusted(disbursement.sponsorId.value)
    const walletResult = await this.walletRepository.findByUserId(userId)

    if (Result.isOk(walletResult) && walletResult.value) {
      const wallet = walletResult.value

      // Complete the reservation (debit from reserved funds)
      const completeReservationResult = wallet.completeReservation(
        `disbursement:${input.disbursementId}`,
        `Disbursement to ${disbursement.recipientId.value}`
      )

      if (Result.isOk(completeReservationResult)) {
        await this.walletRepository.update(wallet)
      }
    }

    // 5. Save disbursement
    const saveDisbursementResult = await this.disbursementRepository.update(disbursement)
    if (!Result.isOk(saveDisbursementResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to save completed disbursement'
        )
      )
    }

    // 6. Publish domain events
    const events = [...disbursement.domainEvents]
    await this.eventBus.publishAll(events)
    disbursement.clearDomainEvents()

    this.logger.info('Disbursement completed with wallet debit', {
      disbursementId: input.disbursementId,
      transactionId: input.transactionId,
      paymentReference: input.paymentReference,
    })

    return Result.ok(undefined)
  }

  /**
   * Fail disbursement and release wallet reservation
   */
  async failWithWalletRelease(
    input: FailDisbursementInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate disbursement ID
    if (!DisbursementId.isValid(input.disbursementId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid disbursement ID'
        )
      )
    }

    const disbursementId = DisbursementId.fromString(input.disbursementId)

    // 2. Load disbursement
    const disbursementResult = await this.disbursementRepository.findById(disbursementId)
    if (!Result.isOk(disbursementResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Disbursement not found')
      )
    }

    const disbursement = disbursementResult.value

    // 3. Fail the disbursement
    const failResult = disbursement.fail(input.reason)
    if (!Result.isOk(failResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          failResult.error.message
        )
      )
    }

    // 4. Release wallet reservation
    const userId = UserId.fromTrusted(disbursement.sponsorId.value)
    const walletResult = await this.walletRepository.findByUserId(userId)

    if (Result.isOk(walletResult) && walletResult.value) {
      const wallet = walletResult.value
      wallet.releaseReservation(`disbursement:${input.disbursementId}`)
      await this.walletRepository.update(wallet)
    }

    // 5. Save disbursement
    const saveDisbursementResult = await this.disbursementRepository.update(disbursement)
    if (!Result.isOk(saveDisbursementResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to save failed disbursement'
        )
      )
    }

    // 6. Publish domain events
    const events = [...disbursement.domainEvents]
    await this.eventBus.publishAll(events)
    disbursement.clearDomainEvents()

    this.logger.warn('Disbursement failed, wallet reservation released', {
      disbursementId: input.disbursementId,
      reason: input.reason,
    })

    return Result.ok(undefined)
  }

  // ============================================================================
  // Event Handlers (Cross-Context Coordination)
  // ============================================================================

  /**
   * Handle disbursement approval event
   */
  private async handleDisbursementApproved(
    event: DisbursementApprovedEvent
  ): Promise<void> {
    try {
      this.logger.info('Disbursement approved', {
        disbursementId: event.aggregateId,
        approvedBy: event.approvedBy,
      })

      // Could trigger:
      // - Notification to recipient
      // - Auto-start processing if configured
      // - Analytics event
    } catch (err) {
      this.logger.error(
        'Failed to handle disbursement approved',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }

  /**
   * Handle disbursement processing start event
   */
  private async handleDisbursementProcessing(
    event: DisbursementProcessingEvent
  ): Promise<void> {
    try {
      this.logger.info('Disbursement processing started', {
        disbursementId: event.aggregateId,
      })

      // Could trigger:
      // - Notification to sponsor about processing
      // - Integration with payment processor
    } catch (err) {
      this.logger.error(
        'Failed to handle disbursement processing',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }

  /**
   * Handle disbursement completion event
   */
  private async handleDisbursementCompleted(
    event: DisbursementCompletedEvent
  ): Promise<void> {
    try {
      this.logger.info('Disbursement completed', {
        disbursementId: event.aggregateId,
        transactionId: event.transactionId,
      })

      // Trigger notifications to both parties
      // Update sponsorship summary
      // Record in audit log
    } catch (err) {
      this.logger.error(
        'Failed to handle disbursement completed',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }

  /**
   * Handle disbursement failure event
   */
  private async handleDisbursementFailed(
    event: DisbursementFailedEvent
  ): Promise<void> {
    try {
      this.logger.warn('Disbursement failed', {
        disbursementId: event.aggregateId,
        reason: event.reason,
      })

      // Trigger notification to sponsor about failure
      // May need manual intervention
    } catch (err) {
      this.logger.error(
        'Failed to handle disbursement failed',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }

  /**
   * Handle disbursement cancellation event
   */
  private async handleDisbursementCancelled(
    event: DisbursementCancelledEvent
  ): Promise<void> {
    try {
      this.logger.info('Disbursement cancelled', {
        disbursementId: event.aggregateId,
        cancelledBy: event.cancelledBy,
      })

      // Release any reserved funds
      // Notify relevant parties
    } catch (err) {
      this.logger.error(
        'Failed to handle disbursement cancelled',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }
}

// ============================================================================
// Factory
// ============================================================================

export interface DisbursementCoordinatorDependencies {
  disbursementRepository: IDisbursementRepository
  sponsorshipRepository: ISponsorshipRepository
  walletRepository: IWalletRepository
  eventBus: IEventBus
  logger: ILogger
}

export function createDisbursementCoordinator(
  deps: DisbursementCoordinatorDependencies
): DisbursementCoordinator {
  return new DisbursementCoordinator(
    deps.disbursementRepository,
    deps.sponsorshipRepository,
    deps.walletRepository,
    deps.eventBus,
    deps.logger
  )
}
