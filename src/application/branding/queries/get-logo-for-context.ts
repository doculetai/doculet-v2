/**
 * Get Logo For Context Query
 *
 * Retrieves logo configuration for a specific context and location.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BrandingContext, BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import { BrandingPlacementService } from '@/domain/shared/branding/services/branding-placement-service'
import type { LogoConfigDTO } from '../dto'
import { mapLogoSpecToDTO } from './mappers'

/**
 * Query to get logo for a specific context
 */
export class GetLogoForContextQuery extends BaseQuery<LogoConfigDTO> {
  readonly queryType = 'branding.getLogoForContext'

  constructor(
    readonly context: BrandingContextType | string,
    readonly location: 'header' | 'footer' | 'sidebar',
    readonly route?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetLogoForContextQuery
 */
export class GetLogoForContextHandler
  implements IQueryHandler<GetLogoForContextQuery, LogoConfigDTO>
{
  readonly handlesQuery = 'branding.getLogoForContext'

  private readonly placementService = new BrandingPlacementService()

  constructor(private readonly repository: IBrandingConfigRepository) {}

  async execute(query: GetLogoForContextQuery): Promise<Result<LogoConfigDTO, ApplicationError>> {
    try {
      // Determine branding context
      let brandingContext: BrandingContext
      if (typeof query.context === 'string') {
        brandingContext = BrandingContext.detect(query.context, query.route)
      } else {
        brandingContext = BrandingContext.create(query.context)
      }

      // Get logo spec from repository
      const logoSpec = await this.repository.getLogoSpec(brandingContext, query.location)

      if (!logoSpec) {
        // Fallback: use placement service to get default rule
        const config = await this.repository.getConfig()
        if (!config) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.NOT_FOUND,
              'Branding configuration not found'
            )
          )
        }

        const placementRule = this.placementService.getPlacementRule(brandingContext, query.location)
        const fallbackLogoResult = placementRule.getLogoSpec(config.logoBasePath)
        
        if (!Result.isOk(fallbackLogoResult)) {
          return Result.fail(
            new ApplicationError(
              AppErrorCodes.APPLICATION_ERROR,
              'Failed to create logo spec'
            )
          )
        }

        const dto = mapLogoSpecToDTO(
          fallbackLogoResult.value,
          brandingContext.value,
          query.location
        )
        return Result.ok(dto)
      }

      const dto = mapLogoSpecToDTO(logoSpec, brandingContext.value, query.location)
      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get logo for context: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

