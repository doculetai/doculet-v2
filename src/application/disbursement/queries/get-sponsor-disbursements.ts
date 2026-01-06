/**
 * Get Sponsor Disbursements Query
 *
 * Retrieves disbursements made by a sponsor to sponsored students.
 */

import { BaseQuery, type IQueryHandler, type PaginatedResult } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Disbursement Status Type
 */
export type DisbursementStatusType =
  | 'pending'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded'

/**
 * Disbursement DTO
 */
export interface SponsorDisbursementDTO {
  id: string
  studentId: string
  studentName: string
  studentEmail: string
  amount: number // in kobo
  currency: string
  status: DisbursementStatusType
  purpose: string
  purposeDescription?: string
  notes?: string
  createdAt: string
  completedAt?: string
  failedAt?: string
  failureReason?: string
}

/**
 * Query options
 */
export interface GetSponsorDisbursementsOptions {
  status?: DisbursementStatusType
  studentId?: string
  page?: number
  limit?: number
}

/**
 * Query to get sponsor disbursements
 */
export class GetSponsorDisbursementsQuery extends BaseQuery<PaginatedResult<SponsorDisbursementDTO>> {
  readonly queryType = 'disbursement.getSponsorDisbursements'

  constructor(
    readonly sponsorId: string,
    readonly options?: GetSponsorDisbursementsOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorDisbursementsQuery
 */
export class GetSponsorDisbursementsHandler
  implements IQueryHandler<GetSponsorDisbursementsQuery, PaginatedResult<SponsorDisbursementDTO>>
{
  readonly handlesQuery = 'disbursement.getSponsorDisbursements'

  constructor(private readonly disbursementRepository: IDisbursementRepository) {}

  async execute(
    query: GetSponsorDisbursementsQuery
  ): Promise<Result<PaginatedResult<SponsorDisbursementDTO>, ApplicationError>> {
    // 1. Validate sponsor ID
    const sponsorIdResult = UserId.create(query.sponsorId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsor ID format'
        )
      )
    }

    try {
      // 2. Build filters
      const filters: import('@/domain/sponsorship/repositories/disbursement-repository').DisbursementFilterOptions =
        {
          recipientType: 'student',
        }

      if (query.options?.status) {
        filters.status = query.options.status
      }

      if (query.options?.studentId) {
        filters.recipientId = query.options.studentId
      }

      // 3. Query repository
      const result = await this.disbursementRepository.findBySponsorId(sponsorIdResult.value.value, {
        filters,
        sort: {
          field: 'createdAt',
          direction: 'desc',
        },
        page: query.options?.page ?? 1,
        limit: query.options?.limit ?? 20,
      })

      if (!Result.isOk(result)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.PERSISTENCE_ERROR,
            'Failed to retrieve disbursements',
            result.error
          )
        )
      }

      // 4. Map to DTOs (need to fetch recipient info separately)
      // For now, we'll need to enhance the repository to include recipient info
      // or fetch it separately. Let's use a simplified version for now.
      const items: SponsorDisbursementDTO[] = result.value.items.map((disbursement) => ({
        id: disbursement.id,
        studentId: disbursement.recipientId,
        studentName: 'Unknown Student', // Will be enhanced with recipient lookup
        studentEmail: '', // Will be enhanced with recipient lookup
        amount: disbursement.amountKobo,
        currency: disbursement.currency,
        status: disbursement.status,
        purpose: disbursement.purpose,
        purposeDescription: disbursement.purposeDescription ?? undefined,
        notes: disbursement.notes ?? undefined,
        createdAt: disbursement.createdAt,
        completedAt: disbursement.completedAt ?? undefined,
        failedAt: disbursement.failedAt ?? undefined,
        failureReason: disbursement.failureReason ?? undefined,
      }))

      return Result.ok({
        items,
        total: result.value.total,
        page: result.value.page,
        limit: result.value.limit,
        hasMore: result.value.hasMore,
      })
    } catch (error) {
      console.error('GetSponsorDisbursements unexpected error:', error)
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          error instanceof Error ? error.message : 'Failed to fetch disbursements'
        )
      )
    }
  }
}

