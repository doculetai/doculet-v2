/**
 * Exchange OAuth Code Command
 *
 * Exchanges an OAuth authorization code for a session.
 * Used for Google OAuth and other OAuth providers.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthServiceError } from '../errors'

/**
 * OAuth exchange result DTO
 */
export interface OAuthExchangeResultDTO {
  readonly success: boolean
  readonly userId: string
  readonly email: string
  readonly accessToken: string
  readonly refreshToken?: string
  readonly expiresAt?: number
  readonly profile: {
    readonly id: string
    readonly role: 'student' | 'sponsor' | 'university' | 'admin'
    readonly firstName?: string
    readonly lastName?: string
  } | null
  readonly redirectPath: string
}

/**
 * OAuth service interface for code exchange
 */
export interface IOAuthExchangeService {
  /**
   * Exchange an OAuth code for a session
   */
  exchangeCodeForSession(code: string): Promise<Result<{
    userId: string
    email: string
    accessToken: string
    refreshToken?: string
    expiresAt?: number
  }, AuthServiceError>>
}

/**
 * Profile lookup service interface
 */
export interface IProfileLookupService {
  /**
   * Get user profile by auth ID
   */
  getProfileByAuthId(authUserId: string): Promise<Result<{
    id: string
    role: 'student' | 'sponsor' | 'university' | 'admin' | null
    firstName?: string
    lastName?: string
  } | null, AuthServiceError>>
}

/**
 * Exchange OAuth code command input
 */
export class ExchangeOAuthCodeCommand extends BaseCommand<OAuthExchangeResultDTO> {
  readonly commandType = 'auth.exchange_oauth_code'

  constructor(
    readonly code: string,
    readonly defaultRedirectPath: string = '/student',
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ExchangeOAuthCodeCommand
 */
export class ExchangeOAuthCodeHandler
  implements ICommandHandler<ExchangeOAuthCodeCommand, OAuthExchangeResultDTO>
{
  readonly handlesCommand = 'auth.exchange_oauth_code'

  private readonly rolePathMap: Record<string, string> = {
    student: '/student',
    sponsor: '/sponsor',
    university: '/university',
    admin: '/admin',
  }

  constructor(
    private readonly oauthService: IOAuthExchangeService,
    private readonly profileService: IProfileLookupService
  ) {}

  async execute(
    command: ExchangeOAuthCodeCommand
  ): Promise<Result<OAuthExchangeResultDTO, ApplicationError>> {
    // 1. Validate code is provided
    if (!command.code || command.code.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'OAuth authorization code is required'
        )
      )
    }

    // 2. Exchange code for session
    const exchangeResult = await this.oauthService.exchangeCodeForSession(command.code)

    if (Result.isErr(exchangeResult)) {
      const errorMessage = exchangeResult.error.message

      if (errorMessage.includes('expired')) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.TOKEN_EXPIRED,
            'OAuth authorization code has expired. Please try again.'
          )
        )
      }

      if (errorMessage.includes('invalid')) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.TOKEN_INVALID,
            'Invalid OAuth authorization code.'
          )
        )
      }

      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          'Failed to exchange OAuth code for session.'
        )
      )
    }

    const { userId, email, accessToken, refreshToken, expiresAt } = exchangeResult.value

    // 3. Get user profile to determine redirect path
    const profileResult = await this.profileService.getProfileByAuthId(userId)

    let profile: OAuthExchangeResultDTO['profile'] = null
    let redirectPath = command.defaultRedirectPath

    if (Result.isOk(profileResult) && profileResult.value) {
      const p = profileResult.value
      const roleValue = p.role ?? 'student'
      profile = {
        id: p.id,
        role: roleValue,
        firstName: p.firstName,
        lastName: p.lastName,
      }

      // Determine redirect path based on role
      if (roleValue && this.rolePathMap[roleValue]) {
        redirectPath = this.rolePathMap[roleValue]
      }
    }

    // 4. Return success
    return Result.ok({
      success: true,
      userId,
      email,
      accessToken,
      refreshToken,
      expiresAt,
      profile,
      redirectPath,
    })
  }
}
