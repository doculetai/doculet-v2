/**
 * Get Subscription By ID Query
 *
 * Retrieves a subscription by its ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'
import type { SubscriptionDTO } from '../dto'
import { mapSubscriptionToDTO } from './subscription-mappers'

/**
 * Query to get subscription by ID
 */
export class GetSubscriptionByIdQuery extends BaseQuery<SubscriptionDTO> {
  readonly queryType = 'subscription.getById'

  constructor(
    readonly subscriptionId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSubscriptionByIdQuery
 */
export class GetSubscriptionByIdHandler
  implements IQueryHandler<GetSubscriptionByIdQuery, SubscriptionDTO>
{
  readonly handlesQuery = 'subscription.getById'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    query: GetSubscriptionByIdQuery
  ): Promise<Result<SubscriptionDTO, ApplicationError>> {
    // 1. Validate subscription ID
    const subscriptionIdResult = SubscriptionId.create(query.subscriptionId)
    if (!Result.isOk(subscriptionIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid subscription ID format'
        )
      )
    }
    const subscriptionId = subscriptionIdResult.value

    // 2. Load subscription
    const subscriptionResult = await this.repository.findById(subscriptionId)
    if (!Result.isOk(subscriptionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Subscription not found: ${query.subscriptionId}`
        )
      )
    }

    return Result.ok(mapSubscriptionToDTO(subscriptionResult.value))
  }
}
