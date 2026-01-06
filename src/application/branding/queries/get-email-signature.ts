/**
 * Get Email Signature Query
 *
 * Generates HTML email signature using branding configuration.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBrandingConfigRepository } from '@/domain/shared/branding/repositories'
import type { EmailSignatureDTO } from '../dto'
import { generateEmailSignature } from './mappers'

/**
 * Query to get email signature
 */
export class GetEmailSignatureQuery extends BaseQuery<EmailSignatureDTO> {
  readonly queryType = 'branding.getEmailSignature'

  constructor(
    readonly userName: string,
    readonly userTitle?: string,
    readonly userEmail?: string,
    readonly userPhone?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetEmailSignatureQuery
 */
export class GetEmailSignatureHandler
  implements IQueryHandler<GetEmailSignatureQuery, EmailSignatureDTO>
{
  readonly handlesQuery = 'branding.getEmailSignature'

  constructor(private readonly repository: IBrandingConfigRepository) {}

  async execute(query: GetEmailSignatureQuery): Promise<Result<EmailSignatureDTO, ApplicationError>> {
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

      const signature = generateEmailSignature(
        config.emailBranding,
        query.userName,
        query.userTitle,
        query.userEmail,
        query.userPhone
      )

      return Result.ok(signature)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to generate email signature: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

