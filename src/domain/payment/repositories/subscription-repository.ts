/**
 * Subscription Repository Interface
 *
 * Defines the contract for Subscription persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Subscription, SubscriptionStatus } from '../aggregates/subscription'
import { SubscriptionId } from '../value-objects/subscription-id'
import { SubscriptionPlanType, BillingCycleType } from '../value-objects/subscription-plan'

export interface SubscriptionFilterOptions {
  userId?: string
  status?: SubscriptionStatus | SubscriptionStatus[]
  planType?: SubscriptionPlanType | SubscriptionPlanType[]
  billingCycle?: BillingCycleType | BillingCycleType[]
  autoRenew?: boolean
  expiringWithinDays?: number
  needsRenewal?: boolean
}

export interface SubscriptionSortOptions {
  field: 'createdAt' | 'currentPeriodEnd' | 'planType' | 'status'
  direction: 'asc' | 'desc'
}

export interface PaginatedSubscriptions {
  subscriptions: Subscription[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface SubscriptionStats {
  totalSubscriptions: number
  activeSubscriptions: number
  pausedSubscriptions: number
  cancelledSubscriptions: number
  expiredSubscriptions: number
  byPlan: Record<SubscriptionPlanType, number>
  totalMRR: number // Monthly Recurring Revenue in kobo
  churnRate: number // Percentage
}

export class SubscriptionNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Subscription', identifier)
  }
}

export class SubscriptionPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface ISubscriptionRepository {
  /**
   * Find a subscription by ID
   */
  findById(id: SubscriptionId): Promise<Result<Subscription, SubscriptionNotFoundError>>

  /**
   * Find subscription by user ID
   */
  findByUserId(userId: string): Promise<Result<Subscription, SubscriptionNotFoundError>>

  /**
   * Find active subscription for a user
   */
  findActiveByUserId(userId: string): Promise<Result<Subscription, SubscriptionNotFoundError>>

  /**
   * Find all subscriptions for a user (including historical)
   */
  findAllByUserId(
    userId: string,
    options?: {
      sort?: SubscriptionSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedSubscriptions>

  /**
   * Find all subscriptions (admin)
   */
  findAll(options?: {
    filters?: SubscriptionFilterOptions
    sort?: SubscriptionSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedSubscriptions>

  /**
   * Find subscriptions needing renewal
   */
  findNeedingRenewal(limit?: number): Promise<Subscription[]>

  /**
   * Find subscription by payment reference
   */
  findByPaymentReference(paymentReference: string): Promise<Result<Subscription, SubscriptionNotFoundError>>

  /**
   * Find subscriptions expiring soon (for notifications)
   */
  findExpiringSoon(daysBeforeExpiry: number, limit?: number): Promise<Subscription[]>

  /**
   * Find subscriptions pending renewal
   */
  findPendingRenewal(limit?: number): Promise<Subscription[]>

  /**
   * Find subscriptions expiring within days
   */
  findExpiringWithinDays(days: number, limit?: number): Promise<Subscription[]>

  /**
   * Find subscriptions with payment failures
   */
  findWithPaymentFailures(maxFailures?: number): Promise<Subscription[]>

  /**
   * Find subscriptions that should be expired
   */
  findShouldExpire(): Promise<Subscription[]>

  /**
   * Check if subscription exists
   */
  exists(id: SubscriptionId): Promise<boolean>

  /**
   * Check if user has active subscription
   */
  hasActiveSubscription(userId: string): Promise<boolean>

  /**
   * Get user's current plan type (if any)
   */
  getCurrentPlanType(userId: string): Promise<SubscriptionPlanType | null>

  /**
   * Save a new subscription
   */
  save(subscription: Subscription): Promise<Result<void, SubscriptionPersistenceError>>

  /**
   * Update an existing subscription
   */
  update(subscription: Subscription): Promise<Result<void, SubscriptionPersistenceError>>

  /**
   * Get subscription statistics
   */
  getStats(): Promise<SubscriptionStats>

  /**
   * Get statistics by plan type
   */
  getStatsByPlan(): Promise<Record<SubscriptionPlanType, {
    active: number
    cancelled: number
    expired: number
    revenue: number
  }>>

  /**
   * Count subscriptions by status
   */
  countByStatus(): Promise<Record<SubscriptionStatus, number>>

  /**
   * Get churn data for period
   */
  getChurnData(dateRange: { start: Date; end: Date }): Promise<{
    churned: number
    retained: number
    churnRate: number
  }>
}
