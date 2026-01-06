/**
 * Update Document Metadata Command
 *
 * Updates document metadata (name, description).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to update document metadata
 */
export class UpdateDocumentMetadataCommand extends BaseCommand<void> {
  readonly commandType = 'document.updateMetadata'

  constructor(
    readonly documentId: string,
    readonly updatedBy: string,
    readonly name?: string,
    readonly description?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdateDocumentMetadataCommand
 */
export class UpdateDocumentMetadataHandler
  implements ICommandHandler<UpdateDocumentMetadataCommand, void>
{
  readonly handlesCommand = 'document.updateMetadata'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: UpdateDocumentMetadataCommand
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

    // 2. Check that at least one field is being updated
    if (command.name === undefined && command.description === undefined) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'At least one field must be provided for update'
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

    // 4. Authorization check
    if (document.userId.value !== command.updatedBy) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to update this document'
        )
      )
    }

    // 5. Update metadata (domain operation)
    document.updateMetadata(
      {
        name: command.name,
        description: command.description,
      },
      command.updatedBy
    )

    // 6. Save changes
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
