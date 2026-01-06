/**
 * Purchase Credits With Saga Command
 *
 * Handles credit package purchases using the PaymentProcessingSaga for
 * coordinated multi-step transactions with automatic compensation on failure.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes, SagaFailedError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditPackageId } from '@/domain/payment/value-objects/credit-package-id'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import type { ICreditPackageRepository } from '@/domain/payment/repositories/credit-package-repository'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { IPaymentService } from '@/domain/payment/services'
import { Payment } from '@/domain/payment/aggregates/payment'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { Money } from '@/domain/shared/value-objects/money'
import {
  createPaymentProcessingSaga,
  getSagaOrchestrator,
  type PaymentSagaDependencies,
  type PaymentSagaState,
} from '@/application/sagas'

/**
 * Result of credit purchase with saga
 */
export interface PurchaseCreditsWithSagaResult {
  paymentReference: string
  authorizationUrl: string
  accessCode: string
  sagaId: string
  // Saga execution details
  fundsReserved: boolean
  creditsAllocated: boolean
  notificationSent: boolean
}

/**
 * Command to purchase credits with saga orchestration
 */
export class PurchaseCreditsWithSagaCommand extends BaseCommand<PurchaseCreditsWithSagaResult> {
  readonly commandType = 'credit.purchaseWithSaga'

