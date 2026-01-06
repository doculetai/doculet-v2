/**
 * Get Favicon Metadata Query
 *
 * Retrieves favicon metadata for Next.js metadata API.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import type { FaviconMetadataDTO } from '../dto'
import { mapFaviconSpecToMetadata } from './mappers'

/**
 * Query to get favicon metadata
 */
export class GetFaviconMetadataQuery extends BaseQuery<FaviconMetadataDTO> {
  readonly queryType = 'branding.getFaviconMetadata'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetFaviconMetadataQuery
 */
export class GetFaviconMetadataHandler
  implements IQueryHandler<GetFaviconMetadataQuery, FaviconMetadataDTO>
{
  readonly handlesQuery = 'branding.getFaviconMetadata'

  constructor(private readonly repository: IBrandingConfigRepository) {}

  async execute(_query: GetFaviconMetadataQuery): Promise<Result<FaviconMetadataDTO, ApplicationError>> {
    try {
      const faviconSpec = await this.repository.getFaviconSpec()

      if (!faviconSpec) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.NOT_FOUND,
            'Favicon specification not found'
          )
        )
      }

      const metadata = mapFaviconSpecToMetadata(faviconSpec)
      return Result.ok(metadata)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get favicon metadata: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

