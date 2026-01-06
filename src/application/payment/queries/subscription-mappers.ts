/**
 * Subscription Mappers
 *
 * Maps domain entities to DTOs for the Subscription aggregate.
 */

import type { Subscription } from '@/domain/payment/aggregates/subscription'
import type { SubscriptionPlanType, BillingCycleType } from '@/domain/payment/value-objects/subscription-plan'
import type {
  SubscriptionDTO,
  SubscriptionSummaryDTO,
  AvailablePlanDTO,
} from '../dto/subscription-dto'

// Plan details for AvailablePlanDTO mapping
interface PlanInfo {
  name: string
  description: string
  monthlyPriceKobo: number
  quarterlyPriceKobo: number
  yearlyPriceKobo: number
  features: string[]
  freeVerifications: number
  prioritySupport: boolean
}

const PLAN_INFO: Record<SubscriptionPlanType, PlanInfo> = {
  basic: {
    name: 'Basic',
    description: 'Essential features for individual users',
    monthlyPriceKobo: 200000,
    quarterlyPriceKobo: 540000,
    yearlyPriceKobo: 1920000,
    features: ['5 verifications/month', 'Basic support'],
    freeVerifications: 5,
    prioritySupport: false,
  },
  pro: {
    name: 'Pro',
    description: 'Advanced features for power users',
    monthlyPriceKobo: 500000,
    quarterlyPriceKobo: 1350000,
    yearlyPriceKobo: 4800000,
    features: ['20 verifications/month', 'Priority support', 'Advanced analytics'],
    freeVerifications: 20,
    prioritySupport: true,
  },
  enterprise: {
    name: 'Enterprise',
    description: 'Full access with priority support',
    monthlyPriceKobo: 1500000,
    quarterlyPriceKobo: 4050000,
    yearlyPriceKobo: 14400000,
    features: ['Unlimited verifications', 'Dedicated support', 'Custom integrations', 'SLA'],
    freeVerifications: -1,
    prioritySupport: true,
  },
}

/**
 * Map Subscription aggregate to full SubscriptionDTO
 */
export function mapSubscriptionToDTO(subscription: Subscription): SubscriptionDTO {
  const planDetails = subscription.planDetails

  return {
    id: subscription.id.value,
    userId: subscription.userId.value,
    planType: subscription.planType,
    planName: planDetails.name,
    planDetails: {
      features: planDetails.features,
      freeVerifications: planDetails.freeVerifications,
      hasUnlimitedVerifications: subscription.hasUnlimitedVerifications,
      hasPrioritySupport: subscription.hasPrioritySupport,
    },
    billingCycle: subscription.billingCycle,
    billingCycleLabel: getBillingCycleLabel(subscription.billingCycle),
    status: subscription.status,
    priceKobo: subscription.priceKobo,
    priceFormatted: formatKobo(subscription.priceKobo),
    currentPeriodStart: subscription.currentPeriodStart.toISOString(),
    currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
    daysRemaining: subscription.daysRemaining,
    autoRenew: subscription.autoRenew,
    cancelledAt: subscription.cancelledAt?.toISOString() ?? null,
    cancelReason: subscription.cancelReason ?? null,
    cancelledBy: subscription.cancelledBy ?? null,
    pausedAt: subscription.pausedAt?.toISOString() ?? null,
    pauseReason: subscription.pauseReason ?? null,
    resumeDate: subscription.resumeDate?.toISOString() ?? null,
    paymentFailures: subscription.paymentFailures,
    isInGracePeriod: subscription.isInGracePeriod,
    isActive: subscription.isActive,
    isPaused: subscription.isPaused,
    isCancelled: subscription.isCancelled,
    isExpired: subscription.isExpired,
    needsRenewal: subscription.needsRenewal(),
    createdAt: subscription.auditInfo.createdAt.toISOString(),
    updatedAt: subscription.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map Subscription to summary DTO for list views
 */
export function mapSubscriptionToSummary(subscription: Subscription): SubscriptionSummaryDTO {
  const planDetails = subscription.planDetails

  return {
    id: subscription.id.value,
    userId: subscription.userId.value,
    planType: subscription.planType,
    planName: planDetails.name,
    status: subscription.status,
    priceKobo: subscription.priceKobo,
    priceFormatted: formatKobo(subscription.priceKobo),
    currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
    daysRemaining: subscription.daysRemaining,
    autoRenew: subscription.autoRenew,
    isActive: subscription.isActive,
    createdAt: subscription.auditInfo.createdAt.toISOString(),
  }
}

/**
 * Map plan type to AvailablePlanDTO
 */
export function mapPlanToAvailableDTO(planType: SubscriptionPlanType): AvailablePlanDTO {
  const plan = PLAN_INFO[planType]
  return {
    planType,
    name: plan.name,
    description: plan.description,
    monthlyPriceKobo: plan.monthlyPriceKobo,
    monthlyPriceFormatted: formatKobo(plan.monthlyPriceKobo),
    quarterlyPriceKobo: plan.quarterlyPriceKobo,
    quarterlyPriceFormatted: formatKobo(plan.quarterlyPriceKobo),
    yearlyPriceKobo: plan.yearlyPriceKobo,
    yearlyPriceFormatted: formatKobo(plan.yearlyPriceKobo),
    features: plan.features,
    freeVerifications: plan.freeVerifications,
    hasUnlimitedVerifications: plan.freeVerifications === -1,
    hasPrioritySupport: plan.prioritySupport,
  }
}

/**
 * Get all available plans as DTOs
 */
export function getAllAvailablePlans(): AvailablePlanDTO[] {
  return (['basic', 'pro', 'enterprise'] as SubscriptionPlanType[]).map(mapPlanToAvailableDTO)
}

/**
 * Batch mapping helpers
 */
export function mapSubscriptionsToSummaries(subscriptions: Subscription[]): SubscriptionSummaryDTO[] {
  return subscriptions.map(mapSubscriptionToSummary)
}

/**
 * Get billing cycle label for UI
 */
function getBillingCycleLabel(cycle: BillingCycleType): string {
  switch (cycle) {
    case 'monthly':
      return 'Monthly'
    case 'quarterly':
      return 'Quarterly'
    case 'yearly':
      return 'Yearly'
    default:
      return cycle
  }
}

/**
 * Format kobo amount as currency string
 */
function formatKobo(kobo: number): string {
  const naira = kobo / 100
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
  }).format(naira)
}
