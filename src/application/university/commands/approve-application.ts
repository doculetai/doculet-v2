/**
 * Approve Application Command
 *
 * University admin approves an application.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'

/**
 * Command to approve an application
 */
export class ApproveApplicationCommand extends BaseCommand<void> {
  readonly commandType = 'university.approveApplication'

  constructor(
    readonly applicationId: string,
    readonly reviewerId: string,
    readonly conditions?: string,
    readonly enrollmentDeadlineDays?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ApproveApplicationCommand
 */
export class ApproveApplicationHandler
  implements ICommandHandler<ApproveApplicationCommand, void>
{
  readonly handlesCommand = 'university.approveApplication'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    command: ApproveApplicationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Find the application
    const id = ApplicationId.fromTrusted(command.applicationId)
    const applicationResult = await this.repository.findById(id)

    if (!Result.isOk(applicationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Application not found: ${command.applicationId}`
        )
      )
    }

    const application = applicationResult.value

    // 2. Calculate enrollment deadline
    const deadlineDays = command.enrollmentDeadlineDays ?? 30
    const enrollmentDeadline = new Date()
    enrollmentDeadline.setDate(enrollmentDeadline.getDate() + deadlineDays)

    // 3. Accept the application
    const acceptResult = application.accept(
      command.reviewerId,
      {
        enrollmentDeadline,
        conditions: command.conditions,
      }
    )

    if (!Result.isOk(acceptResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          acceptResult.error.message
        )
      )
    }

    // 4. Save the updated application
    const saveResult = await this.repository.update(application)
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
