/**
 * Request Password Reset Command
 *
 * Initiates a password reset flow by generating a reset token
 * and sending it to the user's email.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { PasswordResetRequestedEvent as _PasswordResetRequestedEvent } from '@/domain/auth/events/auth-events'
import type { IUserRepository } from '@/domain/user/repositories'
import type { PasswordResetRequestDTO } from '../dto/auth-dto'

/**
 * Password reset token structure
 */
export interface PasswordResetToken {
  token: string
  userId: string
  email: string
  expiresAt: Date
  used: boolean
  createdAt: Date
}

/**
 * Password reset token repository interface
 */
export interface IPasswordResetTokenRepository {
  create(userId: string, email: string): Promise<PasswordResetToken>
  findByToken(token: string): Promise<PasswordResetToken | null>
  markAsUsed(token: string): Promise<void>
  deleteByUserId(userId: string): Promise<void>
  deleteExpired(): Promise<number>
}

/**
 * Email service interface
 */
export interface IEmailService {
  sendPasswordResetEmail(
    email: string,
    resetToken: string,
    expiresIn: number
  ): Promise<void>
  sendMagicLinkEmail(
    email: string,
    magicLinkToken: string,
    expiresIn: number
  ): Promise<void>
}

/**
 * Request password reset command input
 */
export class RequestPasswordResetCommand extends BaseCommand<PasswordResetRequestDTO> {
  readonly commandType = 'auth.request_password_reset'

  constructor(
    readonly email: string,
    readonly ipAddress?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RequestPasswordResetCommand
 */
export class RequestPasswordResetHandler
  implements ICommandHandler<RequestPasswordResetCommand, PasswordResetRequestDTO>
{
  readonly handlesCommand = 'auth.request_password_reset'

  private readonly TOKEN_EXPIRY_MINUTES = 30

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly resetTokenRepository: IPasswordResetTokenRepository,
    private readonly emailService: IEmailService
  ) {}

  async execute(
    command: RequestPasswordResetCommand
  ): Promise<Result<PasswordResetRequestDTO, ApplicationError>> {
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
          'If an account exists with this email, a password reset link has been sent.',
      })
    }

    // 2. Find user by email
    const userResult = await this.userRepository.findByEmail(emailResult.value)

    // Always return success to prevent email enumeration
    const successResponse: PasswordResetRequestDTO = {
      sent: true,
      email: command.email,
      expiresIn: this.TOKEN_EXPIRY_MINUTES * 60,
      message:
        'If an account exists with this email, a password reset link has been sent.',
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

    // 4. Delete any existing reset tokens for this user
    await this.resetTokenRepository.deleteByUserId(user.id.value)

    // 5. Create a new reset token
    const resetToken = await this.resetTokenRepository.create(
      user.id.value,
      command.email
    )

    // 6. Send password reset email
    try {
      await this.emailService.sendPasswordResetEmail(
        command.email,
        resetToken.token,
        this.TOKEN_EXPIRY_MINUTES * 60
      )
    } catch (error) {
      // Log error but don't expose it to prevent enumeration
      console.error('Failed to send password reset email:', error)
    }

    return Result.ok(successResponse)
  }
}
