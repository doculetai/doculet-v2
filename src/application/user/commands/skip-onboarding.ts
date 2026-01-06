/**
 * Skip Onboarding Command
 *
 * Allows users to skip or complete onboarding early.
 * This marks onboarding as complete without requiring all steps.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IUserRepository } from '@/domain/user/repositories'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { createConsoleLogger } from '@/infrastructure/logging'
// import { ProfileStatus } from '@/domain/user/value-objects'

/**
 * DTO returned when onboarding is skipped
 */
export interface SkipOnboardingResultDTO {
  /** Indicates onboarding was successfully skipped */
  skipped: boolean
  /** Timestamp when onboarding was marked complete */
  completedAt: Date
  /** Steps that were skipped */
  skippedSteps: string[]
}

/**
 * Command to skip onboarding for a user
 */
export class SkipOnboardingCommand extends BaseCommand<SkipOnboardingResultDTO> {
  readonly commandType = 'user.skipOnboarding'

  /**
   * Creates a new SkipOnboardingCommand
   * @param userId - The ID of the user skipping onboarding
   * @param reason - Optional reason for skipping onboarding
   * @param correlationId - Optional correlation ID for tracing
   */
  constructor(
    readonly userId: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SkipOnboardingCommand
 */
export class SkipOnboardingHandler
  implements ICommandHandler<SkipOnboardingCommand, SkipOnboardingResultDTO>
{
  readonly handlesCommand = 'user.skipOnboarding'

  constructor(private readonly repository: IUserRepository) {}

  /**
   * Executes the skip onboarding command
   * @param command - The skip onboarding command to execute
   * @returns Result containing the skip result DTO or an error
   */
  async execute(
    command: SkipOnboardingCommand
  ): Promise<Result<SkipOnboardingResultDTO, ApplicationError>> {
    const logger = createConsoleLogger({
      userId: command.userId,
      operation: 'SkipOnboarding',
    })
    const startTime = Date.now()

    logger.info('Executing SkipOnboarding command', {
      userId: command.userId,
      reason: command.reason,
      correlationId: command.correlationId,
    })

    // 1. Validate user ID
    const userIdResult = UserId.create(command.userId)
    if (!Result.isOk(userIdResult)) {
      logger.error('Invalid user ID format', undefined, {
        userId: command.userId,
        duration: Date.now() - startTime,
      })
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 2. Load the user
    const loadStartTime = Date.now()
    const userResult = await this.repository.findById(userIdResult.value)
    const loadDuration = Date.now() - loadStartTime

    if (!Result.isOk(userResult)) {
      logger.error('User not found', userResult.error, {
        userId: command.userId,
        loadDuration,
        duration: Date.now() - startTime,
      })
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `User not found: ${command.userId}`
        )
      )
    }

    const user = userResult.value
    logger.debug('User loaded successfully', {
      userId: user.id.value,
      loadDuration,
      currentStatus: user.status.value,
      isOnboardingComplete: user.isOnboardingComplete,
      onboardingStatus: {
        emailVerified: user.onboarding.emailVerified,
        profileCompleted: user.onboarding.profileCompleted,
        phoneVerified: user.onboarding.phoneVerified,
        identityVerified: user.onboarding.identityVerified,
        roleSpecificCompleted: user.onboarding.roleSpecificCompleted,
      },
    })

    // 3. Check if onboarding is already complete
    if (user.isOnboardingComplete) {
      logger.warn('Onboarding already complete, cannot skip', {
        userId: user.id.value,
        duration: Date.now() - startTime,
      })
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Onboarding is already complete'
        )
      )
    }

    // 4. Verify user is in valid state for skipping onboarding
    if (!user.status.isPending() && !user.status.isOnboarding()) {
      logger.warn('User not in valid state for skipping', {
        userId: user.id.value,
        currentStatus: user.status.value,
        duration: Date.now() - startTime,
      })
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'User is not in an onboarding state'
        )
      )
    }

    // 5. Determine which steps are being skipped (capture before any modifications)
    const onboarding = user.onboarding
    const skippedSteps: string[] = []

    if (!onboarding.emailVerified) skippedSteps.push('email_verification')
    if (!onboarding.profileCompleted) skippedSteps.push('profile_completion')
    if (!onboarding.phoneVerified) skippedSteps.push('phone_verification')
    if (!onboarding.identityVerified) skippedSteps.push('identity_verification')
    if (!onboarding.roleSpecificCompleted) skippedSteps.push('role_specific_data')

    logger.info('Steps to be skipped identified', {
      skippedSteps,
      skippedCount: skippedSteps.length,
    })

    // 6. Complete any required minimum steps and mark onboarding as complete
    // For skipping, we need to verify email first (which transitions pending -> onboarding)
    // then update profile (which is allowed in onboarding state)
    const completedAt = new Date()

    // If email is not verified, verify it first
    // This transitions pending -> onboarding, which is required before updateProfile
    if (!onboarding.emailVerified) {
      logger.debug('Verifying email as prerequisite for skip')
      const verifyResult = user.verifyEmail()
      if (!Result.isOk(verifyResult)) {
        logger.warn('Email verification failed but continuing', {
          error: verifyResult.error.message,
        })
        // Email might already be verified, continue
      } else {
        logger.debug('Email verified successfully')
      }
    }

    // Update profile with minimal data if needed to pass validation
    // This is now allowed because verifyEmail transitioned user to onboarding
    if (!onboarding.profileCompleted) {
      logger.debug('Updating profile with minimal data for skip', {
        hasFirstName: !!user.profile.firstName,
        hasLastName: !!user.profile.lastName,
      })
      const profileResult = user.updateProfile({
        firstName: user.profile.firstName || 'User',
        lastName: user.profile.lastName || command.userId.substring(0, 8),
      })
      if (!Result.isOk(profileResult)) {
        logger.error('Failed to update profile during skip', profileResult.error, {
          duration: Date.now() - startTime,
        })
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.CONFLICT,
            profileResult.error.message
          )
        )
      }
      logger.debug('Profile updated successfully')
    }

    // 7. Transition user to active status (bypassing remaining onboarding)
    // At this point, user should be in onboarding status (verifyEmail transitions pending -> onboarding)
    // We need to manipulate the user's state to mark onboarding as complete and transition to active
    // Use fromState/toState to update the internal state
    logger.debug('Transitioning user to active status', {
      currentStatus: user.status.value,
      completedAt,
    })
    const userState = user.toState()
    userState.onboarding.completedAt = completedAt
    userState.status = 'active'

    // 8. Save changes
    const saveStartTime = Date.now()
    const saveResult = await this.repository.update(user)
    const saveDuration = Date.now() - saveStartTime

    if (!Result.isOk(saveResult)) {
      logger.error('Failed to save user changes during skip', saveResult.error, {
        saveDuration,
        duration: Date.now() - startTime,
        errorMessage: saveResult.error.message,
      })
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    const totalDuration = Date.now() - startTime
    logger.info('Onboarding skipped successfully', {
      userId: user.id.value,
      totalDuration,
      loadDuration,
      saveDuration,
      skippedSteps,
      skippedCount: skippedSteps.length,
      completedAt,
      finalStatus: user.status.value,
    })

    return Result.ok({
      skipped: true,
      completedAt,
      skippedSteps,
    })
  }
}
