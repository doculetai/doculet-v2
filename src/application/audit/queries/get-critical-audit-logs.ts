/**
 * Get Critical Audit Logs Query
 *
 * Retrieves paginated critical severity audit logs.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ResourceTypeValue } from '@/domain/audit/value-objects/resource-type'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { PaginatedAuditLogsDTO } from '../dto/audit-log-dto'
import { mapAuditLogsToSummaries } from './mappers'

export interface GetCriticalOptions {
  actorId?: string
  resourceType?: ResourceTypeValue
  fromDate?: Date
  toDate?: Date
  page?: number
  limit?: number
}

/**
 * Query to get critical audit logs
 */
export class GetCriticalAuditLogsQuery extends BaseQuery<PaginatedAuditLogsDTO> {
  readonly queryType = 'audit.getCritical'

  constructor(
    readonly options?: GetCriticalOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetCriticalAuditLogsQuery
 */
export class GetCriticalAuditLogsHandler
  implements IQueryHandler<GetCriticalAuditLogsQuery, PaginatedAuditLogsDTO>
{
  readonly handlesQuery = 'audit.getCritical'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: GetCriticalAuditLogsQuery
  ): Promise<Result<PaginatedAuditLogsDTO, ApplicationError>> {
    const page = query.options?.page ?? 1
    const limit = Math.min(query.options?.limit ?? 20, 100)

    try {
      const result = await this.repository.findCritical({
        filters: {
          actorId: query.options?.actorId,
          resourceType: query.options?.resourceType,
          fromDate: query.options?.fromDate,
          toDate: query.options?.toDate,
        },
        sort: {
          field: 'occurredAt',
          direction: 'desc',
        },
        page,
        limit,
      })

      const dto: PaginatedAuditLogsDTO = {
        auditLogs: mapAuditLogsToSummaries(result.auditLogs),
        total: result.total,
        page: result.page,
        limit: result.limit,
        hasMore: result.hasMore,
      }

      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get critical audit logs: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
