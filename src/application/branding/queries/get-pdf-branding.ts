/**
 * Get PDF Branding Query
 *
 * Retrieves PDF branding configuration.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import type { PDFBrandingDTO } from '../dto'
import { mapPDFBrandingToDTO } from './mappers'

/**
 * Query to get PDF branding configuration
 */
export class GetPDFBrandingQuery extends BaseQuery<PDFBrandingDTO> {
  readonly queryType = 'branding.getPDFBranding'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetPDFBrandingQuery
 */
export class GetPDFBrandingHandler
  implements IQueryHandler<GetPDFBrandingQuery, PDFBrandingDTO>
{
  readonly handlesQuery = 'branding.getPDFBranding'

  constructor(private readonly repository: IBrandingConfigRepository) {}

  async execute(_query: GetPDFBrandingQuery): Promise<Result<PDFBrandingDTO, ApplicationError>> {
    try {
      const config = await this.repository.getConfig()

      if (!config) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.NOT_FOUND,
            'Branding configuration not found'
          )
        )
      }

      const dto = mapPDFBrandingToDTO(config.pdfBranding)
      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get PDF branding: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

