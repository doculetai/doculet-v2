/**
 * Register Command
 *
 * Creates a new user account with email verification.
 * Uses Supabase Auth for the actual registration, but wraps it in a command
 * to maintain clean architecture boundaries.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Password } from '@/domain/auth'
import type { IUserRepository } from '@/domain/user/repositories'
import { AuthServiceError } from '../errors'

/**
 * Registration result DTO
 */
export interface RegisterResultDTO {
  readonly userId: string
  readonly email: string
  readonly firstName: string
  readonly lastName: string
  readonly role: 'student' | 'sponsor' | 'university'
  readonly requiresEmailVerification: boolean
  readonly message: string
}

/**
 * Auth service interface for registration
 */
export interface IAuthRegistrationService {
  /**
   * Register a new user with Supabase Auth
   */
  signUp(params: {
    email: string
    password: string
    firstName: string
    lastName: string
    role: 'student' | 'sponsor' | 'university'
    emailRedirectTo: string
  }): Promise<Result<{ userId: string; email: string }, AuthServiceError>>

  /**
   * Delete an auth user (for cleanup on profile creation failure)
   */
  deleteUser(userId: string): Promise<Result<void, AuthServiceError>>
}

/**
 * Profile creation service interface
 */
export interface IProfileCreationService {
  /**
   * Create a user profile after auth registration
   */
  createProfile(params: {
    authUserId: string
    email: string
    firstName: string
    lastName: string
    role: 'student' | 'sponsor' | 'university'
  }): Promise<Result<{ profileId: string }, AuthServiceError>>
}

/**
 * Register command input
 */
export class RegisterCommand extends BaseCommand<RegisterResultDTO> {
  readonly commandType = 'auth.register'

  constructor(
    readonly email: string,
    readonly password: string,
    readonly firstName: string,
    readonly lastName: string,
    readonly role: 'student' | 'sponsor' | 'university' = 'student',
    readonly emailRedirectTo: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RegisterCommand
 */
export class RegisterHandler
  implements ICommandHandler<RegisterCommand, RegisterResultDTO>
{
  readonly handlesCommand = 'auth.register'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly authService: IAuthRegistrationService,
    private readonly profileService: IProfileCreationService
  ) {}

  async execute(
    command: RegisterCommand
  ): Promise<Result<RegisterResultDTO, ApplicationError>> {
    // 1. Validate password strength using domain value object
    const passwordResult = Password.create(command.password)
    if (Result.isErr(passwordResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          passwordResult.error.message
        )
      )
    }

    // 2. Validate email format
    const { Email } = await import('@/domain/user/value-objects')
    const emailResult = Email.create(command.email)
    if (Result.isErr(emailResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid email format'
        )
      )
    }

    // 3. Check if email is already registered
    const existingUserResult = await this.userRepository.findByEmail(emailResult.value)
    if (Result.isOk(existingUserResult) && existingUserResult.value) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'An account with this email already exists'
        )
      )
    }

    // 4. Register with auth service
    const authResult = await this.authService.signUp({
      email: command.email,
      password: command.password,
      firstName: command.firstName,
      lastName: command.lastName,
      role: command.role,
      emailRedirectTo: command.emailRedirectTo,
    })

    if (Result.isErr(authResult)) {
      const error = authResult.error
      if (error.message.includes('already registered')) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.CONFLICT,
            'An account with this email already exists'
          )
        )
      }
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.EXTERNAL_SERVICE_ERROR,
          'Failed to create user account'
        )
      )
    }

    const { userId: authUserId, email } = authResult.value

    // 5. Create user profile
    const profileResult = await this.profileService.createProfile({
      authUserId,
      email,
      firstName: command.firstName,
      lastName: command.lastName,
      role: command.role,
    })

    if (Result.isErr(profileResult)) {
      // Cleanup: delete the auth user if profile creation fails
      await this.authService.deleteUser(authUserId)
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to create user profile'
        )
      )
    }

    // 6. Return success
    return Result.ok({
      userId: authUserId,
      email,
      firstName: command.firstName,
      lastName: command.lastName,
      role: command.role,
      requiresEmailVerification: true,
      message: 'Registration successful. Please check your email to verify your account.',
    })
  }
}
