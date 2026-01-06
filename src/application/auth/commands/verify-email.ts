/**
 * Verify Email Command
 *
 * Verifies a user's email address using a token from the confirmation email.
 * Updates the profile to mark the email as verified.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthServiceError } from '../errors'

/**
 * Verify email result DTO
 */
export interface VerifyEmailResultDTO {
  readonly success: boolean
  readonly userId: string
  readonly email: string
  readonly message: string
  readonly redirectUrl?: string
}

/**
 * Auth service interface for email verification
 */
export interface IEmailVerificationService {
  /**
   * Verify an email token
   */
  verifyOtp(params: {
    tokenHash: string
    type: 'signup' | 'email_change'
  }): Promise<Result<{ userId: string; email: string }, AuthServiceError>>
}

/**
 * Profile service interface for updating email verification status
 */
export interface IProfileVerificationService {
  /**
   * Mark a user's email as verified
   */
  markEmailVerified(authUserId: string): Promise<Result<void, AuthServiceError>>
}

/**
 * Verify email command input
 */
export class VerifyEmailCommand extends BaseCommand<VerifyEmailResultDTO> {
  readonly commandType = 'auth.verify_email'

  constructor(
    readonly tokenHash: string,
    readonly type: 'signup' | 'email_change' = 'signup',
    readonly successRedirectUrl?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for VerifyEmailCommand
 */
export class VerifyEmailHandler
  implements ICommandHandler<VerifyEmailCommand, VerifyEmailResultDTO>
{
  readonly handlesCommand = 'auth.verify_email'

  constructor(
    private readonly emailVerificationService: IEmailVerificationService,
    private readonly profileService: IProfileVerificationService
  ) {}

  async execute(
    command: VerifyEmailCommand
  ): Promise<Result<VerifyEmailResultDTO, ApplicationError>> {
    // 1. Validate token is provided
    if (!command.tokenHash || command.tokenHash.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Verification token is required'
        )
      )
    }

    // 2. Verify the email token with auth service
    const verifyResult = await this.emailVerificationService.verifyOtp({
      tokenHash: command.tokenHash,
      type: command.type,
    })

    if (Result.isErr(verifyResult)) {
      const errorMessage = verifyResult.error.message

      if (errorMessage.includes('expired')) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.TOKEN_EXPIRED,
            'Verification link has expired. Please request a new one.'
          )
        )
      }

      if (errorMessage.includes('invalid') || errorMessage.includes('not found')) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.TOKEN_INVALID,
            'Invalid verification link. Please request a new one.'
          )
        )
      }

      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          'Email verification failed. Please try again.'
        )
      )
    }

    const { userId, email } = verifyResult.value

    // 3. Update profile to mark email as verified
    const updateResult = await this.profileService.markEmailVerified(userId)

    if (Result.isErr(updateResult)) {
      // Log the error but don't fail - the auth email is already verified
      console.error('[VerifyEmailHandler] Failed to update profile:', updateResult.error)
    }

    // 4. Return success
    return Result.ok({
      success: true,
      userId,
      email,
      message: 'Email verified successfully.',
      redirectUrl: command.successRedirectUrl,
    })
  }
}
