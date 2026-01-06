/**
 * Get Audit Logs By Actor Query
 *
 * Retrieves paginated audit logs for a specific actor.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { PaginatedAuditLogsDTO } from '../dto/audit-log-dto'
import { mapAuditLogsToSummaries } from './mappers'
import type { SearchAuditLogsOptions } from './search-audit-logs'

/**
 * Query to get audit logs by actor ID
 */
export class GetAuditLogsByActorQuery extends BaseQuery<PaginatedAuditLogsDTO> {
  readonly queryType = 'audit.getByActor'

  constructor(
    readonly actorId: string,
    readonly options?: Omit<SearchAuditLogsOptions, 'actorId'>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetAuditLogsByActorQuery
 */
export class GetAuditLogsByActorHandler
  implements IQueryHandler<GetAuditLogsByActorQuery, PaginatedAuditLogsDTO>
{
  readonly handlesQuery = 'audit.getByActor'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: GetAuditLogsByActorQuery
  ): Promise<Result<PaginatedAuditLogsDTO, ApplicationError>> {
    // Validate actor ID
    if (!query.actorId || typeof query.actorId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Actor ID is required'
        )
      )
    }

    const page = query.options?.page ?? 1
    const limit = Math.min(query.options?.limit ?? 20, 100)

    try {
      const result = await this.repository.findByActorId(query.actorId, {
        filters: {
          action: query.options?.action,
          severity: query.options?.severity,
          resourceType: query.options?.resourceType,
          fromDate: query.options?.fromDate,
          toDate: query.options?.toDate,
        },
        sort: {
          field: query.options?.sortField ?? 'occurredAt',
          direction: query.options?.sortDirection ?? 'desc',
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
          `Failed to get audit logs by actor: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
