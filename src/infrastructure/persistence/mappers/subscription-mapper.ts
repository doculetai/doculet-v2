/**
 * Subscription Mapper
 *
 * Maps between Subscription aggregate and Supabase subscriptions table.
 */

import { Subscription, SubscriptionStatus } from '@/domain/payment/aggregates/subscription'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { SubscriptionPlanType, BillingCycleType } from '@/domain/payment/value-objects/subscription-plan'

// ============================================================================
// Persistence Data Interface
// ============================================================================

/**
 * Database row structure for subscriptions table
 */
export interface SubscriptionPersistenceData {
  id: string
  user_id: string

  // Plan details
  plan_type: string
  billing_cycle: string

  // Status
  status: string

  // Period
  current_period_start: string
  current_period_end: string

  // Auto-renewal
  auto_renew: boolean

  // Cancellation
  cancelled_at: string | null
  cancel_reason: string | null
  cancelled_by: string | null

  // Pause
  paused_at: string | null
  pause_reason: string | null
  resume_date: string | null

  // Payment tracking
  payment_failures: number
  last_payment_failure: string | null
  last_transaction_id: string | null

  // Aggregate metadata
  version: number
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

// ============================================================================
// Subscription Mapper
// ============================================================================

export class SubscriptionMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: SubscriptionPersistenceData): Subscription | null {
    try {
      const subscriptionId = SubscriptionId.fromTrusted(row.id)
      const userId = UserId.fromTrusted(row.user_id)

      const subscription = Subscription.reconstitute({
        id: subscriptionId,
        userId,
        planType: row.plan_type as SubscriptionPlanType,
        billingCycle: row.billing_cycle as BillingCycleType,
        status: row.status as SubscriptionStatus,
        currentPeriodStart: new Date(row.current_period_start),
        currentPeriodEnd: new Date(row.current_period_end),
        autoRenew: row.auto_renew,
        cancelledAt: row.cancelled_at ? new Date(row.cancelled_at) : undefined,
        cancelReason: row.cancel_reason ?? undefined,
        cancelledBy: row.cancelled_by ?? undefined,
        pausedAt: row.paused_at ? new Date(row.paused_at) : undefined,
        pauseReason: row.pause_reason ?? undefined,
        resumeDate: row.resume_date ? new Date(row.resume_date) : undefined,
        paymentFailures: row.payment_failures,
        lastPaymentFailure: row.last_payment_failure ? new Date(row.last_payment_failure) : undefined,
        lastTransactionId: row.last_transaction_id ?? undefined,
        auditInfo: {
          createdAt: new Date(row.created_at),
          createdBy: row.created_by ?? undefined,
          updatedAt: new Date(row.updated_at),
          updatedBy: row.updated_by ?? undefined,
        },
        version: row.version,
      })

      return subscription
    } catch (error) {
      console.error('Failed to reconstitute Subscription:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(
    subscription: Subscription
  ): Omit<SubscriptionPersistenceData, 'created_at' | 'updated_at'> {
    return {
      id: subscription.id.value,
      user_id: subscription.userId.value,
      plan_type: subscription.planType,
      billing_cycle: subscription.billingCycle,
      status: subscription.status,
      current_period_start: subscription.currentPeriodStart.toISOString(),
      current_period_end: subscription.currentPeriodEnd.toISOString(),
      auto_renew: subscription.autoRenew,
      cancelled_at: subscription.cancelledAt?.toISOString() ?? null,
      cancel_reason: subscription.cancelReason ?? null,
      cancelled_by: subscription.cancelledBy ?? null,
      paused_at: subscription.pausedAt?.toISOString() ?? null,
      pause_reason: subscription.pauseReason ?? null,
      resume_date: subscription.resumeDate?.toISOString() ?? null,
      payment_failures: subscription.paymentFailures,
      last_payment_failure: subscription.lastPaymentFailure?.toISOString() ?? null,
      last_transaction_id: subscription.lastTransactionId ?? null,
      version: subscription.version,
      created_by: subscription.auditInfo.createdBy ?? null,
      updated_by: subscription.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert domain aggregate to partial database row for update
   */
  static toUpdate(subscription: Subscription): Partial<SubscriptionPersistenceData> {
    return {
      plan_type: subscription.planType,
      billing_cycle: subscription.billingCycle,
      status: subscription.status,
      current_period_start: subscription.currentPeriodStart.toISOString(),
      current_period_end: subscription.currentPeriodEnd.toISOString(),
      auto_renew: subscription.autoRenew,
      cancelled_at: subscription.cancelledAt?.toISOString() ?? null,
      cancel_reason: subscription.cancelReason ?? null,
      cancelled_by: subscription.cancelledBy ?? null,
      paused_at: subscription.pausedAt?.toISOString() ?? null,
      pause_reason: subscription.pauseReason ?? null,
      resume_date: subscription.resumeDate?.toISOString() ?? null,
      payment_failures: subscription.paymentFailures,
      last_payment_failure: subscription.lastPaymentFailure?.toISOString() ?? null,
      last_transaction_id: subscription.lastTransactionId ?? null,
      version: subscription.version + 1,
      updated_at: new Date().toISOString(),
      updated_by: subscription.auditInfo.updatedBy ?? null,
    }
  }
}
