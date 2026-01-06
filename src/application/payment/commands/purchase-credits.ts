/**
 * Purchase Credits Command
 *
 * Handles credit package purchases.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditPackageId } from '@/domain/payment/value-objects/credit-package-id'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import type { ICreditPackageRepository } from '@/domain/payment/repositories/credit-package-repository'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IPaymentService } from '@/domain/payment/services'
import { Payment } from '@/domain/payment/aggregates/payment'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { Money } from '@/domain/shared/value-objects/money'

/**
 * Result of credit purchase
 */
export interface PurchaseCreditsResult {
  paymentReference: string
  authorizationUrl: string
  accessCode: string
}

/**
 * Command to purchase credits
 */
export class PurchaseCreditsCommand extends BaseCommand<PurchaseCreditsResult> {
  readonly commandType = 'credit.purchase'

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
 * Handler for PurchaseCreditsCommand
 */
export class PurchaseCreditsHandler
  implements ICommandHandler<PurchaseCreditsCommand, PurchaseCreditsResult>
{
  readonly handlesCommand = 'credit.purchase'

  constructor(
    private readonly creditPackageRepository: ICreditPackageRepository,
    private readonly paymentRepository: IPaymentRepository,
    private readonly paymentService: IPaymentService
  ) {}

  async execute(
    command: PurchaseCreditsCommand
  ): Promise<Result<PurchaseCreditsResult, ApplicationError>> {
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

    const packageResult = await this.creditPackageRepository.findById(packageId)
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

    const initResult = await this.paymentService.initializePayment({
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

    // 5. Save payment
    const saveResult = await this.paymentRepository.save(payment)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save payment: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok({
      paymentReference: payment.id.value,
      authorizationUrl,
      accessCode,
    })
  }
}

