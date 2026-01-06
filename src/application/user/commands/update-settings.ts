/**
 * Update Settings Command
 *
 * Updates a user's preferences and settings.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { UserPreferences } from '@/domain/user/aggregates/user'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Command to update user settings
 */
export class UpdateSettingsCommand extends BaseCommand<void> {
  readonly commandType = 'user.updateSettings'

  constructor(
    readonly userId: string,
    readonly settings: Partial<{
      emailNotifications: boolean
      smsNotifications: boolean
      marketingEmails: boolean
      twoFactorEnabled: boolean
      twoFactorMethod: 'totp' | 'sms' | 'email'
    }>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdateSettingsCommand
 */
export class UpdateSettingsHandler implements ICommandHandler<UpdateSettingsCommand, void> {
  readonly handlesCommand = 'user.updateSettings'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: UpdateSettingsCommand): Promise<Result<void, ApplicationError>> {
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

    // 2. Load the user
    const userResult = await this.repository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found: ${command.userId}`
        )
      )
    }

    const user = userResult.value

    // 3. Validate settings
    if (Object.keys(command.settings).length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'No settings provided'
        )
      )
    }

    // Validate 2FA method if enabling 2FA
    if (command.settings.twoFactorEnabled && command.settings.twoFactorMethod) {
      const validMethods = ['totp', 'sms', 'email']
      if (!validMethods.includes(command.settings.twoFactorMethod)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Invalid 2FA method'
          )
        )
      }
    }

    // 4. Update preferences (domain operation)
    const updateResult = user.updatePreferences(command.settings as Partial<UserPreferences>)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          updateResult.error.message
        )
      )
    }

    // 5. Save changes
    const saveResult = await this.repository.update(user)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
