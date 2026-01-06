/**
 * Subscription Domain Events
 *
 * Events emitted by the Subscription aggregate during lifecycle changes.
 */

import { BaseDomainEvent } from '@/domain/shared/entities'
import { SubscriptionPlanType, BillingCycleType } from '../value-objects/subscription-plan'

interface SubscriptionEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

// ============================================================================
// Subscription Created
// ============================================================================

export class SubscriptionCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.created' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly billingCycle: BillingCycleType
  readonly amountKobo: number
  readonly startDate: string
  readonly endDate: string
  readonly autoRenew: boolean

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      billingCycle: BillingCycleType
      amountKobo: number
      startDate: string
      endDate: string
      autoRenew: boolean
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.billingCycle = props.billingCycle
    this.amountKobo = props.amountKobo
    this.startDate = props.startDate
    this.endDate = props.endDate
    this.autoRenew = props.autoRenew
  }
}

// ============================================================================
// Subscription Activated
// ============================================================================

export class SubscriptionActivatedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.activated' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly transactionId: string
  readonly activatedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      transactionId: string
      activatedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.transactionId = props.transactionId
    this.activatedAt = props.activatedAt
  }
}

// ============================================================================
// Subscription Renewed
// ============================================================================

export class SubscriptionRenewedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.renewed' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly amountKobo: number
  readonly transactionId: string
  readonly previousEndDate: string
  readonly newEndDate: string
  readonly renewedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      amountKobo: number
      transactionId: string
      previousEndDate: string
      newEndDate: string
      renewedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.amountKobo = props.amountKobo
    this.transactionId = props.transactionId
    this.previousEndDate = props.previousEndDate
    this.newEndDate = props.newEndDate
    this.renewedAt = props.renewedAt
  }
}

// ============================================================================
// Subscription Upgraded
// ============================================================================

export class SubscriptionUpgradedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.upgraded' as const
  readonly userId: string
  readonly previousPlan: SubscriptionPlanType
  readonly newPlan: SubscriptionPlanType
  readonly proratedAmountKobo: number
  readonly transactionId?: string
  readonly upgradedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      previousPlan: SubscriptionPlanType
      newPlan: SubscriptionPlanType
      proratedAmountKobo: number
      transactionId?: string
      upgradedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.previousPlan = props.previousPlan
    this.newPlan = props.newPlan
    this.proratedAmountKobo = props.proratedAmountKobo
    this.transactionId = props.transactionId
    this.upgradedAt = props.upgradedAt
  }
}

// ============================================================================
// Subscription Downgraded
// ============================================================================

export class SubscriptionDowngradedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.downgraded' as const
  readonly userId: string
  readonly previousPlan: SubscriptionPlanType
  readonly newPlan: SubscriptionPlanType
  readonly effectiveDate: string
  readonly downgradedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      previousPlan: SubscriptionPlanType
      newPlan: SubscriptionPlanType
      effectiveDate: string
      downgradedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.previousPlan = props.previousPlan
    this.newPlan = props.newPlan
    this.effectiveDate = props.effectiveDate
    this.downgradedAt = props.downgradedAt
  }
}

// ============================================================================
// Subscription Cancelled
// ============================================================================

export class SubscriptionCancelledEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.cancelled' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly reason: string
  readonly cancelledBy?: string
  readonly effectiveDate: string
  readonly cancelledAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      reason: string
      cancelledBy?: string
      effectiveDate: string
      cancelledAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.reason = props.reason
    this.cancelledBy = props.cancelledBy
    this.effectiveDate = props.effectiveDate
    this.cancelledAt = props.cancelledAt
  }
}

// ============================================================================
// Subscription Expired
// ============================================================================

export class SubscriptionExpiredEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.expired' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly expiredAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      expiredAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.expiredAt = props.expiredAt
  }
}

// ============================================================================
// Subscription Payment Failed
// ============================================================================

export class SubscriptionPaymentFailedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.payment_failed' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly amountKobo: number
  readonly reason: string
  readonly attemptNumber: number
  readonly nextRetryAt?: string
  readonly failedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      amountKobo: number
      reason: string
      attemptNumber: number
      nextRetryAt?: string
      failedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.amountKobo = props.amountKobo
    this.reason = props.reason
    this.attemptNumber = props.attemptNumber
    this.nextRetryAt = props.nextRetryAt
    this.failedAt = props.failedAt
  }
}

// ============================================================================
// Subscription Paused
// ============================================================================

export class SubscriptionPausedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.paused' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly reason: string
  readonly resumeDate?: string
  readonly pausedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      reason: string
      resumeDate?: string
      pausedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.reason = props.reason
    this.resumeDate = props.resumeDate
    this.pausedAt = props.pausedAt
  }
}

// ============================================================================
// Subscription Resumed
// ============================================================================

export class SubscriptionResumedEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.resumed' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly resumedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      resumedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.resumedAt = props.resumedAt
  }
}

// ============================================================================
// Subscription Expiring Soon (for notifications)
// ============================================================================

export class SubscriptionExpiringSoonEvent extends BaseDomainEvent {
  readonly eventType = 'subscription.expiring_soon' as const
  readonly userId: string
  readonly planType: SubscriptionPlanType
  readonly daysRemaining: number
  readonly expiresAt: string
  readonly notifiedAt: string

  constructor(
    props: SubscriptionEventProps & {
      userId: string
      planType: SubscriptionPlanType
      daysRemaining: number
      expiresAt: string
      notifiedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.planType = props.planType
    this.daysRemaining = props.daysRemaining
    this.expiresAt = props.expiresAt
    this.notifiedAt = props.notifiedAt
  }
}

// ============================================================================
// Event Union Type
// ============================================================================

export type SubscriptionEvent =
  | SubscriptionCreatedEvent
  | SubscriptionActivatedEvent
  | SubscriptionRenewedEvent
  | SubscriptionUpgradedEvent
  | SubscriptionDowngradedEvent
  | SubscriptionCancelledEvent
  | SubscriptionExpiredEvent
  | SubscriptionPaymentFailedEvent
  | SubscriptionPausedEvent
  | SubscriptionResumedEvent
  | SubscriptionExpiringSoonEvent
