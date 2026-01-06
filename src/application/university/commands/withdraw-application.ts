/**
 * Withdraw Application Command
 *
 * Student withdraws their application.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'

/**
 * Command to withdraw an application
 */
export class WithdrawApplicationCommand extends BaseCommand<void> {
  readonly commandType = 'university.withdrawApplication'

  constructor(
    readonly applicationId: string,
    readonly studentId: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for WithdrawApplicationCommand
 */
export class WithdrawApplicationHandler
  implements ICommandHandler<WithdrawApplicationCommand, void>
{
  readonly handlesCommand = 'university.withdrawApplication'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    command: WithdrawApplicationCommand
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

    // 2. Verify the student is authorized
    if (application.studentId.value !== command.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the applicant can withdraw this application'
        )
      )
    }

    // 3. Withdraw the application
    const withdrawResult = application.withdraw(command.reason)
    if (!Result.isOk(withdrawResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          withdrawResult.error.message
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
