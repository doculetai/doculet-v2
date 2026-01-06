/**
 * Initialize Payment Command
 *
 * Initiates a PayStack payment transaction.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { Payment } from '@/domain/payment/aggregates/payment'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IPaymentService } from '@/domain/payment/services'
import { Money } from '@/domain/shared/value-objects/money'

/**
 * Result of payment initialization
 */
export interface InitializePaymentResult {
  reference: string
  authorizationUrl: string
  accessCode: string
}

/**
 * Command to initialize a payment
 */
export class InitializePaymentCommand extends BaseCommand<InitializePaymentResult> {
  readonly commandType = 'payment.initialize'

  constructor(
    readonly userId: string,
    readonly amountKobo: number,
    readonly email: string,
    readonly description: string,
    readonly callbackUrl?: string,
    readonly metadata?: Record<string, unknown>,
    readonly paymentMethod?: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank',
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for InitializePaymentCommand
 */
export class InitializePaymentHandler
  implements ICommandHandler<InitializePaymentCommand, InitializePaymentResult>
{
  readonly handlesCommand = 'payment.initialize'

  constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly paymentService: IPaymentService
  ) {}

  async execute(
    command: InitializePaymentCommand
  ): Promise<Result<InitializePaymentResult, ApplicationError>> {
    // 1. Check if payment service is configured
    if (!this.paymentService.isConfigured()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.SERVICE_UNAVAILABLE,
          'Payment service is not configured'
        )
      )
    }

    // 2. Validate user ID
    const userIdResult = UserId.create(command.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid user ID: ${userIdResult.error.message}`
        )
      )
    }
    const userId = userIdResult.value

    // 3. Validate amount
    const amountResult = CreditAmount.create(command.amountKobo)
    if (!Result.isOk(amountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid amount: ${amountResult.error.message}`
        )
      )
    }
    const amount = amountResult.value

    // 4. Validate email format (basic)
    if (!command.email || !command.email.includes('@')) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid email address'
        )
      )
    }

    // 5. Create Payment aggregate
    const paymentResult = Payment.create({
      userId,
      amount,
      email: command.email,
      description: command.description,
      callbackUrl: command.callbackUrl,
      metadata: command.metadata,
      paymentMethod: command.paymentMethod,
    })

    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Cannot create payment: ${paymentResult.error.message}`
        )
      )
    }

    const payment = paymentResult.value

    // 6. Initialize payment with PayStack
    const moneyResult = Money.fromAmount(amount.kobo / 100, 'NGN')
    if (!Result.isOk(moneyResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid amount for payment service'
        )
      )
    }

    const initResult = await this.paymentService.initializePayment({
      email: command.email,
      amount: moneyResult.value,
      reference: payment.id,
      callbackUrl: command.callbackUrl,
      metadata: command.metadata,
      channels: command.paymentMethod ? [command.paymentMethod] : undefined,
    })

    if (!Result.isOk(initResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          `Payment initialization failed: ${initResult.error.message}`
        )
      )
    }

    // 7. Save payment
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
      reference: payment.id.value,
      authorizationUrl: initResult.value.authorizationUrl,
      accessCode: initResult.value.accessCode,
    })
  }
}

