/**
 * Get Audit Stats Query
 *
 * Retrieves audit log statistics.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ResourceTypeValue } from '@/domain/audit'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { AuditStatsDTO } from '../dto/audit-log-dto'

export interface GetStatsOptions {
  actorId?: string
  resourceType?: ResourceTypeValue
  fromDate?: Date
  toDate?: Date
}

/**
 * Query to get audit statistics
 */
export class GetAuditStatsQuery extends BaseQuery<AuditStatsDTO> {
  readonly queryType = 'audit.getStats'

  constructor(
    readonly options?: GetStatsOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetAuditStatsQuery
 */
export class GetAuditStatsHandler
  implements IQueryHandler<GetAuditStatsQuery, AuditStatsDTO>
{
  readonly handlesQuery = 'audit.getStats'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: GetAuditStatsQuery
  ): Promise<Result<AuditStatsDTO, ApplicationError>> {
    try {
      let stats

      if (query.options?.fromDate && query.options?.toDate) {
        stats = await this.repository.getStatsForDateRange(
          query.options.fromDate,
          query.options.toDate
        )
      } else {
        stats = await this.repository.getStats({
          actorId: query.options?.actorId,
          resourceType: query.options?.resourceType,
        })
      }

      const dto: AuditStatsDTO = {
        total: stats.total,
        byAction: stats.byAction,
        bySeverity: stats.bySeverity,
        byResourceType: stats.byResourceType,
        criticalCount: stats.criticalCount,
        impersonatedCount: stats.impersonatedCount,
        dateRange: query.options?.fromDate && query.options?.toDate
          ? {
              from: query.options.fromDate.toISOString(),
              to: query.options.toDate.toISOString(),
            }
          : undefined,
      }

      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get audit stats: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
