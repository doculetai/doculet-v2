/**
 * Request Magic Link Command
 *
 * Initiates a passwordless login flow by generating a magic link token
 * and sending it to the user's email.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { MagicLinkToken } from '@/domain/auth/value-objects/magic-link-token'
import type { MagicLinkRequestedEvent as _MagicLinkRequestedEvent } from '@/domain/auth/events/auth-events'
import type { IUserRepository } from '@/domain/user/repositories'
import type { MagicLinkRequestDTO } from '../dto/auth-dto'

/**
 * Magic link token structure for persistence
 */
export interface MagicLinkTokenRecord {
  token: string
  userId: string
  email: string
  expiresAt: Date
  used: boolean
  createdAt: Date
}

/**
 * Magic link token repository interface
 */
export interface IMagicLinkTokenRepository {
  /**
   * Create a new magic link token
   */
  create(userId: string, email: string, token: MagicLinkToken): Promise<MagicLinkTokenRecord>

  /**
   * Find a token by its value
   */
  findByToken(token: string): Promise<MagicLinkTokenRecord | null>

  /**
   * Mark a token as used
   */
  markAsUsed(token: string): Promise<void>

  /**
   * Delete all tokens for a user
   */
  deleteByUserId(userId: string): Promise<void>

  /**
   * Delete all expired tokens
   */
  deleteExpired(): Promise<number>
}

/**
 * Email service interface for sending magic links
 */
export interface IMagicLinkEmailService {
  /**
   * Send magic link email to user
   */
  sendMagicLinkEmail(
    email: string,
    magicLinkToken: string,
    expiresIn: number
  ): Promise<void>
}

/**
 * Request magic link command input
 */
export class RequestMagicLinkCommand extends BaseCommand<MagicLinkRequestDTO> {
  readonly commandType = 'auth.request_magic_link'

  constructor(
    readonly email: string,
    readonly ipAddress?: string,
    readonly userAgent?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RequestMagicLinkCommand
 */
export class RequestMagicLinkHandler
  implements ICommandHandler<RequestMagicLinkCommand, MagicLinkRequestDTO>
{
  readonly handlesCommand = 'auth.request_magic_link'

  private readonly TOKEN_EXPIRY_MINUTES = 15

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly magicLinkRepository: IMagicLinkTokenRepository,
    private readonly emailService: IMagicLinkEmailService
  ) {}

  /**
   * Execute the request magic link command
   */
  async execute(
    command: RequestMagicLinkCommand
  ): Promise<Result<MagicLinkRequestDTO, ApplicationError>> {
    // 1. Validate email format
    const { Email } = await import('@/domain/user/value-objects')
    const emailResult = Email.create(command.email)
    if (!Result.isOk(emailResult)) {
      // Return success even for invalid email to prevent email enumeration
      return Result.ok({
        sent: true,
        email: command.email,
        expiresIn: this.TOKEN_EXPIRY_MINUTES * 60,
        message:
          'If an account exists with this email, a magic link has been sent.',
      })
    }

    // 2. Find user by email
    const userResult = await this.userRepository.findByEmail(emailResult.value)

    // Always return success to prevent email enumeration
    const successResponse: MagicLinkRequestDTO = {
      sent: true,
      email: command.email,
      expiresIn: this.TOKEN_EXPIRY_MINUTES * 60,
      message:
        'If an account exists with this email, a magic link has been sent.',
    }

    if (!Result.isOk(userResult)) {
      // User not found, but return success to prevent enumeration
      return Result.ok(successResponse)
    }

    const user = userResult.value

    // 3. Check if user is active
    if (!user.isActive) {
      // Return success but don't send email for inactive accounts
      return Result.ok(successResponse)
    }

    // 4. Generate magic link token
    const tokenResult = MagicLinkToken.generate(command.email)
    if (!Result.isOk(tokenResult)) {
      // Return success to prevent enumeration
      return Result.ok(successResponse)
    }

    // 5. Delete any existing magic link tokens for this user
    await this.magicLinkRepository.deleteByUserId(user.id.value)

    // 6. Persist the new token
    await this.magicLinkRepository.create(
      user.id.value,
      command.email,
      tokenResult.value
    )

    // 7. Send magic link email
    try {
      await this.emailService.sendMagicLinkEmail(
        command.email,
        tokenResult.value.value,
        this.TOKEN_EXPIRY_MINUTES * 60
      )
    } catch (error) {
      // Log error but don't expose it to prevent enumeration
      console.error('Failed to send magic link email:', error)
    }

    return Result.ok(successResponse)
  }
}
