/**
 * Get Share Link Query
 *
 * Retrieves share link details by token or ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { ShareLinkDTO } from '../dto'
import { mapShareLinkToDTO } from './mappers'

/**
 * Query to get a share link
 */
export class GetShareLinkQuery extends BaseQuery<ShareLinkDTO> {
  readonly queryType = 'document.getShareLink'

  constructor(
    readonly token: string,
    readonly checkAccess?: {
      viewerEmail?: string
      password?: string
    },
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetShareLinkQuery
 */
export class GetShareLinkHandler
  implements IQueryHandler<GetShareLinkQuery, ShareLinkDTO>
{
  readonly handlesQuery = 'document.getShareLink'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: GetShareLinkQuery
  ): Promise<Result<ShareLinkDTO, ApplicationError>> {
    // 1. Validate token
    if (!query.token || query.token.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Share link token is required'
        )
      )
    }

    // 2. Find document by share token
    const documentResult = await this.repository.findByShareToken(query.token)
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          'Share link not found or expired'
        )
      )
    }
    const document = documentResult.value

    // 3. Find the share link
    const shareLink = document.getShareLinkByToken(query.token)
    if (!shareLink) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          'Share link not found'
        )
      )
    }

    // 4. Check if link is active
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

    // 5. Check access requirements if provided
    if (query.checkAccess) {
      const settings = shareLink.settings.access

      // Check email requirement
      if (settings.requiresEmail && !query.checkAccess.viewerEmail) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Email is required to access this document'
          )
        )
      }

      // Check domain restriction
      if (settings.allowedDomains.length > 0 && query.checkAccess.viewerEmail) {
        const emailDomain = query.checkAccess.viewerEmail.split('@')[1]?.toLowerCase()
        const isAllowed = settings.allowedDomains.some(
          (domain) => domain.toLowerCase() === emailDomain
        )
        if (!isAllowed) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APP_UNAUTHORIZED,
              'Your email domain is not authorized to access this document'
            )
          )
        }
      }

      // Check password requirement (password verification would be done elsewhere)
      if (settings.requiresPassword && !query.checkAccess.password) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Password is required to access this document'
          )
        )
      }
    }

    // 6. Map to DTO
    const dto = mapShareLinkToDTO(shareLink)

    return Result.ok(dto)
  }
}
