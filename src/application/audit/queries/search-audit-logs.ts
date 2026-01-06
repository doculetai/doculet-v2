/**
 * Search Audit Logs Query
 *
 * Complex search query with filtering, sorting, and pagination.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { AuditActionType, AuditSeverityType, ResourceTypeValue } from '@/domain/audit'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { PaginatedAuditLogsDTO } from '../dto/audit-log-dto'
import { mapAuditLogsToSummaries } from './mappers'

export interface SearchAuditLogsOptions {
  action?: AuditActionType | AuditActionType[]
  severity?: AuditSeverityType | AuditSeverityType[]
  resourceType?: ResourceTypeValue | ResourceTypeValue[]
  resourceId?: string
  actorId?: string
  isImpersonated?: boolean
  correlationId?: string
  fromDate?: Date
  toDate?: Date
  includeExpired?: boolean
  sortField?: 'occurredAt' | 'severity' | 'action' | 'resourceType'
  sortDirection?: 'asc' | 'desc'
  page?: number
  limit?: number
}

/**
 * Query to search audit logs
 */
export class SearchAuditLogsQuery extends BaseQuery<PaginatedAuditLogsDTO> {
  readonly queryType = 'audit.search'

  constructor(
    readonly options: SearchAuditLogsOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SearchAuditLogsQuery
 */
export class SearchAuditLogsHandler
  implements IQueryHandler<SearchAuditLogsQuery, PaginatedAuditLogsDTO>
{
  readonly handlesQuery = 'audit.search'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: SearchAuditLogsQuery
  ): Promise<Result<PaginatedAuditLogsDTO, ApplicationError>> {
    try {
      const page = query.options.page ?? 1
      const limit = Math.min(query.options.limit ?? 20, 100)

      // Build filter options
      const filters = {
        action: query.options.action,
        severity: query.options.severity,
        resourceType: query.options.resourceType,
        resourceId: query.options.resourceId,
        actorId: query.options.actorId,
        isImpersonated: query.options.isImpersonated,
        correlationId: query.options.correlationId,
        fromDate: query.options.fromDate,
        toDate: query.options.toDate,
        includeExpired: query.options.includeExpired ?? false,
      }

      // Build sort options
      const sort = {
        field: query.options.sortField ?? 'occurredAt',
        direction: query.options.sortDirection ?? 'desc',
      }

      // Execute search
      const result = await this.repository.search(filters, { sort, page, limit })

      // Map to DTOs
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
          `Failed to search audit logs: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
