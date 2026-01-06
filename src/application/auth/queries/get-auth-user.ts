/**
 * Get Auth User Query
 *
 * Gets the currently authenticated user from Supabase Auth.
 * This is a simpler implementation that directly uses Supabase Auth.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthServiceError } from '../errors'

/**
 * Auth user DTO
 */
export interface AuthUserDTO {
  readonly id: string
  readonly email: string
  readonly emailConfirmedAt?: Date
  readonly phone?: string
  readonly createdAt: Date
  readonly updatedAt: Date
  readonly userMetadata: Record<string, unknown>
}

/**
 * Auth service interface for getting user
 */
export interface ISupabaseGetUserService {
  /**
   * Get the currently authenticated user
   */
  getUser(): Promise<Result<AuthUserDTO | null, AuthServiceError>>
}

/**
 * Get auth user query input
 */
export class GetAuthUserQuery extends BaseQuery<AuthUserDTO | null> {
  readonly queryType = 'auth.get_user'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetAuthUserQuery
 */
export class GetAuthUserHandler
  implements IQueryHandler<GetAuthUserQuery, AuthUserDTO | null>
{
  readonly handlesQuery = 'auth.get_user'

  constructor(private readonly authService: ISupabaseGetUserService) {}

  async execute(
    _query: GetAuthUserQuery
  ): Promise<Result<AuthUserDTO | null, ApplicationError>> {
    const result = await this.authService.getUser()

    if (Result.isErr(result)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          'Failed to get authenticated user'
        )
      )
    }

    return Result.ok(result.value)
  }
}
