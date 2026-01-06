/**
 * Get Audit Logs By Resource Query
 *
 * Retrieves paginated audit logs for a specific resource.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ResourceType } from '@/domain/audit/value-objects/resource-type'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { PaginatedAuditLogsDTO } from '../dto/audit-log-dto'
import { mapAuditLogsToSummaries } from './mappers'
import type { SearchAuditLogsOptions } from './search-audit-logs'

/**
 * Query to get audit logs by resource
 */
export class GetAuditLogsByResourceQuery extends BaseQuery<PaginatedAuditLogsDTO> {
  readonly queryType = 'audit.getByResource'

  constructor(
    readonly resourceType: string,
    readonly resourceId: string,
    readonly options?: Omit<SearchAuditLogsOptions, 'resourceType' | 'resourceId'>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetAuditLogsByResourceQuery
 */
export class GetAuditLogsByResourceHandler
  implements IQueryHandler<GetAuditLogsByResourceQuery, PaginatedAuditLogsDTO>
{
  readonly handlesQuery = 'audit.getByResource'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: GetAuditLogsByResourceQuery
  ): Promise<Result<PaginatedAuditLogsDTO, ApplicationError>> {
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

    const page = query.options?.page ?? 1
    const limit = Math.min(query.options?.limit ?? 20, 100)

    try {
      const result = await this.repository.findByResource(
        resourceTypeResult.value.value,
        query.resourceId,
        {
          filters: {
            action: query.options?.action,
            severity: query.options?.severity,
            actorId: query.options?.actorId,
            fromDate: query.options?.fromDate,
            toDate: query.options?.toDate,
          },
          sort: {
            field: query.options?.sortField ?? 'occurredAt',
            direction: query.options?.sortDirection ?? 'desc',
          },
          page,
          limit,
        }
      )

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
          `Failed to get audit logs by resource: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
