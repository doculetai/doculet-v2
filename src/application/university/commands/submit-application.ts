/**
 * Submit Application Command
 *
 * Student submits an application for review.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'

/**
 * Command to submit an application
 */
export class SubmitApplicationCommand extends BaseCommand<void> {
  readonly commandType = 'university.submitApplication'

  constructor(
    readonly applicationId: string,
    readonly studentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SubmitApplicationCommand
 */
export class SubmitApplicationHandler
  implements ICommandHandler<SubmitApplicationCommand, void>
{
  readonly handlesCommand = 'university.submitApplication'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    command: SubmitApplicationCommand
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
          'Only the applicant can submit this application'
        )
      )
    }

    // 3. Validate application has required documents
    if (application.attachedDocumentIds.length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Please attach at least one document before submitting'
        )
      )
    }

    // 4. Submit the application
    const submitResult = application.submit()
    if (!Result.isOk(submitResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          submitResult.error.message
        )
      )
    }

    // 5. Save the updated application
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
