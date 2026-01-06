/**
 * Verify Payment Command
 *
 * Verifies a PayStack payment transaction and updates payment status.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IPaymentService } from '@/domain/payment/services'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import { Transaction } from '@/domain/payment/aggregates/transaction'
import { TransactionType } from '@/domain/payment/value-objects/transaction-type'

/**
 * Result of payment verification
 */
export interface VerifyPaymentResult {
  verified: boolean
  status: 'success' | 'failed' | 'pending'
  reference: string
  providerReference?: string
}

/**
 * Command to verify a payment
 */
export class VerifyPaymentCommand extends BaseCommand<VerifyPaymentResult> {
  readonly commandType = 'payment.verify'

  constructor(
    readonly reference: string,
    readonly userId?: string, // For authorization check
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for VerifyPaymentCommand
 */
export class VerifyPaymentHandler
  implements ICommandHandler<VerifyPaymentCommand, VerifyPaymentResult>
{
  readonly handlesCommand = 'payment.verify'

  constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly paymentService: IPaymentService,
    private readonly transactionRepository: ITransactionRepository,
    private readonly walletRepository: IWalletRepository
  ) {}

  async execute(
    command: VerifyPaymentCommand
  ): Promise<Result<VerifyPaymentResult, ApplicationError>> {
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

    // 3. Authorize access
    if (command.userId && payment.userId.value !== command.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this payment'
        )
      )
    }

    // 4. If already verified, return current status
    if (payment.isSuccess || payment.isFailed || payment.isRefunded) {
      return Result.ok({
        verified: payment.isSuccess,
        status: payment.status as 'success' | 'failed' | 'pending',
        reference: payment.id.value,
        providerReference: payment.providerReference,
      })
    }

    // 5. Verify payment with PayStack (use payment reference)
    const verifyResult = await this.paymentService.verifyPayment(payment.id)
    if (!Result.isOk(verifyResult)) {
      // Mark as failed if verification fails
      const failResult = payment.fail(
        verifyResult.error.message || 'Payment verification failed'
      )
      if (Result.isOk(failResult)) {
        await this.paymentRepository.update(payment)
      }
      return Result.ok({
        verified: false,
        status: 'failed',
        reference: payment.id.value,
      })
    }

    const verification = verifyResult.value

    // 6. Update payment status based on verification
    if (verification.verified && verification.status === 'success') {
      // Use the provider reference from verification (PayStack transaction reference)
      const providerRef = verification.reference.value
      const completeResult = payment.complete(
        providerRef,
        verification.authorizationCode
      )

      if (!Result.isOk(completeResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.CONFLICT,
            `Cannot complete payment: ${completeResult.error.message}`
          )
        )
      }

      // 7. Create transaction record
      const transactionResult = Transaction.create({
        userId: payment.userId,
        amountKobo: payment.amount.kobo,
        transactionType: TransactionType.credit().value, // Payment funding is a credit
        description: payment.description,
        provider: 'paystack',
        metadata: {
          paymentReference: payment.id.value,
          providerReference: verification.reference.value,
          ...payment.metadata,
        },
      })

      let transactionId: string | undefined
      if (Result.isOk(transactionResult)) {
        const transaction = transactionResult.value
        transaction.complete(verification.reference.value)
        const saveResult = await this.transactionRepository.save(transaction)
        if (Result.isOk(saveResult)) {
          transactionId = transaction.id.value
        }
      }

      // 8. Fund wallet
      const walletResult = await this.walletRepository.findByUserId(payment.userId.value)
      if (Result.isOk(walletResult)) {
        const wallet = walletResult.value
        const fundResult = wallet.fundWallet(
          payment.amount.kobo,
          'Payment funding',
          transactionId || payment.id.value
        )
        if (Result.isOk(fundResult)) {
          await this.walletRepository.update(wallet)
        }
      }

      await this.paymentRepository.update(payment)

      return Result.ok({
        verified: true,
        status: 'success',
        reference: payment.id.value,
        providerReference: providerRef,
      })
    } else {
      // Payment failed
      const failResult = payment.fail(
        verification.gatewayResponse || 'Payment verification failed',
        'verification_failed'
      )

      if (Result.isOk(failResult)) {
        await this.paymentRepository.update(payment)
      }

      return Result.ok({
        verified: false,
        status: 'failed',
        reference: payment.id.value,
        providerReference: verification.reference.value,
      })
    }
  }
}

