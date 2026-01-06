/**
 * Revoke Share Link Command
 *
 * Revokes an existing share link for a document.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to revoke a share link
 */
export class RevokeShareLinkCommand extends BaseCommand<void> {
  readonly commandType = 'document.revokeShareLink'

  constructor(
    readonly documentId: string,
    readonly shareLinkId: string,
    readonly revokedBy: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RevokeShareLinkCommand
 */
export class RevokeShareLinkHandler
  implements ICommandHandler<RevokeShareLinkCommand, void>
{
  readonly handlesCommand = 'document.revokeShareLink'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: RevokeShareLinkCommand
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
    if (document.userId.value !== command.revokedBy) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to revoke this share link'
        )
      )
    }

    // 4. Verify share link exists
    const shareLink = document.getShareLinkById(command.shareLinkId)
    if (!shareLink) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Share link not found: ${command.shareLinkId}`
        )
      )
    }

    // 5. Revoke share link (domain operation)
    const revokeResult = document.revokeShareLink(command.shareLinkId, command.revokedBy)
    if (!Result.isOk(revokeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot revoke share link: ${revokeResult.error.message}`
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

    return Result.ok(undefined)
  }
}
