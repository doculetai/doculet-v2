/**
 * Add Document Version Command
 *
 * Adds a new version to an existing document (re-upload).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { FileHash } from '@/domain/document/value-objects/file-hash'
import type { VersionReason } from '@/domain/document/entities/document-version'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to add a new document version
 */
export class AddDocumentVersionCommand extends BaseCommand<string> {
  readonly commandType = 'document.addVersion'

  constructor(
    readonly documentId: string,
    readonly uploadedBy: string,
    readonly fileName: string,
    readonly fileSizeBytes: number,
    readonly mimeType: string,
    readonly storageKey: string,
    readonly fileHash: string,
    readonly reason: VersionReason,
    readonly notes?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for AddDocumentVersionCommand
 */
export class AddDocumentVersionHandler
  implements ICommandHandler<AddDocumentVersionCommand, string>
{
  readonly handlesCommand = 'document.addVersion'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: AddDocumentVersionCommand
  ): Promise<Result<string, ApplicationError>> {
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

    // 2. Validate file hash
    const hashResult = FileHash.create(command.fileHash, 'sha256')
    if (!Result.isOk(hashResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid file hash: ${hashResult.error.message}`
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
    if (document.userId.value !== command.uploadedBy) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to add version to this document'
        )
      )
    }

    // 5. Add version (domain operation)
    const versionResult = document.addVersion({
      fileName: command.fileName,
      fileSizeBytes: command.fileSizeBytes,
      mimeType: command.mimeType,
      storageKey: command.storageKey,
      fileHash: hashResult.value,
      uploadedBy: command.uploadedBy,
      reason: command.reason,
      notes: command.notes,
    })

    if (!Result.isOk(versionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot add version: ${versionResult.error.message}`
        )
      )
    }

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

    return Result.ok(versionResult.value.id.value)
  }
}
