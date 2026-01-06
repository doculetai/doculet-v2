/**
 * Confirm Enrollment Command
 *
 * Student confirms and activates their enrollment.
 * This transitions the enrollment from pending to active.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { EnrollmentId } from '@/domain/university/value-objects/enrollment-id'
import type { IEnrollmentRepository } from '@/domain/university/repositories/enrollment-repository'

/**
 * Command to confirm an enrollment
 */
export class ConfirmEnrollmentCommand extends BaseCommand<void> {
  readonly commandType = 'university.confirmEnrollment'

  constructor(
    readonly enrollmentId: string,
    readonly studentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ConfirmEnrollmentCommand
 */
export class ConfirmEnrollmentHandler
  implements ICommandHandler<ConfirmEnrollmentCommand, void>
{
  readonly handlesCommand = 'university.confirmEnrollment'

  constructor(private readonly repository: IEnrollmentRepository) {}

  async execute(
    command: ConfirmEnrollmentCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Find the enrollment
    const id = EnrollmentId.fromTrusted(command.enrollmentId)
    const enrollmentResult = await this.repository.findById(id)

    if (!Result.isOk(enrollmentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Enrollment not found: ${command.enrollmentId}`
        )
      )
    }

    const enrollment = enrollmentResult.value

    // 2. Verify the student is authorized
    if (enrollment.studentId.value !== command.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the enrolled student can confirm this enrollment'
        )
      )
    }

    // 3. Check if already active
    if (enrollment.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This enrollment is already confirmed'
        )
      )
    }

    // 4. Activate the enrollment
    const activateResult = enrollment.activate()
    if (!Result.isOk(activateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          activateResult.error.message
        )
      )
    }

    // 5. Save the updated enrollment
    const saveResult = await this.repository.update(enrollment)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
