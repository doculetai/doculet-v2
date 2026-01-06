/**
 * Update Payment Preferences Command
 *
 * Updates a user's payment preferences.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { PaymentPreferencesService } from '@/infrastructure/services/payment-preferences-service'
import type { PaymentPreferencesDTO } from '../dto'

/**
 * Command to update payment preferences
 */
export class UpdatePaymentPreferencesCommand extends BaseCommand<PaymentPreferencesDTO> {
  readonly commandType = 'settings.updatePaymentPreferences'

  constructor(
    readonly userId: string,
    readonly preferences: Partial<{
      defaultPaymentMethod: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'
      autoRenewal: boolean
      emailReceipts: boolean
      savePaymentMethods: boolean
    }>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdatePaymentPreferencesCommand
 */
export class UpdatePaymentPreferencesHandler
  implements ICommandHandler<UpdatePaymentPreferencesCommand, PaymentPreferencesDTO>
{
  readonly handlesCommand = 'settings.updatePaymentPreferences'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly paymentPreferencesService: PaymentPreferencesService
  ) {}

  async execute(
    command: UpdatePaymentPreferencesCommand
  ): Promise<Result<PaymentPreferencesDTO, ApplicationError>> {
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

    // 2. Verify user exists
    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found: ${command.userId}`
        )
      )
    }

    // 3. Validate preferences
    if (Object.keys(command.preferences).length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'No preferences provided'
        )
      )
    }

    // 4. Update payment preferences via service
    const updateResult = await this.paymentPreferencesService.updatePaymentPreferences(
      command.userId,
      command.preferences
    )

    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          updateResult.error.message
        )
      )
    }

    // 5. Return updated preferences
    return Result.ok(updateResult.value)
  }
}

