/**
 * Reject Document Command
 *
 * Rejects a document with a reason.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to reject a document
 */
export class RejectDocumentCommand extends BaseCommand<void> {
  readonly commandType = 'document.rejectDocument'

  constructor(
    readonly documentId: string,
    readonly reason: string,
    readonly rejectedBy: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RejectDocumentCommand
 */
export class RejectDocumentHandler
  implements ICommandHandler<RejectDocumentCommand, void>
{
  readonly handlesCommand = 'document.rejectDocument'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: RejectDocumentCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate document ID
    const docIdResult = DocumentId.create(command.documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID format'
        )
      )
    }

    // 2. Validate reason
    if (!command.reason || command.reason.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Rejection reason is required'
        )
      )
    }

    // 3. Load document
    const documentResult = await this.repository.findById(docIdResult.value)
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Document not found: ${command.documentId}`
        )
      )
    }
    const document = documentResult.value

    // 4. Reject document (domain operation)
    const rejectResult = document.reject(command.reason)
    if (!Result.isOk(rejectResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot reject document: ${rejectResult.error.message}`
        )
      )
    }

    // 5. Save changes
    const updateResult = await this.repository.update(document)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update document: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}
