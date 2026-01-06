/**
 * Update Application Command
 *
 * Student updates a draft application (attach/remove documents).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'

/**
 * Command to update a draft application
 */
export class UpdateApplicationCommand extends BaseCommand<void> {
  readonly commandType = 'university.updateApplication'

  constructor(
    readonly applicationId: string,
    readonly studentId: string,
    readonly updates: {
      attachDocuments?: Array<{ documentId: string; documentType: string }>
      removeDocuments?: string[]
    },
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdateApplicationCommand
 */
export class UpdateApplicationHandler
  implements ICommandHandler<UpdateApplicationCommand, void>
{
  readonly handlesCommand = 'university.updateApplication'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    command: UpdateApplicationCommand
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
          'Only the applicant can update this application'
        )
      )
    }

    // 3. Check if application is still editable
    if (!application.canEdit) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Only draft applications can be edited'
        )
      )
    }

    const updates = command.updates

    // 4. Remove documents if requested
    if (updates.removeDocuments && updates.removeDocuments.length > 0) {
      for (const documentId of updates.removeDocuments) {
        const removeResult = application.removeDocument(documentId)
        if (!Result.isOk(removeResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              removeResult.error.message
            )
          )
        }
      }
    }

    // 5. Attach documents if requested
    if (updates.attachDocuments && updates.attachDocuments.length > 0) {
      for (const doc of updates.attachDocuments) {
        const attachResult = application.attachDocument(doc.documentId, doc.documentType)
        if (!Result.isOk(attachResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_VALIDATION_ERROR,
              attachResult.error.message
            )
          )
        }
      }
    }

    // 6. Save the updated application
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