  constructor(
    readonly userId: string,
    readonly packageId: string,
    readonly paymentMethod: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank',
    readonly email: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Dependencies for PurchaseCreditsWithSagaHandler
 */
export interface PurchaseCreditsWithSagaHandlerDeps {
  creditPackageRepository: ICreditPackageRepository
  paymentRepository: IPaymentRepository
  walletRepository: IWalletRepository
  creditRepository: ICreditRepository
  notificationRepository: INotificationRepository
  paymentService: IPaymentService
  // Optional saga dependencies
  paymentGateway?: PaymentSagaDependencies['paymentGateway']
  notificationService?: PaymentSagaDependencies['notificationService']
}

/**
 * Handler for PurchaseCreditsWithSagaCommand
 *
 * This handler:
 * 1. Validates input and loads the credit package
 * 2. Creates the payment record
 * 3. Initializes payment with PayStack
 * 4. Executes PaymentProcessingSaga for coordinated credit allocation
 * 5. Returns combined result with saga execution details
 *
 * On saga failure, compensation runs automatically to maintain consistency.
 */
export class PurchaseCreditsWithSagaHandler
  implements ICommandHandler<PurchaseCreditsWithSagaCommand, PurchaseCreditsWithSagaResult>
{
  readonly handlesCommand = 'credit.purchaseWithSaga'

  constructor(private readonly deps: PurchaseCreditsWithSagaHandlerDeps) {}

  async execute(
    command: PurchaseCreditsWithSagaCommand
  ): Promise<Result<PurchaseCreditsWithSagaResult, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(command.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }
    const userId = userIdResult.value

    // 2. Load credit package
    const packageIdResult = CreditPackageId.create(command.packageId)
    if (!Result.isOk(packageIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid package ID format'
        )
      )
    }
    const packageId = packageIdResult.value

    const packageResult = await this.deps.creditPackageRepository.findById(packageId)
    if (!Result.isOk(packageResult) || !packageResult.value) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Credit package not found: ${command.packageId}`
        )
      )
    }

    const creditPackage = packageResult.value

    if (!creditPackage.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Credit package is not available for purchase'
        )
      )
    }

    // 3. Create payment
    const priceKobo = creditPackage.getEffectivePriceKobo()
    const amountResult = CreditAmount.create(priceKobo)
    if (!Result.isOk(amountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid credit package price'
        )
      )
    }

    const paymentResult = Payment.create({
      userId,
      amount: amountResult.value,
      email: command.email,
      description: `Purchase ${creditPackage.name} credit package`,
      metadata: {
        packageId: creditPackage.id.value,
        packageName: creditPackage.name,
        credits: creditPackage.credits,
        sagaEnabled: true,
      },
      paymentMethod: command.paymentMethod,
    })

    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Failed to create payment: ${paymentResult.error.message}`
        )
      )
    }

    const payment = paymentResult.value

    // 4. Initialize payment with PayStack
    const moneyResult = Money.fromSmallestUnit(priceKobo, 'NGN')
    if (!Result.isOk(moneyResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid payment amount'
        )
      )
    }
    const money = moneyResult.value
    const paymentRefResult = PaymentReference.create(payment.id.value)
    if (!Result.isOk(paymentRefResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid payment reference format'
        )
      )
    }
    const paymentRef = paymentRefResult.value

    const initResult = await this.deps.paymentService.initializePayment({
      email: command.email,
      amount: money,
      reference: paymentRef,
      metadata: {
        packageId: creditPackage.id.value,
        userId: userId.value,
        description: `Purchase ${creditPackage.name} credit package`,
      },
      channels: [command.paymentMethod],
    })

    if (!Result.isOk(initResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          `Failed to initialize payment: ${initResult.error.message}`
        )
      )
    }

    const { authorizationUrl, accessCode } = initResult.value

    // 5. Save payment first
    const saveResult = await this.deps.paymentRepository.save(payment)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save payment: ${saveResult.error.message}`
        )
      )
    }

    // 6. Execute PaymentProcessingSaga for coordinated processing
    // Note: The saga handles fund reservation, payment processing, credit allocation,
    // and notification sending with compensation on failures.
    const sagaDeps: PaymentSagaDependencies = {
      paymentRepository: this.deps.paymentRepository,
      walletRepository: this.deps.walletRepository,
      creditRepository: this.deps.creditRepository,
      notificationRepository: this.deps.notificationRepository,
      paymentGateway: this.deps.paymentGateway,
      notificationService: this.deps.notificationService,
    }

    const saga = createPaymentProcessingSaga(
      {
        userId: userId.value,
        amountKobo: priceKobo,
        paymentType: 'credit_purchase',
        paymentReference: payment.id.value,
        metadata: {
          packageId: creditPackage.id.value,
          packageName: creditPackage.name,
          credits: creditPackage.credits,
        },
      },
      sagaDeps
    )

    // Execute saga via orchestrator
    const orchestrator = getSagaOrchestrator()
    const sagaResult = await orchestrator.execute(saga)

    // 7. Handle saga result
    if (Result.isOk(sagaResult)) {
      const finalState = sagaResult.value.finalState as PaymentSagaState
      return Result.ok({
        paymentReference: payment.id.value,
        authorizationUrl,
        accessCode,
        sagaId: saga.sagaId,
        fundsReserved: finalState.fundsReserved,
        creditsAllocated: finalState.creditsAllocated,
        notificationSent: finalState.notificationSent,
      })
    }

    // Saga failed - payment was initialized but saga failed
    // The saga has already run compensation
    const partialState = saga.getState() as PaymentSagaState

    // Return partial success - user can still complete payment manually
    // The payment was initialized with PayStack and can be verified later
    return Result.fail(
      new SagaFailedError(
        `Payment initialized but processing saga failed: ${sagaResult.error.message}`,
        {
          sagaId: saga.sagaId,
          sagaName: 'PaymentProcessingSaga',
          partialState: {
            paymentReference: payment.id.value,
            authorizationUrl,
            accessCode,
            fundsReserved: partialState.fundsReserved,
            creditsAllocated: partialState.creditsAllocated,
            notificationSent: partialState.notificationSent,
          },
        }
      )
    )
  }
}

/**
 * Complete Payment After Saga Command
 *
 * Called when a user returns after completing payment at PayStack.
 * This verifies the payment and completes the saga process.
 */
export class CompletePaymentAfterSagaCommand extends BaseCommand<CompletePaymentAfterSagaResult> {
  readonly commandType = 'credit.completePaymentAfterSaga'

  constructor(
    readonly paymentReference: string,
    readonly userId?: string, // For authorization
    correlationId?: string
  ) {
    super(correlationId)
  }
}

export interface CompletePaymentAfterSagaResult {
  success: boolean
  creditsAllocated: boolean
  creditAmount?: number
  sagaId?: string
}

/**
 * Handler for completing a payment after saga initialization
 *
 * This handler is called when the user returns from PayStack payment.
 * It verifies the payment and runs the remaining saga steps (credit allocation, notification).
 */
export class CompletePaymentAfterSagaHandler
  implements ICommandHandler<CompletePaymentAfterSagaCommand, CompletePaymentAfterSagaResult>
{
  readonly handlesCommand = 'credit.completePaymentAfterSaga'

  constructor(private readonly deps: PurchaseCreditsWithSagaHandlerDeps) {}

  async execute(
    command: CompletePaymentAfterSagaCommand
  ): Promise<Result<CompletePaymentAfterSagaResult, ApplicationError>> {
    // 1. Validate and load the payment
    const refResult = PaymentReference.create(command.paymentReference)
    if (!Result.isOk(refResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid payment reference'
        )
      )
    }

    const paymentResult = await this.deps.paymentRepository.findByReference(refResult.value)
    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Payment not found: ${command.paymentReference}`
        )
      )
    }

    const payment = paymentResult.value

    // 2. Authorization check
    if (command.userId && payment.userId.value !== command.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this payment'
        )
      )
    }

    // 3. If already processed, return current status
    if (payment.isSuccess) {
      return Result.ok({
        success: true,
        creditsAllocated: true,
        creditAmount: payment.amount.kobo,
      })
    }

    if (payment.isFailed || payment.isRefunded) {
      return Result.ok({
        success: false,
        creditsAllocated: false,
      })
    }

    // 4. Verify payment with PayStack
    const verifyResult = await this.deps.paymentService.verifyPayment(payment.id)
    if (!Result.isOk(verifyResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          `Payment verification failed: ${verifyResult.error.message}`
        )
      )
    }

    const verification = verifyResult.value

    if (!verification.verified || verification.status !== 'success') {
      // Payment not successful
      const failResult = payment.fail(
        verification.gatewayResponse || 'Payment verification failed',
        'verification_failed'
      )
      if (Result.isOk(failResult)) {
        await this.deps.paymentRepository.update(payment)
      }

      return Result.ok({
        success: false,
        creditsAllocated: false,
      })
    }

    // 5. Payment verified - run saga for credit allocation
    const sagaDeps: PaymentSagaDependencies = {
      paymentRepository: this.deps.paymentRepository,
      walletRepository: this.deps.walletRepository,
      creditRepository: this.deps.creditRepository,
      notificationRepository: this.deps.notificationRepository,
      paymentGateway: this.deps.paymentGateway,
      notificationService: this.deps.notificationService,
    }

    const saga = createPaymentProcessingSaga(
      {
        userId: payment.userId.value,
        amountKobo: payment.amount.kobo,
        paymentType: 'credit_purchase',
        paymentReference: payment.id.value,
        metadata: payment.metadata as Record<string, unknown>,
      },
      sagaDeps
    )

    const orchestrator = getSagaOrchestrator()
    const sagaResult = await orchestrator.execute(saga)

    // 6. Complete the payment record
    const completeResult = payment.complete(
      verification.reference.value,
      verification.authorizationCode
    )
    if (Result.isOk(completeResult)) {
      await this.deps.paymentRepository.update(payment)
    }

    if (Result.isOk(sagaResult)) {
      const finalState = sagaResult.value.finalState as PaymentSagaState
      return Result.ok({
        success: true,
        creditsAllocated: finalState.creditsAllocated,
        creditAmount: finalState.allocatedCreditsKobo,
        sagaId: saga.sagaId,
      })
    }

    // Saga failed but payment was verified
    const partialState = saga.getState() as PaymentSagaState
    return Result.fail(
      new SagaFailedError(
        `Payment verified but credit allocation saga failed: ${sagaResult.error.message}`,
        {
          sagaId: saga.sagaId,
          sagaName: 'PaymentProcessingSaga',
          partialState: {
            paymentReference: payment.id.value,
            creditsAllocated: partialState.creditsAllocated,
            allocatedCreditsKobo: partialState.allocatedCreditsKobo,
          },
        }
      )
    )
  }
}
