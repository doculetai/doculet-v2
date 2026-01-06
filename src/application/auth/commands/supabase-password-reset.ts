/**
 * Supabase Password Reset Command
 *
 * Requests a password reset email using Supabase Auth.
 * This is a simpler implementation that delegates to Supabase Auth.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthServiceError } from '../errors'

/**
 * Password reset result DTO
 */
export interface SupabasePasswordResetResultDTO {
  readonly sent: boolean
  readonly email: string
  readonly expiresInMinutes: number
  readonly message: string
}

/**
 * Auth service interface for password reset
 */
export interface ISupabasePasswordResetService {
  /**
   * Send password reset email
   */
  resetPasswordForEmail(params: {
    email: string
    redirectTo: string
  }): Promise<Result<void, AuthServiceError>>
}

/**
 * Supabase password reset command input
 */
export class SupabasePasswordResetCommand extends BaseCommand<SupabasePasswordResetResultDTO> {
  readonly commandType = 'auth.supabase_password_reset'

  constructor(
    readonly email: string,
    readonly redirectTo: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SupabasePasswordResetCommand
 */
export class SupabasePasswordResetHandler
  implements ICommandHandler<SupabasePasswordResetCommand, SupabasePasswordResetResultDTO>
{
  readonly handlesCommand = 'auth.supabase_password_reset'

  private readonly EXPIRY_MINUTES = 60

  constructor(private readonly passwordResetService: ISupabasePasswordResetService) {}

  async execute(
    command: SupabasePasswordResetCommand
  ): Promise<Result<SupabasePasswordResetResultDTO, ApplicationError>> {
    // Validate email format
    const { Email } = await import('@/domain/user/value-objects')
    const emailResult = Email.create(command.email)

    // Always return success response to prevent email enumeration
    const successResponse: SupabasePasswordResetResultDTO = {
      sent: true,
      email: command.email,
      expiresInMinutes: this.EXPIRY_MINUTES,
      message: 'If an account with this email exists, a password reset link has been sent.',
    }

    if (Result.isErr(emailResult)) {
      // Invalid email, but return success to prevent enumeration
      return Result.ok(successResponse)
    }

    // Attempt to send password reset email
    const result = await this.passwordResetService.resetPasswordForEmail({
      email: command.email,
      redirectTo: command.redirectTo,
    })

    if (Result.isErr(result)) {
      const error = result.error

      // Check for rate limiting
      if (error.message.includes('rate limit')) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.RATE_LIMITED,
            'Too many requests. Please try again later.'
          )
        )
      }

      // Log other errors but return success to prevent enumeration
      console.error('[SupabasePasswordResetHandler] Error:', error)
    }

    return Result.ok(successResponse)
  }
}
