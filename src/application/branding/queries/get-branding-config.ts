/**
 * Get Branding Configuration Query
 *
 * Retrieves the full branding configuration.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import type { BrandingConfigDTO } from '../dto'
import { mapBrandingConfigToDTO } from './mappers'

/**
 * Query to get branding configuration
 */
export class GetBrandingConfigQuery extends BaseQuery<BrandingConfigDTO> {
  readonly queryType = 'branding.getBrandingConfig'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetBrandingConfigQuery
 */
export class GetBrandingConfigHandler
  implements IQueryHandler<GetBrandingConfigQuery, BrandingConfigDTO>
{
  readonly handlesQuery = 'branding.getBrandingConfig'

  constructor(private readonly repository: IBrandingConfigRepository) {}

  async execute(_query: GetBrandingConfigQuery): Promise<Result<BrandingConfigDTO, ApplicationError>> {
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

      const dto = mapBrandingConfigToDTO(config)
      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get branding configuration: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

