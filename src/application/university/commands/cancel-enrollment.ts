/**
 * Cancel Enrollment Command
 *
 * Student or university cancels/withdraws from an enrollment.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { EnrollmentId } from '@/domain/university/value-objects/enrollment-id'
import type { IEnrollmentRepository } from '@/domain/university/repositories/enrollment-repository'

/**
 * Command to cancel an enrollment
 */
export class CancelEnrollmentCommand extends BaseCommand<void> {
  readonly commandType = 'university.cancelEnrollment'

  constructor(
    readonly enrollmentId: string,
    readonly actorId: string,
    readonly initiatedBy: 'student' | 'university',
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CancelEnrollmentCommand
 */
export class CancelEnrollmentHandler
  implements ICommandHandler<CancelEnrollmentCommand, void>
{
  readonly handlesCommand = 'university.cancelEnrollment'

  constructor(private readonly repository: IEnrollmentRepository) {}

  async execute(
    command: CancelEnrollmentCommand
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

    // 2. Verify authorization based on initiator
    if (command.initiatedBy === 'student') {
      if (enrollment.studentId.value !== command.actorId) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_UNAUTHORIZED,
            'Only the enrolled student can withdraw from this enrollment'
          )
        )
      }
    }
    // University actors are authorized via API route middleware

    // 3. Check if already withdrawn
    if (enrollment.isWithdrawn) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This enrollment has already been cancelled'
        )
      )
    }

    // 4. Check if already completed
    if (enrollment.isCompleted) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Cannot cancel a completed enrollment'
        )
      )
    }

    // 5. Withdraw from the enrollment
    const withdrawResult = enrollment.withdraw(command.reason, command.initiatedBy)
    if (!Result.isOk(withdrawResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          withdrawResult.error.message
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
