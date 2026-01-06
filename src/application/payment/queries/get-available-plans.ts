/**
 * Get Available Plans Query
 *
 * Retrieves all available subscription plans.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { AvailablePlanDTO } from '../dto'

// Plan details from domain
const PLAN_DETAILS = {
  basic: {
    name: 'Basic',
    description: 'Essential document verification for individuals',
    monthlyPriceKobo: 200000,
    quarterlyPriceKobo: 540000,
    yearlyPriceKobo: 1920000,
    features: ['5 verifications/month', 'Basic support'],
    freeVerifications: 5,
    prioritySupport: false,
  },
  pro: {
    name: 'Pro',
    description: 'Advanced verification features for professionals',
    monthlyPriceKobo: 500000,
    quarterlyPriceKobo: 1350000,
    yearlyPriceKobo: 4800000,
    features: ['20 verifications/month', 'Priority support', 'Advanced analytics'],
    freeVerifications: 20,
    prioritySupport: true,
  },
  enterprise: {
    name: 'Enterprise',
    description: 'Unlimited verification with dedicated support for teams',
    monthlyPriceKobo: 1500000,
    quarterlyPriceKobo: 4050000,
    yearlyPriceKobo: 14400000,
    features: ['Unlimited verifications', 'Dedicated support', 'Custom integrations', 'SLA'],
    freeVerifications: -1,
    prioritySupport: true,
  },
} as const

/**
 * Query to get available plans
 */
export class GetAvailablePlansQuery extends BaseQuery<AvailablePlanDTO[]> {
  readonly queryType = 'subscription.getAvailablePlans'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetAvailablePlansQuery
 */
export class GetAvailablePlansHandler
  implements IQueryHandler<GetAvailablePlansQuery, AvailablePlanDTO[]>
{
  readonly handlesQuery = 'subscription.getAvailablePlans'

  async execute(
    _query: GetAvailablePlansQuery
  ): Promise<Result<AvailablePlanDTO[], ApplicationError>> {
    const plans: AvailablePlanDTO[] = Object.entries(PLAN_DETAILS).map(
      ([planType, details]) => ({
        planType: planType as 'basic' | 'pro' | 'enterprise',
        name: details.name,
        description: details.description,
        monthlyPriceKobo: details.monthlyPriceKobo,
        monthlyPriceFormatted: `₦${(details.monthlyPriceKobo / 100).toLocaleString()}`,
        quarterlyPriceKobo: details.quarterlyPriceKobo,
        quarterlyPriceFormatted: `₦${(details.quarterlyPriceKobo / 100).toLocaleString()}`,
        yearlyPriceKobo: details.yearlyPriceKobo,
        yearlyPriceFormatted: `₦${(details.yearlyPriceKobo / 100).toLocaleString()}`,
        features: [...details.features],
        freeVerifications: details.freeVerifications === -1 ? 0 : details.freeVerifications,
        hasUnlimitedVerifications: details.freeVerifications === -1,
        hasPrioritySupport: details.prioritySupport,
      })
    )

    return Result.ok(plans)
  }
}
