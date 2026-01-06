/**
 * Get Payment Stats Query
 *
 * Retrieves payment statistics for a user or system-wide (admin).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { PaymentStatus } from '@/domain/payment/aggregates/payment'
import type { IPaymentRepository, PaymentFilterOptions } from '@/domain/payment/repositories/payment-repository'

/**
 * Payment statistics DTO
 */
export interface PaymentStatsDTO {
  /** Total number of payments */
  totalPayments: number
  /** Payments by status */
  byStatus: Record<PaymentStatus, number>
  /** Total amount in kobo (completed payments) */
  totalAmountKobo: number
  /** Total amount formatted */
  totalAmountFormatted: string
  /** Successful payments count */
  successfulPayments: number
  /** Failed payments count */
  failedPayments: number
  /** Pending payments count */
  pendingPayments: number
  /** Refunded payments count */
  refundedPayments: number
  /** Average payment amount in kobo */
  averageAmountKobo: number
  /** Period for these stats */
  periodStart: string
  periodEnd: string
}

/**
 * Query to get payment statistics
 */
export class GetPaymentStatsQuery extends BaseQuery<PaymentStatsDTO> {
  readonly queryType = 'payment.getStats'

  constructor(
    readonly userId?: string, // If provided, user-specific stats; otherwise system-wide
    readonly periodStart?: Date,
    readonly periodEnd?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetPaymentStatsQuery
 */
export class GetPaymentStatsHandler
  implements IQueryHandler<GetPaymentStatsQuery, PaymentStatsDTO>
{
  readonly handlesQuery = 'payment.getStats'

  constructor(private readonly repository: IPaymentRepository) {}

  async execute(
    query: GetPaymentStatsQuery
  ): Promise<Result<PaymentStatsDTO, ApplicationError>> {
    try {
      // 1. Calculate period
      const periodEnd = query.periodEnd ?? new Date()
      const periodStart = query.periodStart ?? new Date(periodEnd.getTime() - 30 * 24 * 60 * 60 * 1000) // 30 days ago

      // 2. Build filter options
      const filters: PaymentFilterOptions = {
        startDate: periodStart,
        endDate: periodEnd,
      }

      if (query.userId) {
        filters.userId = query.userId
      }

      // 3. Fetch payments based on filters
      const result = query.userId
        ? await this.repository.findByUserId(query.userId, {
            filters,
            page: 1,
            limit: 10000, // Get all for stats calculation
          })
        : await this.repository.findAll({
            filters,
            page: 1,
            limit: 10000,
          })

      // 4. Calculate statistics
      const payments = result.payments
      const totalPayments = payments.length

      // Count by status
      const byStatus: Record<PaymentStatus, number> = {
        pending: 0,
        success: 0,
        failed: 0,
        refunded: 0,
        expired: 0,
      }

      let totalAmountKobo = 0
      let successfulPayments = 0
      let failedPayments = 0
      let pendingPayments = 0
      let refundedPayments = 0

      for (const payment of payments) {
        byStatus[payment.status]++

        switch (payment.status) {
          case 'success':
            successfulPayments++
            totalAmountKobo += payment.amount.kobo
            break
          case 'failed':
          case 'expired':
            failedPayments++
            break
          case 'pending':
            pendingPayments++
            break
          case 'refunded':
            refundedPayments++
            break
        }
      }

      const averageAmountKobo = successfulPayments > 0
        ? Math.round(totalAmountKobo / successfulPayments)
        : 0

      // 5. Format total amount
      const totalAmountFormatted = new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN',
      }).format(totalAmountKobo / 100)

      // 6. Build and return DTO
      const dto: PaymentStatsDTO = {
        totalPayments,
        byStatus,
        totalAmountKobo,
        totalAmountFormatted,
        successfulPayments,
        failedPayments,
        pendingPayments,
        refundedPayments,
        averageAmountKobo,
        periodStart: periodStart.toISOString(),
        periodEnd: periodEnd.toISOString(),
      }

      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to fetch payment statistics: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
