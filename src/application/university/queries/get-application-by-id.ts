/**
 * Get Application By ID Query
 *
 * Retrieves full application details by ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'
import type { ApplicationDTO } from '../dto'
import { mapApplicationToDTO } from './mappers'

/**
 * Query to get an application by ID
 */
export class GetApplicationByIdQuery extends BaseQuery<ApplicationDTO> {
  readonly queryType = 'university.getApplicationById'

  constructor(
    readonly applicationId: string,
    readonly requesterId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetApplicationByIdQuery
 */
export class GetApplicationByIdHandler
  implements IQueryHandler<GetApplicationByIdQuery, ApplicationDTO>
{
  readonly handlesQuery = 'university.getApplicationById'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    query: GetApplicationByIdQuery
  ): Promise<Result<ApplicationDTO, ApplicationError>> {
    // 1. Validate application ID
    if (!query.applicationId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Application ID is required'
        )
      )
    }

    // 2. Find the application
    const id = ApplicationId.fromTrusted(query.applicationId)
    const applicationResult = await this.repository.findById(id)

    if (!Result.isOk(applicationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Application not found: ${query.applicationId}`
        )
      )
    }

    const application = applicationResult.value

    // 3. Verify requester has access (student who owns the application)
    if (application.studentId.value !== query.requesterId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this application'
        )
      )
    }

    // 4. Map to DTO and return
    return Result.ok(mapApplicationToDTO(application))
  }
}
