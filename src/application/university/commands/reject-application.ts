/**
 * Reject Application Command
 *
 * University admin rejects an application.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'

/**
 * Command to reject an application
 */
export class RejectApplicationCommand extends BaseCommand<void> {
  readonly commandType = 'university.rejectApplication'

  constructor(
    readonly applicationId: string,
    readonly reviewerId: string,
    readonly reason: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RejectApplicationCommand
 */
export class RejectApplicationHandler
  implements ICommandHandler<RejectApplicationCommand, void>
{
  readonly handlesCommand = 'university.rejectApplication'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    command: RejectApplicationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate reason
    if (!command.reason || command.reason.trim().length < 10) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'A rejection reason is required (minimum 10 characters)'
        )
      )
    }

    // 2. Find the application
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

    // 3. Reject the application
    const rejectResult = application.reject(command.reviewerId, command.reason.trim())
    if (!Result.isOk(rejectResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          rejectResult.error.message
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
