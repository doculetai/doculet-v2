/**
 * Create Share Link Command
 *
 * Creates a new shareable link for a document.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { ShareSettings } from '@/domain/document/value-objects/share-settings'
import type { IDocumentRepository } from '@/domain/document/repositories'

/**
 * Share link settings input
 */
export interface ShareLinkSettingsInput {
  expiresAt?: Date
  maxViews?: number
  requiresEmail?: boolean
  requiresPassword?: boolean
  password?: string
  allowedDomains?: string[]
  showVerificationBadge?: boolean
  showTrustScore?: boolean
  showDocumentDetails?: boolean
}

/**
 * Command to create a share link
 */
export class CreateShareLinkCommand extends BaseCommand<string> {
  readonly commandType = 'document.createShareLink'

  constructor(
    readonly documentId: string,
    readonly requestingUserId: string,
    readonly name?: string,
    readonly settings?: ShareLinkSettingsInput,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Result returned on successful share link creation
 */
export interface CreateShareLinkResult {
  shareLinkId: string
  token: string
}

/**
 * Handler for CreateShareLinkCommand
 */
export class CreateShareLinkHandler
  implements ICommandHandler<CreateShareLinkCommand, string>
{
  readonly handlesCommand = 'document.createShareLink'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    command: CreateShareLinkCommand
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
    if (document.userId.value !== command.requestingUserId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to create share link for this document'
        )
      )
    }

    // 4. Build share settings
    const settingsInput = command.settings ?? {}
    const shareSettingsResult = ShareSettings.create({
      access: {
        expiresAt: settingsInput.expiresAt,
        maxViews: settingsInput.maxViews,
        requiresEmail: settingsInput.requiresEmail ?? false,
        requiresPassword: settingsInput.requiresPassword ?? false,
        allowedDomains: settingsInput.allowedDomains ?? [],
      },
      visibility: {
        showVerificationStatus: settingsInput.showVerificationBadge ?? true,
        showTrustScore: settingsInput.showTrustScore ?? true,
        showDateRange: settingsInput.showDocumentDetails ?? true,
      },
      password: settingsInput.password, // In real impl, hash the password
    })

    if (!Result.isOk(shareSettingsResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid share settings: ${shareSettingsResult.error.message}`
        )
      )
    }

    // 5. Create share link (domain operation)
    const shareLinkResult = document.createShareLink(
      shareSettingsResult.value,
      command.name
    )
    if (!Result.isOk(shareLinkResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot create share link: ${shareLinkResult.error.message}`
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

    return Result.ok(shareLinkResult.value.id.value)
  }
}
