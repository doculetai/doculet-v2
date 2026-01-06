/**
 * Archive Document Command
 *
 * Archives a document, revoking all active share links.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to archive a document
 */
export class ArchiveDocumentCommand extends BaseCommand<void> {
  readonly commandType = 'document.archiveDocument'

  constructor(
    readonly documentId: string,
    readonly archivedBy: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ArchiveDocumentCommand
 */
export class ArchiveDocumentHandler
  implements ICommandHandler<ArchiveDocumentCommand, void>
{
  readonly handlesCommand = 'document.archiveDocument'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: ArchiveDocumentCommand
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

    // 2. Load document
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

    // 3. Authorization check
    if (document.userId.value !== command.archivedBy) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to archive this document'
        )
      )
    }

    // 4. Archive document (domain operation)
    const archiveResult = document.archive(command.archivedBy)
    if (!Result.isOk(archiveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot archive document: ${archiveResult.error.message}`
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
