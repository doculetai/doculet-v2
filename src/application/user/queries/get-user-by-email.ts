/**
 * Get User By Email Query
 *
 * Retrieves user details by email address.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Email } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import type { UserDTO } from '../dto'
import { mapUserToDTO } from './mappers'

/**
 * Query to get a user by email
 */
export class GetUserByEmailQuery extends BaseQuery<UserDTO> {
  readonly queryType = 'user.getByEmail'

  constructor(
    readonly email: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserByEmailQuery
 */
export class GetUserByEmailHandler implements IQueryHandler<GetUserByEmailQuery, UserDTO> {
  readonly handlesQuery = 'user.getByEmail'

  constructor(private readonly repository: IUserRepository) {}

  async execute(query: GetUserByEmailQuery): Promise<Result<UserDTO, ApplicationError>> {
    // 1. Validate email
    const emailResult = Email.create(query.email)
    if (!Result.isOk(emailResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid email format: ${emailResult.error.message}`
        )
      )
    }

    // 2. Find the user
    const userResult = await this.repository.findByEmail(emailResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found with email: ${query.email}`
        )
      )
    }

    // 3. Map to DTO and return
    return Result.ok(mapUserToDTO(userResult.value))
  }
}
