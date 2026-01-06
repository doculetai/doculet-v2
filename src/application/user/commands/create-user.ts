/**
 * Create User Command
 *
 * Registers a new user in the system.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Command to create a new user
 */
export class CreateUserCommand extends BaseCommand<string> {
  readonly commandType = 'user.createUser'

  constructor(
    readonly email: string,
    readonly role: UserRoleType,
    readonly referralCode?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateUserCommand
 */
export class CreateUserHandler implements ICommandHandler<CreateUserCommand, string> {
  readonly handlesCommand = 'user.createUser'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: CreateUserCommand): Promise<Result<string, ApplicationError>> {
    // 1. Validate email
    const emailResult = Email.create(command.email)
    if (!Result.isOk(emailResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid email: ${emailResult.error.message}`
        )
      )
    }

    // 2. Validate role
    const roleResult = UserRole.create(command.role)
    if (!Result.isOk(roleResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid role: ${roleResult.error.message}`
        )
      )
    }

    // 3. Check for existing user
    const emailExists = await this.repository.existsByEmail(emailResult.value)
    if (emailExists) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'A user with this email already exists'
        )
      )
    }

    // 4. Create the user aggregate
    const userResult = User.register({
      email: emailResult.value,
      role: roleResult.value,
      referralCode: command.referralCode,
    })

    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          userResult.error.message
        )
      )
    }

    // 5. Save the user
    const saveResult = await this.repository.save(userResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(userResult.value.id.value)
  }
}
