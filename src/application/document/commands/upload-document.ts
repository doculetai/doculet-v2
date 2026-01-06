/**
 * Upload Document Command
 *
 * Creates a new document record from an uploaded file.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Document } from '@/domain/document/aggregates/document'
import { DocumentType, type DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import { FileHash } from '@/domain/document/value-objects/file-hash'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to upload a new document
 */
export class UploadDocumentCommand extends BaseCommand<string> {
  readonly commandType = 'document.upload'

  constructor(
    readonly userId: string,
    readonly documentType: DocumentTypeValue,
    readonly fileName: string,
    readonly fileSizeBytes: number,
    readonly mimeType: string,
    readonly storageKey: string,
    readonly fileHash: string,
    readonly name?: string,
    readonly description?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UploadDocumentCommand
 */
export class UploadDocumentHandler
  implements ICommandHandler<UploadDocumentCommand, string>
{
  readonly handlesCommand = 'document.upload'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: UploadDocumentCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(command.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid user ID: ${userIdResult.error.message}`
        )
      )
    }
    const userId = userIdResult.value

    // 2. Validate document type
    const docTypeResult = DocumentType.create(command.documentType)
    if (!Result.isOk(docTypeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid document type: ${docTypeResult.error.message}`
        )
      )
    }
    const documentType = docTypeResult.value

    // 3. Validate file hash
    const hashResult = FileHash.create(command.fileHash, 'sha256')
    if (!Result.isOk(hashResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid file hash: ${hashResult.error.message}`
        )
      )
    }
    const fileHash = hashResult.value

    // 4. Create the document aggregate
    const documentResult = Document.create({
      userId,
      documentType,
      fileName: command.fileName,
      fileSizeBytes: command.fileSizeBytes,
      mimeType: command.mimeType,
      storageKey: command.storageKey,
      fileHash,
      name: command.name,
      description: command.description,
    })

    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          documentResult.error.message
        )
      )
    }

    const document = documentResult.value

    // 5. Save the document
    const saveResult = await this.repository.save(document)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save document: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok(document.id.value)
  }
}
