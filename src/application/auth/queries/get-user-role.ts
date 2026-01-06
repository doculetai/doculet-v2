/**
 * Get User Role Query
 *
 * Gets the role of the currently authenticated user from their profile.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthServiceError } from '../errors'

/**
 * User role type
 */
export type UserRole = 'student' | 'sponsor' | 'university' | 'admin' | 'partner'

/**
 * User role DTO
 */
export interface UserRoleDTO {
  readonly userId: string
  readonly profileId: string
  readonly role: UserRole
  readonly email: string
}

/**
 * Service interface for getting user role
 */
export interface IUserRoleService {
  /**
   * Get the current user's role from their profile
   */
  getUserRole(): Promise<Result<UserRoleDTO | null, AuthServiceError>>
}

/**
 * Get user role query input
 */
export class GetUserRoleQuery extends BaseQuery<UserRoleDTO | null> {
  readonly queryType = 'auth.get_user_role'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserRoleQuery
 */
export class GetUserRoleHandler
  implements IQueryHandler<GetUserRoleQuery, UserRoleDTO | null>
{
  readonly handlesQuery = 'auth.get_user_role'

  constructor(private readonly userRoleService: IUserRoleService) {}

  async execute(
    _query: GetUserRoleQuery
  ): Promise<Result<UserRoleDTO | null, ApplicationError>> {
    const result = await this.userRoleService.getUserRole()

    if (Result.isErr(result)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          'Failed to get user role'
        )
      )
    }

    return Result.ok(result.value)
  }
}
