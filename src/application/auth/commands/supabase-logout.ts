/**
 * Supabase Logout Command
 *
 * Terminates the current user session using Supabase Auth.
 * This is a simpler implementation that delegates to Supabase Auth
 * rather than managing sessions in our own domain model.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthServiceError } from '../errors'

/**
 * Supabase logout result DTO
 */
export interface SupabaseLogoutResultDTO {
  readonly success: boolean
  readonly message: string
}

/**
 * Auth service interface for logout
 */
export interface ISupabaseAuthLogoutService {
  /**
   * Get current session
   */
  getSession(): Promise<Result<{ userId: string } | null, AuthServiceError>>

  /**
   * Sign out current user
   */
  signOut(): Promise<Result<void, AuthServiceError>>
}

/**
 * Supabase logout command input
 */
export class SupabaseLogoutCommand extends BaseCommand<SupabaseLogoutResultDTO> {
  readonly commandType = 'auth.supabase_logout'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for SupabaseLogoutCommand
 */
export class SupabaseLogoutHandler
  implements ICommandHandler<SupabaseLogoutCommand, SupabaseLogoutResultDTO>
{
  readonly handlesCommand = 'auth.supabase_logout'

  constructor(private readonly authService: ISupabaseAuthLogoutService) {}

  async execute(
    _command: SupabaseLogoutCommand
  ): Promise<Result<SupabaseLogoutResultDTO, ApplicationError>> {
    // 1. Check if user has active session
    const sessionResult = await this.authService.getSession()

    if (Result.isErr(sessionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to check session'
        )
      )
    }

    if (!sessionResult.value) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'No active session'
        )
      )
    }

    // 2. Sign out
    const signOutResult = await this.authService.signOut()

    if (Result.isErr(signOutResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          'Failed to sign out'
        )
      )
    }

    return Result.ok({
      success: true,
      message: 'Successfully logged out',
    })
  }
}
