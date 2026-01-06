/**
 * Get User Payments Query
 *
 * Retrieves paginated list of payments for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IPaymentRepository, PaymentFilterOptions, PaymentSortOptions } from '@/domain/payment/repositories/payment-repository'
import type { PaymentSummaryDTO } from '../dto/payment-dto'
import { mapPaymentToSummaryDTO } from '../dto/payment-dto'

/**
 * Options for getting user payments
 */
export interface GetUserPaymentsOptions {
  filters?: PaymentFilterOptions
  sort?: PaymentSortOptions
  page?: number
  limit?: number
}

/**
 * Paginated payments result
 */
export interface PaginatedPaymentsDTO {
  items: PaymentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Query to get user payments
 */
export class GetUserPaymentsQuery extends BaseQuery<PaginatedPaymentsDTO> {
  readonly queryType = 'payment.getUserPayments'

  constructor(
    readonly userId: string,
    readonly options?: GetUserPaymentsOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserPaymentsQuery
 */
export class GetUserPaymentsHandler
  implements IQueryHandler<GetUserPaymentsQuery, PaginatedPaymentsDTO>
{
  readonly handlesQuery = 'payment.getUserPayments'

  constructor(private readonly paymentRepository: IPaymentRepository) {}

  async execute(
    query: GetUserPaymentsQuery
  ): Promise<Result<PaginatedPaymentsDTO, ApplicationError>> {
    // 1. Load payments
    const result = await this.paymentRepository.findByUserId(query.userId, {
      filters: query.options?.filters,
      sort: query.options?.sort,
      page: query.options?.page ?? 1,
      limit: query.options?.limit ?? 20,
    })

    // 2. Map to DTOs
    const items = result.payments.map(mapPaymentToSummaryDTO)

    return Result.ok({
      items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}

