/**
 * Get System Document Statistics Query
 *
 * Retrieves system-wide document statistics (admin functionality).
 * Uses a service to access the database directly for system-wide counts.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * System-wide document statistics DTO
 */
export interface SystemDocumentStatisticsDTO {
  total: number
  pendingVerification: number
  verified: number
  flagged: number
}

/**
 * Query to get system-wide document statistics
 */
export class GetSystemDocumentStatisticsQuery extends BaseQuery<SystemDocumentStatisticsDTO> {
  readonly queryType = 'document.getSystemStatistics'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetSystemDocumentStatisticsQuery
 */
export class GetSystemDocumentStatisticsHandler
  implements IQueryHandler<GetSystemDocumentStatisticsQuery, SystemDocumentStatisticsDTO>
{
  readonly handlesQuery = 'document.getSystemStatistics'

  constructor(private readonly supabase: SupabaseClient) {}

  async execute(
    _query: GetSystemDocumentStatisticsQuery
  ): Promise<Result<SystemDocumentStatisticsDTO, ApplicationError>> {
    try {
      // Get counts directly from database for system-wide statistics
      const [
        { count: totalDocuments },
        { count: pendingVerificationDocs },
        { count: verifiedDocs },
        { count: flaggedDocs },
      ] = await Promise.all([
        this.supabase.from('documents').select('*', { count: 'exact', head: true }),
        this.supabase.from('documents').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        this.supabase.from('documents').select('*', { count: 'exact', head: true }).eq('status', 'verified'),
        this.supabase.from('documents').select('*', { count: 'exact', head: true }).eq('status', 'flagged'),
      ])

      const dto: SystemDocumentStatisticsDTO = {
        total: totalDocuments ?? 0,
        pendingVerification: pendingVerificationDocs ?? 0,
        verified: verifiedDocs ?? 0,
        flagged: flaggedDocs ?? 0,
      }

      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          error instanceof Error ? error.message : 'Failed to get document statistics'
        )
      )
    }
  }
}

