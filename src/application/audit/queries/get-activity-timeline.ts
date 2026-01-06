/**
 * Get Activity Timeline Query
 *
 * Retrieves a user's activity timeline.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { ActivityTimelineDTO } from '../dto/audit-log-dto'
import { mapAuditLogsToTimelineItems } from './mappers'

export interface GetActivityTimelineOptions {
  fromDate?: Date
  toDate?: Date
  limit?: number
}

/**
 * Query to get activity timeline
 */
export class GetActivityTimelineQuery extends BaseQuery<ActivityTimelineDTO> {
  readonly queryType = 'audit.getActivityTimeline'

  constructor(
    readonly actorId: string,
    readonly options?: GetActivityTimelineOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetActivityTimelineQuery
 */
export class GetActivityTimelineHandler
  implements IQueryHandler<GetActivityTimelineQuery, ActivityTimelineDTO>
{
  readonly handlesQuery = 'audit.getActivityTimeline'

  constructor(private readonly repository: IAuditLogRepository) {}

  async execute(
    query: GetActivityTimelineQuery
  ): Promise<Result<ActivityTimelineDTO, ApplicationError>> {
    // Validate actor ID
    if (!query.actorId || typeof query.actorId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Actor ID is required'
        )
      )
    }

    const limit = Math.min(query.options?.limit ?? 50, 200)

    try {
      const logs = await this.repository.getActivityTimeline(query.actorId, {
        fromDate: query.options?.fromDate,
        toDate: query.options?.toDate,
        limit,
      })

      const dto: ActivityTimelineDTO = {
        userId: query.actorId,
        items: mapAuditLogsToTimelineItems(logs),
        fromDate: query.options?.fromDate?.toISOString() ?? null,
        toDate: query.options?.toDate?.toISOString() ?? null,
      }

      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get activity timeline: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
