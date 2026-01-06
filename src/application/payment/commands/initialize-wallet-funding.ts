/**
 * Initialize Wallet Funding Command
 *
 * Initiates a wallet funding transaction via Paystack.
 * Creates a pending transaction and returns payment URL for redirect.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Money } from '@/domain/shared/value-objects/money'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { PaymentReference } from '@/domain/payment/value-objects'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { IPaymentService } from '@/domain/payment/services'
import type { PaymentInitializationDTO } from '../dto/transaction-dto'

/**
 * Command to initialize wallet funding
 */
export class InitializeWalletFundingCommand extends BaseCommand<PaymentInitializationDTO> {
  readonly commandType = 'wallet.initializeFunding'

  constructor(
    readonly userId: string,
    readonly userEmail: string,
    readonly amountKobo: number,
    readonly callbackUrl?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for InitializeWalletFundingCommand
 */
export class InitializeWalletFundingHandler
  implements ICommandHandler<InitializeWalletFundingCommand, PaymentInitializationDTO>
{
  readonly handlesCommand = 'wallet.initializeFunding'

  constructor(
    private readonly walletRepository: IWalletRepository,
    private readonly transactionRepository: ITransactionRepository,
    private readonly paymentService: IPaymentService
  ) {}

  async execute(
    command: InitializeWalletFundingCommand
  ): Promise<Result<PaymentInitializationDTO, ApplicationError>> {
    // 1. Check if payment service is configured
    if (!this.paymentService.isConfigured()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.SERVICE_UNAVAILABLE,
          'Payment service is not configured'
        )
      )
    }

    // 2. Verify wallet exists
    const walletResult = await this.walletRepository.findByUserId(command.userId)
    if (!Result.isOk(walletResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Wallet not found for user: ${command.userId}`
        )
      )
    }

    const wallet = walletResult.value
    if (!wallet.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Cannot fund a frozen or inactive wallet'
        )
      )
    }

    // 3. Create Money from kobo
    const amountResult = Money.fromSmallestUnit(command.amountKobo, 'NGN')
    if (!Result.isOk(amountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid amount'
        )
      )
    }

    // 4. Generate payment reference
    const reference = PaymentReference.generatePaystack()

    // 5. Calculate expiration (24 hours from now)
    const expiresAt = new Date()
    expiresAt.setHours(expiresAt.getHours() + 24)

    // 6. Initialize payment with Paystack
    const paymentResult = await this.paymentService.initializePayment({
      email: command.userEmail,
      amount: amountResult.value,
      reference,
      callbackUrl: command.callbackUrl,
      metadata: {
        userId: command.userId,
        walletId: wallet.id.value,
        type: 'wallet_funding',
      },
      channels: ['card', 'bank', 'ussd', 'bank_transfer'],
    })

    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          `Payment initialization failed: ${paymentResult.error.message}`
        )
      )
    }

    // 7. Create pending transaction record
    const { Transaction } = await import('@/domain/payment/aggregates/transaction')
    const userId = UserId.fromTrusted(command.userId)
    const transactionResult = Transaction.createFunding(
      userId,
      command.amountKobo,
      'paystack'
    )

    if (!Result.isOk(transactionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Failed to create transaction: ${transactionResult.error.message}`
        )
      )
    }

    // 8. Save the transaction
    const saveResult = await this.transactionRepository.save(transactionResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save transaction: ${saveResult.error.message}`
        )
      )
    }

    // 9. Return payment URL for redirect
    return Result.ok({
      transactionId: transactionResult.value.id.value,
      reference: paymentResult.value.reference.value,
      paymentUrl: paymentResult.value.authorizationUrl,
      amountKobo: command.amountKobo,
      expiresAt: expiresAt.toISOString(),
    })
  }
}
