/**
 * Mark Document Verified Command
 *
 * Marks a document as verified with verification and certificate references.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to mark a document as verified
 */
export class MarkDocumentVerifiedCommand extends BaseCommand<void> {
  readonly commandType = 'document.markVerified'

  constructor(
    readonly documentId: string,
    readonly verificationId: string,
    readonly trustScore: number,
    readonly certificateId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkDocumentVerifiedCommand
 */
export class MarkDocumentVerifiedHandler
  implements ICommandHandler<MarkDocumentVerifiedCommand, void>
{
  readonly handlesCommand = 'document.markVerified'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: MarkDocumentVerifiedCommand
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

    // 2. Validate trust score
    if (command.trustScore < 0 || command.trustScore > 100) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Trust score must be between 0 and 100'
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

    // 4. Mark as verified (domain operation)
    const verifyResult = document.markVerified(
      command.verificationId,
      command.trustScore,
      command.certificateId
    )
    if (!Result.isOk(verifyResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot mark document as verified: ${verifyResult.error.message}`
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
