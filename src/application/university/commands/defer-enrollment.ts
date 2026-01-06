/**
 * Defer Enrollment Command
 *
 * Student defers their enrollment to a future intake.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { EnrollmentId } from '@/domain/university/value-objects/enrollment-id'
import { Intake, type IntakeSeason } from '@/domain/university/value-objects/intake'
import type { IEnrollmentRepository } from '@/domain/university/repositories/enrollment-repository'

/**
 * Command to defer an enrollment
 */
export class DeferEnrollmentCommand extends BaseCommand<void> {
  readonly commandType = 'university.deferEnrollment'

  constructor(
    readonly enrollmentId: string,
    readonly studentId: string,
    readonly deferToSeason: IntakeSeason,
    readonly deferToYear: number,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DeferEnrollmentCommand
 */
export class DeferEnrollmentHandler
  implements ICommandHandler<DeferEnrollmentCommand, void>
{
  readonly handlesCommand = 'university.deferEnrollment'

  constructor(private readonly repository: IEnrollmentRepository) {}

  async execute(
    command: DeferEnrollmentCommand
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
          'Only the enrolled student can defer this enrollment'
        )
      )
    }

    // 3. Check if already deferred
    if (enrollment.isDeferred) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This enrollment is already deferred'
        )
      )
    }

    // 4. Create the deferred intake
    const intakeResult = Intake.create({
      season: command.deferToSeason,
      year: command.deferToYear,
    })

    if (!Result.isOk(intakeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid intake: ${intakeResult.error.message}`
        )
      )
    }

    // 5. Defer the enrollment
    const deferResult = enrollment.defer(intakeResult.value, command.reason)
    if (!Result.isOk(deferResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          deferResult.error.message
        )
      )
    }

    // 6. Save the updated enrollment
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
