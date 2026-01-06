/**
 * Payment Processing Saga
 *
 * Orchestrates the payment flow across multiple bounded contexts:
 * 1. Reserve credits/funds
 * 2. Process payment with gateway
 * 3. Allocate credits
 * 4. Send confirmation notification
 *
 * Compensates each step on failure to ensure data consistency.
 */

import { Result, DomainError } from '@/domain/shared/types'
import { Saga } from './saga-base'
import { sagaStep, noOpCompensation } from './saga-step'
import { SagaError, SagaErrorCodes } from './saga-errors'

// Helper to properly type saga errors for Result.fail
const fail = <T>(error: SagaError): Result<T, DomainError> => Result.fail(error as unknown as DomainError)

import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Payment types supported by the saga
 */
export type PaymentType = 'credit_purchase' | 'wallet_topup' | 'subscription' | 'verification_fee'

/**
 * State tracked throughout the payment saga
 */
export interface PaymentSagaState {
  // Input
  readonly userId: string
  readonly amountKobo: number
  readonly paymentType: PaymentType
  readonly paymentReference: string
  readonly metadata?: Record<string, unknown>

  // Step outputs
  fundsReserved: boolean
  reservationId?: string
  reservedAmountKobo?: number

  paymentProcessed: boolean
  paymentId?: string
  providerReference?: string

  creditsAllocated: boolean
  creditId?: string
  allocatedCreditsKobo?: number

  notificationSent: boolean
  notificationId?: string

  // Error tracking
  error?: Error
}

/**
 * Input for starting the payment saga
 */
export interface PaymentSagaInput {
  userId: string
  amountKobo: number
  paymentType: PaymentType
  paymentReference: string
  metadata?: Record<string, unknown>
}

/**
 * Dependencies for the payment saga
 */
export interface PaymentSagaDependencies {
  paymentRepository: IPaymentRepository
  walletRepository: IWalletRepository
  creditRepository: ICreditRepository
  notificationRepository: INotificationRepository

  // Payment gateway service
  paymentGateway?: {
    processPayment(
      reference: string,
      amountKobo: number,
      metadata?: Record<string, unknown>
    ): Promise<Result<{ providerReference: string }, DomainError>>

    refundPayment(
      providerReference: string,
      amountKobo: number
    ): Promise<Result<void, DomainError>>
  }

  // Notification service
  notificationService?: {
    sendPaymentConfirmation(
      userId: string,
      paymentId: string,
      amountKobo: number,
      paymentType: PaymentType
    ): Promise<Result<string, DomainError>>
  }
}

/**
 * Payment Processing Saga
 *
 * Coordinates the multi-step payment process ensuring
 * atomicity across payment, wallet, and credit contexts.
 */
export class PaymentProcessingSaga extends Saga<PaymentSagaState> {
  readonly name = 'PaymentProcessingSaga'

  constructor(
    input: PaymentSagaInput,
    private readonly deps: PaymentSagaDependencies
  ) {
    super({
      userId: input.userId,
      amountKobo: input.amountKobo,
      paymentType: input.paymentType,
      paymentReference: input.paymentReference,
      metadata: input.metadata,
      fundsReserved: false,
      paymentProcessed: false,
      creditsAllocated: false,
      notificationSent: false,
    })
  }

  protected buildSteps() {
    return [
      this.reserveFundsStep(),
      this.processPaymentStep(),
      this.allocateCreditsStep(),
      this.sendConfirmationStep(),
    ]
  }

