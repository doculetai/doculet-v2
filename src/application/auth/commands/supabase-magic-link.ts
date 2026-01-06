/**
 * Supabase Magic Link Command
 *
 * Requests a magic link for passwordless authentication using Supabase Auth.
 * This is a simpler implementation that delegates to Supabase Auth's OTP flow.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthServiceError } from '../errors'

/**
 * Magic link result DTO
 */
export interface SupabaseMagicLinkResultDTO {
  readonly sent: boolean
  readonly email: string
  readonly expiresInMinutes: number
  readonly message: string
}

/**
 * Auth service interface for magic link
 */
export interface ISupabaseMagicLinkService {
  /**
   * Send magic link OTP to email
   */
  signInWithOtp(params: {
    email: string
    emailRedirectTo: string
    shouldCreateUser: boolean
  }): Promise<Result<void, AuthServiceError>>
}

/**
 * Supabase magic link command input
 */
export class SupabaseMagicLinkCommand extends BaseCommand<SupabaseMagicLinkResultDTO> {
  readonly commandType = 'auth.supabase_magic_link'

  constructor(
    readonly email: string,
    readonly emailRedirectTo: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SupabaseMagicLinkCommand
 */
export class SupabaseMagicLinkHandler
  implements ICommandHandler<SupabaseMagicLinkCommand, SupabaseMagicLinkResultDTO>
{
  readonly handlesCommand = 'auth.supabase_magic_link'

  private readonly EXPIRY_MINUTES = 15

  constructor(private readonly magicLinkService: ISupabaseMagicLinkService) {}

  async execute(
    command: SupabaseMagicLinkCommand
  ): Promise<Result<SupabaseMagicLinkResultDTO, ApplicationError>> {
    // Validate email format
    const { Email } = await import('@/domain/user/value-objects')
    const emailResult = Email.create(command.email)

    // Always return success response to prevent email enumeration
    const successResponse: SupabaseMagicLinkResultDTO = {
      sent: true,
      email: command.email,
      expiresInMinutes: this.EXPIRY_MINUTES,
      message: 'If an account with this email exists, a magic link has been sent.',
    }

    if (Result.isErr(emailResult)) {
      // Invalid email, but return success to prevent enumeration
      return Result.ok(successResponse)
    }

    // Attempt to send magic link
    const result = await this.magicLinkService.signInWithOtp({
      email: command.email,
      emailRedirectTo: command.emailRedirectTo,
      shouldCreateUser: false, // Don't create new users with magic link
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
      console.error('[SupabaseMagicLinkHandler] Error:', error)
    }

    return Result.ok(successResponse)
  }
}
