/**
 * Waitlist Application Command
 *
 * University admin puts an application on waitlist.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'

/**
 * Command to waitlist an application
 */
export class WaitlistApplicationCommand extends BaseCommand<void> {
  readonly commandType = 'university.waitlistApplication'

  constructor(
    readonly applicationId: string,
    readonly reviewerId: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for WaitlistApplicationCommand
 */
export class WaitlistApplicationHandler
  implements ICommandHandler<WaitlistApplicationCommand, void>
{
  readonly handlesCommand = 'university.waitlistApplication'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    command: WaitlistApplicationCommand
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

    // 2. Waitlist the application
    const waitlistResult = application.waitlist(command.reviewerId, command.reason)
    if (!Result.isOk(waitlistResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          waitlistResult.error.message
        )
      )
    }

    // 3. Save the updated application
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
