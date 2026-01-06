/**
 * Subscription DTOs
 *
 * Data Transfer Objects for recurring subscriptions.
 */

import type { SubscriptionPlanType, BillingCycleType, SubscriptionStatus } from '@/domain/payment'

/**
 * Full subscription details
 */
export interface SubscriptionDTO {
  id: string
  userId: string
  planType: SubscriptionPlanType
  planName: string
  planDetails: {
    features: string[]
    freeVerifications: number
    hasUnlimitedVerifications: boolean
    hasPrioritySupport: boolean
  }
  billingCycle: BillingCycleType
  billingCycleLabel: string
  status: SubscriptionStatus
  priceKobo: number
  priceFormatted: string
  currentPeriodStart: string
  currentPeriodEnd: string
  daysRemaining: number
  autoRenew: boolean
  cancelledAt: string | null
  cancelReason: string | null
  cancelledBy: string | null
  pausedAt: string | null
  pauseReason: string | null
  resumeDate: string | null
  paymentFailures: number
  isInGracePeriod: boolean
  isActive: boolean
  isPaused: boolean
  isCancelled: boolean
  isExpired: boolean
  needsRenewal: boolean
  createdAt: string
  updatedAt: string
}

/**
 * Summary for list views
 */
export interface SubscriptionSummaryDTO {
  id: string
  userId: string
  planType: SubscriptionPlanType
  planName: string
  status: SubscriptionStatus
  priceKobo: number
  priceFormatted: string
  currentPeriodEnd: string
  daysRemaining: number
  autoRenew: boolean
  isActive: boolean
  createdAt: string
}

/**
 * Subscription statistics
 */
export interface SubscriptionStatsDTO {
  totalSubscriptions: number
  activeSubscriptions: number
  pausedSubscriptions: number
  cancelledSubscriptions: number
  expiredSubscriptions: number
  byPlan: Record<SubscriptionPlanType, number>
  totalMRR: number
  churnRate: number
}

/**
 * Plan comparison for upgrade/downgrade
 */
export interface PlanComparisonDTO {
  currentPlan: SubscriptionPlanType
  targetPlan: SubscriptionPlanType
  isUpgrade: boolean
  proratedAmountKobo: number
  proratedAmountFormatted: string
  newPriceKobo: number
  newPriceFormatted: string
  effectiveDate: string
}

/**
 * Paginated subscriptions result
 */
export interface PaginatedSubscriptionsDTO {
  subscriptions: SubscriptionSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Available plan for display
 */
export interface AvailablePlanDTO {
  planType: SubscriptionPlanType
  name: string
  description: string
  monthlyPriceKobo: number
  monthlyPriceFormatted: string
  quarterlyPriceKobo: number
  quarterlyPriceFormatted: string
  yearlyPriceKobo: number
  yearlyPriceFormatted: string
  features: string[]
  freeVerifications: number
  hasUnlimitedVerifications: boolean
  hasPrioritySupport: boolean
}
