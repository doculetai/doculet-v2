/**
 * Get Resource History Query
 *
 * Retrieves the change history for a specific resource.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ResourceType } from '@/domain/audit/value-objects/resource-type'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { ResourceHistoryDTO } from '../dto/audit-log-dto'
import { mapAuditLogsToHistoryItems } from './mappers'

export interface GetResourceHistoryOptions {
  fromDate?: Date
  toDate?: Date
  limit?: number
}

/**
 * Query to get resource history
 */
export class GetResourceHistoryQuery extends BaseQuery<ResourceHistoryDTO> {
  readonly queryType = 'audit.getResourceHistory'

  constructor(
    readonly resourceType: string,
    readonly resourceId: string,
    readonly options?: GetResourceHistoryOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetResourceHistoryQuery
 */
export class GetResourceHistoryHandler
  implements IQueryHandler<GetResourceHistoryQuery, ResourceHistoryDTO>
{
  readonly handlesQuery = 'audit.getResourceHistory'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: GetResourceHistoryQuery
  ): Promise<Result<ResourceHistoryDTO, ApplicationError>> {
    // Validate resource type
    const resourceTypeResult = ResourceType.create(query.resourceType)
    if (!Result.isOk(resourceTypeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid resource type: ${resourceTypeResult.error.message}`
        )
      )
    }

    // Validate resource ID
    if (!query.resourceId || typeof query.resourceId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Resource ID is required'
        )
      )
    }

    const limit = Math.min(query.options?.limit ?? 50, 200)

    try {
      const logs = await this.repository.getResourceHistory(
        resourceTypeResult.value.value,
        query.resourceId,
        {
          fromDate: query.options?.fromDate,
          toDate: query.options?.toDate,
          limit,
        }
      )

      const dto: ResourceHistoryDTO = {
        resourceType: resourceTypeResult.value.value,
        resourceId: query.resourceId,
        items: mapAuditLogsToHistoryItems(logs),
        fromDate: query.options?.fromDate?.toISOString() ?? null,
        toDate: query.options?.toDate?.toISOString() ?? null,
      }

      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get resource history: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
