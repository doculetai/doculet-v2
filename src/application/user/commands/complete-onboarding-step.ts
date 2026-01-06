/**
 * Complete Onboarding Step Command
 *
 * Marks an onboarding step as completed.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result, type DomainError } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { PhoneNumber } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import { createConsoleLogger } from '@/infrastructure/logging'

/**
 * Supported onboarding steps
 */
export type OnboardingStepType =
  | 'verify_email'
  | 'verify_phone'
  | 'verify_identity'
  | 'complete_profile'
  | 'student_data'
  | 'sponsor_data'
  | 'university_data'

/**
 * Command to complete an onboarding step
 */
export class CompleteOnboardingStepCommand extends BaseCommand<void> {
  readonly commandType = 'user.completeOnboardingStep'

  constructor(
    readonly userId: string,
    readonly step: OnboardingStepType,
    readonly data?: Record<string, unknown>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CompleteOnboardingStepCommand
 */
export class CompleteOnboardingStepHandler
  implements ICommandHandler<CompleteOnboardingStepCommand, void>
{
  readonly handlesCommand = 'user.completeOnboardingStep'

  constructor(private readonly repository: IUserRepository) {}

  async execute(
    command: CompleteOnboardingStepCommand
  ): Promise<Result<void, ApplicationError>> {
    const logger = createConsoleLogger({
      userId: command.userId,
      operation: 'CompleteOnboardingStep',
      step: command.step,
    })
    const startTime = Date.now()

    logger.info('Executing CompleteOnboardingStep command', {
      userId: command.userId,
      step: command.step,
      hasData: !!command.data,
      dataKeys: command.data ? Object.keys(command.data) : [],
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

    // 2. Validate step type
    const validSteps: OnboardingStepType[] = [
      'verify_email',
      'verify_phone',
      'verify_identity',
      'complete_profile',
      'student_data',
      'sponsor_data',
      'university_data',
    ]
    if (!validSteps.includes(command.step)) {
      logger.error('Invalid onboarding step', undefined, {
        step: command.step,
        validSteps,
        duration: Date.now() - startTime,
      })
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid onboarding step: ${command.step}`
        )
      )
    }

    logger.debug('Step validation passed', { step: command.step })

    // 3. Load the user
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
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found: ${command.userId}`
        )
      )
    }

    const user = userResult.value
    logger.debug('User loaded successfully', {
      userId: user.id.value,
      loadDuration,
      currentStatus: user.status.value,
      onboardingStatus: {
        emailVerified: user.onboarding.emailVerified,
        profileCompleted: user.onboarding.profileCompleted,
        phoneVerified: user.onboarding.phoneVerified,
        identityVerified: user.onboarding.identityVerified,
        roleSpecificCompleted: user.onboarding.roleSpecificCompleted,
      },
    })

    // 4. Execute the appropriate domain operation based on step
    let stepResult: Result<void, DomainError>
    const stepStartTime = Date.now()

    switch (command.step) {
      case 'verify_email':
        logger.debug('Executing verify_email step')
        stepResult = user.verifyEmail()
        break

      case 'verify_phone': {
        logger.debug('Executing verify_phone step', {
          hasPhoneData: !!command.data?.phone,
        })
        // Phone should be set before verification
        const phoneData = command.data?.phone as string | undefined
        if (phoneData) {
          const phoneResult = PhoneNumber.create(phoneData)
          if (Result.isOk(phoneResult)) {
            logger.debug('Phone number created successfully, updating user')
            user.updatePhone(phoneResult.value)
          } else {
            logger.warn('Invalid phone number format', {
              phoneData,
              error: phoneResult.error.message,
            })
          }
        }
        stepResult = user.verifyPhone()
        break
      }

      case 'verify_identity':
        logger.debug('Executing verify_identity step')
        stepResult = user.markIdentityVerified()
        break

      case 'complete_profile':
        logger.debug('Executing complete_profile step', {
          hasFirstName: !!command.data?.firstName,
          hasLastName: !!command.data?.lastName,
          dataKeys: Object.keys(command.data || {}),
        })
        stepResult = user.updateProfile({
          firstName: command.data?.firstName as string,
          lastName: command.data?.lastName as string,
          ...(command.data || {}),
        })
        break

      case 'student_data':
        logger.debug('Executing student_data step', {
          universityTarget: command.data?.universityTarget,
          programOfStudy: command.data?.programOfStudy,
          intendedEnrollmentYear: command.data?.intendedEnrollmentYear,
        })
        stepResult = user.updateStudentData({
          universityTarget: command.data?.universityTarget as string,
          programOfStudy: command.data?.programOfStudy as string,
          intendedEnrollmentYear: command.data?.intendedEnrollmentYear as number,
        })
        break

      case 'sponsor_data':
        logger.debug('Executing sponsor_data step', {
          organizationName: command.data?.organizationName,
          organizationType: command.data?.organizationType,
          relationshipToStudent: command.data?.relationshipToStudent,
        })
        stepResult = user.updateSponsorData({
          relationshipToStudent: command.data?.relationshipToStudent as string,
          organizationName: command.data?.organizationName as string,
          organizationType: command.data?.organizationType as 'individual' | 'company' | 'trust',
        })
        break

      case 'university_data':
        logger.debug('Executing university_data step', {
          institutionName: command.data?.institutionName,
          institutionId: command.data?.institutionId,
          department: command.data?.department,
        })
        stepResult = user.updateUniversityData({
          institutionName: command.data?.institutionName as string,
          institutionId: command.data?.institutionId as string,
          department: command.data?.department as string,
        })
        break

      default:
        logger.error('Unhandled step type', undefined, {
          step: command.step,
          duration: Date.now() - startTime,
        })
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Unhandled step: ${command.step}`
          )
        )
    }

    const stepDuration = Date.now() - stepStartTime

    if (!Result.isOk(stepResult)) {
      logger.error('Domain operation failed', stepResult.error, {
        step: command.step,
        stepDuration,
        duration: Date.now() - startTime,
        errorMessage: stepResult.error.message,
      })
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          stepResult.error.message
        )
      )
    }

    logger.debug('Domain operation succeeded', {
      step: command.step,
      stepDuration,
    })

    // 5. Save changes
    const saveStartTime = Date.now()
    const saveResult = await this.repository.update(user)
    const saveDuration = Date.now() - saveStartTime

    if (!Result.isOk(saveResult)) {
      logger.error('Failed to save user changes', saveResult.error, {
        step: command.step,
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
    logger.info('Onboarding step completed successfully', {
      step: command.step,
      userId: user.id.value,
      totalDuration,
      stepDuration,
      saveDuration,
      loadDuration,
      onboardingStatus: {
        emailVerified: user.onboarding.emailVerified,
        profileCompleted: user.onboarding.profileCompleted,
        phoneVerified: user.onboarding.phoneVerified,
        identityVerified: user.onboarding.identityVerified,
        roleSpecificCompleted: user.onboarding.roleSpecificCompleted,
        completed: user.isOnboardingComplete,
      },
    })

    return Result.ok(undefined)
  }
}
