/**
 * Create Enrollment Command
 *
 * Creates an enrollment record when a student accepts their offer.
 * This is typically called after an application is accepted.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Enrollment } from '@/domain/university/aggregates/enrollment'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'
import type { IEnrollmentRepository } from '@/domain/university/repositories/enrollment-repository'

/**
 * Command to create an enrollment
 */
export class CreateEnrollmentCommand extends BaseCommand<string> {
  readonly commandType = 'university.createEnrollment'

  constructor(
    readonly applicationId: string,
    readonly studentId: string,
    readonly expectedGraduationDate?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateEnrollmentCommand
 */
export class CreateEnrollmentHandler
  implements ICommandHandler<CreateEnrollmentCommand, string>
{
  readonly handlesCommand = 'university.createEnrollment'

  constructor(
    private readonly enrollmentRepository: IEnrollmentRepository,
    private readonly applicationRepository: IApplicationRepository
  ) {}

  async execute(
    command: CreateEnrollmentCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Find the application
    const applicationId = ApplicationId.fromTrusted(command.applicationId)
    const applicationResult = await this.applicationRepository.findById(applicationId)

    if (!Result.isOk(applicationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Application not found: ${command.applicationId}`
        )
      )
    }

    const application = applicationResult.value

    // 2. Verify the student is authorized
    if (application.studentId.value !== command.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the applicant can create an enrollment for this application'
        )
      )
    }

    // 3. Verify the application is accepted
    if (!application.isAccepted) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Only accepted applications can be enrolled'
        )
      )
    }

    // 4. Check if enrollment already exists
    const enrollmentExists = await this.enrollmentRepository.existsByApplicationId(applicationId)
    if (enrollmentExists) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'An enrollment already exists for this application'
        )
      )
    }

    // 5. Check enrollment deadline if set
    if (application.enrollmentDeadline && new Date() > application.enrollmentDeadline) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'The enrollment deadline has passed'
        )
      )
    }

    // 6. Create the enrollment
    const enrollmentResult = Enrollment.create({
      studentId: UserId.fromTrusted(command.studentId),
      universityId: application.universityId,
      programId: application.programId,
      applicationId: applicationId,
      intake: application.intake,
      expectedGraduationDate: command.expectedGraduationDate,
    })

    if (!Result.isOk(enrollmentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          enrollmentResult.error.message
        )
      )
    }

    const enrollment = enrollmentResult.value

    // 7. Mark application as enrolled
    const markEnrolledResult = application.markEnrolled()
    if (!Result.isOk(markEnrolledResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          markEnrolledResult.error.message
        )
      )
    }

    // 8. Save the enrollment
    const saveResult = await this.enrollmentRepository.save(enrollment)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    // 9. Update the application
    const updateAppResult = await this.applicationRepository.update(application)
    if (!Result.isOk(updateAppResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          updateAppResult.error.message
        )
      )
    }

    return Result.ok(enrollment.id.value)
  }
}
