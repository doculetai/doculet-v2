/**
 * Record Share Link Access Command
 *
 * Records when someone accesses a document via a share link.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Command to record share link access
 */
export class RecordShareLinkAccessCommand extends BaseCommand<void> {
  readonly commandType = 'document.recordShareLinkAccess'

  constructor(
    readonly shareToken: string,
    readonly viewerEmail?: string,
    readonly viewerIp?: string,
    readonly userAgent?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RecordShareLinkAccessCommand
 */
export class RecordShareLinkAccessHandler
  implements ICommandHandler<RecordShareLinkAccessCommand, void>
{
  readonly handlesCommand = 'document.recordShareLinkAccess'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: RecordShareLinkAccessCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Find document by share token
    const documentResult = await this.repository.findByShareToken(command.shareToken)
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          'Share link not found or expired'
        )
      )
    }
    const document = documentResult.value

    // 2. Find the share link
    const shareLink = document.getShareLinkByToken(command.shareToken)
    if (!shareLink) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          'Share link not found'
        )
      )
    }

    // 3. Check if share link is still valid
    if (!shareLink.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Share link has been revoked'
        )
      )
    }

    if (shareLink.isExpired) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Share link has expired'
        )
      )
    }

    // 4. Record access (domain operation)
    const recordResult = document.recordShareLinkAccess(
      shareLink.id.value,
      command.viewerEmail,
      command.viewerIp,
      command.userAgent
    )
    if (!Result.isOk(recordResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot record access: ${recordResult.error.message}`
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