  /**
   * Step 1: Reserve funds in wallet
   */
  private reserveFundsStep() {
    return sagaStep<PaymentSagaState>({
      name: 'ReserveFunds',
      description: 'Reserve funds from user wallet for the payment',

      execute: async (state, _context) => {
        this.log('info', `Reserving ${state.amountKobo} kobo`, 'ReserveFunds')

        try {
          const walletResult = await this.deps.walletRepository.findByUserId(state.userId)

          if (!Result.isOk(walletResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Wallet not found',
                { sagaName: this.name, stepName: 'ReserveFunds' }
              )
            )
          }

          const wallet = walletResult.value

          // Reserve credits using the wallet's reserveCredits method
          // Signature: reserveCredits(amountKobo: number, reason: string, operationType, referenceId?, expiryMinutes?)
          const reserveResult = wallet.reserveCredits(
            state.amountKobo,
            `Payment: ${state.paymentType}`,
            'verification', // operationType
            state.paymentReference
          )

          if (!Result.isOk(reserveResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                `Insufficient funds: ${reserveResult.error.message}`,
                { sagaName: this.name, stepName: 'ReserveFunds' }
              )
            )
          }

          // Save wallet
          const saveResult = await this.deps.walletRepository.update(wallet)

          if (!Result.isOk(saveResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Failed to save wallet reservation',
                { sagaName: this.name, stepName: 'ReserveFunds' }
              )
            )
          }

          return Result.ok({
            ...state,
            fundsReserved: true,
            reservationId: state.paymentReference,
            reservedAmountKobo: state.amountKobo,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Failed to reserve funds: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'ReserveFunds' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        if (!state.reservationId || !state.reservedAmountKobo) {
          return Result.ok(state)
        }

        this.log('info', 'Releasing reserved funds', 'ReserveFunds')

        try {
          const walletResult = await this.deps.walletRepository.findByUserId(state.userId)

          if (Result.isOk(walletResult)) {
            const wallet = walletResult.value
            // Cancel the reservation to release funds
            wallet.cancelReservation(state.reservationId, 'Saga compensation - rollback')
            await this.deps.walletRepository.update(wallet)
          }
        } catch (error) {
          this.log('warn', `Failed to release funds: ${error}`, 'ReserveFunds')
        }

        return Result.ok({
          ...state,
          fundsReserved: false,
          reservationId: undefined,
          reservedAmountKobo: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.fundsReserved,
    })
  }

  /**
   * Step 2: Process payment with gateway
   */
  private processPaymentStep() {
    return sagaStep<PaymentSagaState>({
      name: 'ProcessPayment',
      description: 'Process payment with payment gateway',

      execute: async (state, _context) => {
        this.log('info', 'Processing payment with gateway', 'ProcessPayment')

        if (!this.deps.paymentGateway) {
          // Simulate successful payment in development
          this.log('info', 'No payment gateway, simulating success', 'ProcessPayment')
          return Result.ok({
            ...state,
            paymentProcessed: true,
            paymentId: `pay_${Date.now()}`,
            providerReference: `sim_${state.paymentReference}`,
          })
        }

        try {
          const result = await this.deps.paymentGateway.processPayment(
            state.paymentReference,
            state.amountKobo,
            state.metadata
          )

          if (!Result.isOk(result)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                `Payment failed: ${result.error.message}`,
                { sagaName: this.name, stepName: 'ProcessPayment' }
              )
            )
          }

          return Result.ok({
            ...state,
            paymentProcessed: true,
            paymentId: state.paymentReference,
            providerReference: result.value.providerReference,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Payment processing failed: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'ProcessPayment' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        if (!state.providerReference) {
          return Result.ok(state)
        }

        this.log('info', 'Initiating payment refund', 'ProcessPayment')

        if (this.deps.paymentGateway) {
          try {
            await this.deps.paymentGateway.refundPayment(
              state.providerReference,
              state.amountKobo
            )
          } catch (error) {
            this.log('warn', `Refund failed: ${error}`, 'ProcessPayment')
            // Refund failure needs manual intervention
          }
        }

        return Result.ok({
          ...state,
          paymentProcessed: false,
          paymentId: undefined,
          providerReference: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.paymentProcessed,
    })
  }

  /**
   * Step 3: Allocate credits to user
   */
  private allocateCreditsStep() {
    return sagaStep<PaymentSagaState>({
      name: 'AllocateCredits',
      description: 'Allocate purchased credits to user account',

      execute: async (state, _context) => {
        // Skip credit allocation for non-credit payment types
        if (state.paymentType !== 'credit_purchase' && state.paymentType !== 'verification_fee') {
          this.log('info', 'Skipping credit allocation for non-credit payment', 'AllocateCredits')
          return Result.ok(state)
        }

        this.log('info', `Allocating ${state.amountKobo} kobo in credits`, 'AllocateCredits')

        try {
          const { Credit } = await import('@/domain/payment/aggregates/credit')
          const { UserId } = await import('@/domain/shared/value-objects/user-id')
          const { CreditAmount } = await import('@/domain/payment/value-objects/credit-amount')
          const { CreditSourceVO } = await import('@/domain/payment/value-objects/credit-source')

          const userIdVO = UserId.fromTrusted(state.userId)
          const amountResult = CreditAmount.create(state.amountKobo)

          if (!Result.isOk(amountResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Invalid credit amount',
                { sagaName: this.name, stepName: 'AllocateCredits' }
              )
            )
          }

          const sourceResult = CreditSourceVO.create('purchase')
          if (!Result.isOk(sourceResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Invalid credit source',
                { sagaName: this.name, stepName: 'AllocateCredits' }
              )
            )
          }

          // Credits expire in 1 year
          const expiresAt = new Date()
          expiresAt.setFullYear(expiresAt.getFullYear() + 1)

          const creditResult = Credit.create({
            userId: userIdVO,
            amount: amountResult.value,
            source: sourceResult.value,
            expiresAt,
          })

          if (!Result.isOk(creditResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                `Failed to create credit: ${creditResult.error.message}`,
                { sagaName: this.name, stepName: 'AllocateCredits' }
              )
            )
          }

          const saveResult = await this.deps.creditRepository.save(creditResult.value)

          if (!Result.isOk(saveResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Failed to save credit',
                { sagaName: this.name, stepName: 'AllocateCredits' }
              )
            )
          }

          return Result.ok({
            ...state,
            creditsAllocated: true,
            creditId: creditResult.value.id.value,
            allocatedCreditsKobo: state.amountKobo,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Credit allocation failed: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'AllocateCredits' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        if (!state.creditId) {
          return Result.ok(state)
        }

        this.log('info', 'Revoking allocated credits', 'AllocateCredits')

        try {
          const { CreditId } = await import('@/domain/payment/value-objects/credit-id')
          const creditIdResult = CreditId.create(state.creditId)

          if (Result.isOk(creditIdResult)) {
            const credit = await this.deps.creditRepository.findById(creditIdResult.value)

            if (Result.isOk(credit) && credit.value) {
              // Expire the credit to revoke it
              const expireResult = credit.value.expire()
              if (Result.isOk(expireResult)) {
                await this.deps.creditRepository.update(credit.value)
              }
            }
          }
        } catch (error) {
          this.log('warn', `Credit revocation failed: ${error}`, 'AllocateCredits')
        }

        return Result.ok({
          ...state,
          creditsAllocated: false,
          creditId: undefined,
          allocatedCreditsKobo: undefined,
        })
      },

      shouldSkip: (state) =>
        state.paymentType !== 'credit_purchase' && state.paymentType !== 'verification_fee',

      shouldSkipCompensation: (state) => !state.creditsAllocated,
    })
  }

  /**
   * Step 4: Send confirmation notification
   */
  private sendConfirmationStep() {
    return sagaStep<PaymentSagaState>({
      name: 'SendConfirmation',
      description: 'Send payment confirmation notification',

      execute: async (state, _context) => {
        this.log('info', 'Sending payment confirmation', 'SendConfirmation')

        if (!this.deps.notificationService) {
          this.log('info', 'No notification service, skipping', 'SendConfirmation')
          return Result.ok({
            ...state,
            notificationSent: true,
          })
        }

        try {
          const result = await this.deps.notificationService.sendPaymentConfirmation(
            state.userId,
            state.paymentId || state.paymentReference,
            state.amountKobo,
            state.paymentType
          )

          if (!Result.isOk(result)) {
            // Notification failure is non-critical
            this.log('warn', `Notification failed: ${result.error.message}`, 'SendConfirmation')
            return Result.ok({
              ...state,
              notificationSent: false,
            })
          }

          return Result.ok({
            ...state,
            notificationSent: true,
            notificationId: result.value,
          })
        } catch (error) {
          // Notification failure is non-critical
          this.log('warn', `Notification failed: ${error}`, 'SendConfirmation')
          return Result.ok({
            ...state,
            notificationSent: false,
          })
        }
      },

      // Notifications don't need compensation
      compensate: noOpCompensation,

      shouldSkipCompensation: () => true,
    })
  }
}

/**
 * Factory function to create a new PaymentProcessingSaga
 */
export function createPaymentProcessingSaga(
  input: PaymentSagaInput,
  deps: PaymentSagaDependencies
): PaymentProcessingSaga {
  return new PaymentProcessingSaga(input, deps)
}
