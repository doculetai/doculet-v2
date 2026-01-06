/**
 * Get Email Branding Query
 *
 * Retrieves email branding configuration.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import type { EmailBrandingDTO } from '../dto'
import { mapEmailBrandingToDTO } from './mappers'

/**
 * Query to get email branding configuration
 */
export class GetEmailBrandingQuery extends BaseQuery<EmailBrandingDTO> {
  readonly queryType = 'branding.getEmailBranding'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetEmailBrandingQuery
 */
export class GetEmailBrandingHandler
  implements IQueryHandler<GetEmailBrandingQuery, EmailBrandingDTO>
{
  readonly handlesQuery = 'branding.getEmailBranding'

  constructor(private readonly repository: IBrandingConfigRepository) {}

  async execute(_query: GetEmailBrandingQuery): Promise<Result<EmailBrandingDTO, ApplicationError>> {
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

      const dto = mapEmailBrandingToDTO(config.emailBranding)
      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get email branding: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

