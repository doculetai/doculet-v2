/**
 * Request Documents Command
 *
 * University admin requests additional documents.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'

/**
 * Command to request additional documents
 */
export class RequestDocumentsCommand extends BaseCommand<void> {
  readonly commandType = 'university.requestDocuments'

  constructor(
    readonly applicationId: string,
    readonly reviewerId: string,
    readonly requestedDocuments: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RequestDocumentsCommand
 */
export class RequestDocumentsHandler
  implements ICommandHandler<RequestDocumentsCommand, void>
{
  readonly handlesCommand = 'university.requestDocuments'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    command: RequestDocumentsCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate request
    if (!command.requestedDocuments || command.requestedDocuments.trim().length < 10) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Please specify which documents are needed (minimum 10 characters)'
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

    // 3. Request documents
    const requestResult = application.requestDocuments(
      command.reviewerId,
      command.requestedDocuments.trim()
    )

    if (!Result.isOk(requestResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          requestResult.error.message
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
