/**
 * Refund Payment Command
 *
 * Refunds a successful PayStack payment.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import { Money } from '@/domain/shared/value-objects/money'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IPaymentService } from '@/domain/payment/services'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import { Transaction } from '@/domain/payment/aggregates/transaction'
import { TransactionType } from '@/domain/payment/value-objects/transaction-type'

/**
 * Result of payment refund
 */
export interface RefundPaymentResult {
  refundReference: string
  amountKobo: number
  status: 'refunded'
}

/**
 * Command to refund a payment
 */
export class RefundPaymentCommand extends BaseCommand<RefundPaymentResult> {
  readonly commandType = 'payment.refund'

  constructor(
    readonly reference: string,
    readonly reason: string,
    readonly amountKobo?: number, // Partial refund if specified
    readonly refundedBy?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RefundPaymentCommand
 */
export class RefundPaymentHandler
  implements ICommandHandler<RefundPaymentCommand, RefundPaymentResult>
{
  readonly handlesCommand = 'payment.refund'

  constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly paymentService: IPaymentService,
    private readonly transactionRepository: ITransactionRepository,
    private readonly walletRepository: IWalletRepository
  ) {}

  async execute(
    command: RefundPaymentCommand
  ): Promise<Result<RefundPaymentResult, ApplicationError>> {
    // 1. Validate reference
    const referenceResult = PaymentReference.create(command.reference)
    if (!Result.isOk(referenceResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid payment reference: ${referenceResult.error.message}`
        )
      )
    }
    const reference = referenceResult.value

    // 2. Load payment
    const paymentResult = await this.paymentRepository.findByReference(reference)
    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Payment not found: ${command.reference}`
        )
      )
    }

    const payment = paymentResult.value

    // 3. Validate payment can be refunded
    if (!payment.isSuccess) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot refund payment with status: ${payment.status}`
        )
      )
    }

    if (payment.isRefunded) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Payment has already been refunded'
        )
      )
    }

    // 4. Determine refund amount
    const refundAmountKobo = command.amountKobo ?? payment.amount.kobo
    if (refundAmountKobo > payment.amount.kobo) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Refund amount cannot exceed payment amount'
        )
      )
    }

    // 5. Process refund with PayStack
    const moneyResult = Money.fromAmount(refundAmountKobo / 100, 'NGN')
    if (!Result.isOk(moneyResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid refund amount'
        )
      )
    }

    const refundResult = await this.paymentService.processRefund({
      transactionReference: payment.id,
      amount: refundAmountKobo < payment.amount.kobo ? moneyResult.value : undefined, // Partial refund
      customerNote: command.reason,
      merchantNote: `Refunded by: ${command.refundedBy || 'system'}`,
    })

    if (!Result.isOk(refundResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          `Refund failed: ${refundResult.error.message}`
        )
      )
    }

    // 6. Update payment status
    const refundRef = `refund_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    const refundPaymentResult = payment.refund(
      command.reason,
      refundRef,
      command.refundedBy
    )

    if (!Result.isOk(refundPaymentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot refund payment: ${refundPaymentResult.error.message}`
        )
      )
    }

    await this.paymentRepository.update(payment)

    // 7. Create refund transaction
    const transactionResult = Transaction.create({
      userId: payment.userId,
      amountKobo: refundAmountKobo,
      transactionType: TransactionType.credit().value, // Refunds are credits
      description: `Refund: ${payment.description}`,
      provider: 'paystack',
      metadata: {
        paymentReference: payment.id.value,
        refundReference: refundRef,
        reason: command.reason,
      },
    })

    let transactionId: string | undefined
    if (Result.isOk(transactionResult)) {
      const transaction = transactionResult.value
      transaction.complete(refundRef)
      const saveResult = await this.transactionRepository.save(transaction)
      if (Result.isOk(saveResult)) {
        transactionId = transaction.id.value
      }
    }

    // 8. Debit wallet (reverse the funding)
    const walletResult = await this.walletRepository.findByUserId(payment.userId.value)
    if (Result.isOk(walletResult)) {
      const wallet = walletResult.value
      const debitResult = wallet.debitWallet(
        refundAmountKobo,
        `Refund: ${command.reason}`,
        'debit',
        transactionId || refundRef
      )
      if (Result.isOk(debitResult)) {
        await this.walletRepository.update(wallet)
      }
    }

    return Result.ok({
      refundReference: refundRef,
      amountKobo: refundAmountKobo,
      status: 'refunded',
    })
  }
}

