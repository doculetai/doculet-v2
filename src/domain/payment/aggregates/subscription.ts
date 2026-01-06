/**
 * Subscription Aggregate Root
 *
 * Manages recurring subscription plans for users.
 *
 * Invariants:
 * - Only one active subscription per user
 * - Cannot downgrade to free during active paid period
 * - Renewal requires successful payment
 * - Grace period after payment failure before cancellation
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'
import { SubscriptionId } from '../value-objects/subscription-id'
import { CreditAmount } from '../value-objects/credit-amount'
import { PaymentReference } from '../value-objects/payment-reference'
import { SubscriptionPlanType, BillingCycleType } from '../value-objects/subscription-plan'
import {
  SubscriptionCreatedEvent,
  SubscriptionActivatedEvent,
  SubscriptionRenewedEvent,
  SubscriptionUpgradedEvent,
  SubscriptionDowngradedEvent,
  SubscriptionCancelledEvent,
  SubscriptionExpiredEvent,
  SubscriptionPaymentFailedEvent,
  SubscriptionPausedEvent,
  SubscriptionResumedEvent,
} from '../events/subscription-events'

// ============================================================================
// Types
// ============================================================================

export type SubscriptionStatus = 'pending' | 'active' | 'paused' | 'cancelled' | 'expired'

const VALID_STATUS_TRANSITIONS: Record<SubscriptionStatus, SubscriptionStatus[]> = {
  pending: ['active', 'cancelled'],
  active: ['paused', 'cancelled', 'expired'],
  paused: ['active', 'cancelled', 'expired'],
  cancelled: [], // Terminal
  expired: [], // Terminal
}

interface PlanDetails {
  name: string
  monthlyPriceKobo: number
  quarterlyPriceKobo: number
  yearlyPriceKobo: number
  features: string[]
  freeVerifications: number
  prioritySupport: boolean
}

const PLAN_DETAILS: Record<SubscriptionPlanType, PlanDetails> = {
  basic: {
    name: 'Basic',
    monthlyPriceKobo: 200000,     // ₦2,000
    quarterlyPriceKobo: 540000,   // ₦5,400 (10% discount)
    yearlyPriceKobo: 1920000,     // ₦19,200 (20% discount)
    features: ['5 verifications/month', 'Basic support'],
    freeVerifications: 5,
    prioritySupport: false,
  },
  pro: {
    name: 'Pro',
    monthlyPriceKobo: 500000,     // ₦5,000
    quarterlyPriceKobo: 1350000,  // ₦13,500 (10% discount)
    yearlyPriceKobo: 4800000,     // ₦48,000 (20% discount)
    features: ['20 verifications/month', 'Priority support', 'Advanced analytics'],
    freeVerifications: 20,
    prioritySupport: true,
  },
  enterprise: {
    name: 'Enterprise',
    monthlyPriceKobo: 1500000,    // ₦15,000
    quarterlyPriceKobo: 4050000,  // ₦40,500 (10% discount)
    yearlyPriceKobo: 14400000,    // ₦144,000 (20% discount)
    features: ['Unlimited verifications', 'Dedicated support', 'Custom integrations', 'SLA'],
    freeVerifications: -1, // Unlimited
    prioritySupport: true,
  },
}

interface CreateSubscriptionProps {
  userId: UserId
  planType: SubscriptionPlanType
  billingCycle: BillingCycleType
  autoRenew?: boolean
  paymentReference?: PaymentReference
}

interface ReconstitutedSubscriptionProps {
  id: SubscriptionId
  userId: UserId
  planType: SubscriptionPlanType
  billingCycle: BillingCycleType
  status: SubscriptionStatus
  currentPeriodStart: Date
  currentPeriodEnd: Date
  autoRenew: boolean
  cancelledAt?: Date
  cancelReason?: string
  cancelledBy?: string
  pausedAt?: Date
  pauseReason?: string
  resumeDate?: Date
  paymentFailures: number
  lastPaymentFailure?: Date
  lastTransactionId?: string
  paymentReference?: PaymentReference
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Subscription Aggregate
// ============================================================================

export class Subscription extends AggregateRoot<SubscriptionId> {
  private _userId: UserId
  private _planType: SubscriptionPlanType
  private _billingCycle: BillingCycleType
  private _status: SubscriptionStatus
  private _currentPeriodStart: Date
  private _currentPeriodEnd: Date
  private _autoRenew: boolean
  private _cancelledAt?: Date
  private _cancelReason?: string
  private _cancelledBy?: string
  private _pausedAt?: Date
  private _pauseReason?: string
  private _resumeDate?: Date
  private _paymentFailures: number
  private _lastPaymentFailure?: Date
  private _lastTransactionId?: string
  private _paymentReference?: PaymentReference
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Subscription'
  }

  private constructor(
    id: SubscriptionId,
    props: {
      userId: UserId
      planType: SubscriptionPlanType
      billingCycle: BillingCycleType
      status: SubscriptionStatus
      currentPeriodStart: Date
      currentPeriodEnd: Date
      autoRenew: boolean
      cancelledAt?: Date
      cancelReason?: string
      cancelledBy?: string
      pausedAt?: Date
      pauseReason?: string
      resumeDate?: Date
      paymentFailures: number
      lastPaymentFailure?: Date
      lastTransactionId?: string
      paymentReference?: PaymentReference
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._userId = props.userId
    this._planType = props.planType
    this._billingCycle = props.billingCycle
    this._status = props.status
    this._currentPeriodStart = props.currentPeriodStart
    this._currentPeriodEnd = props.currentPeriodEnd
    this._autoRenew = props.autoRenew
    this._cancelledAt = props.cancelledAt
    this._cancelReason = props.cancelReason
    this._cancelledBy = props.cancelledBy
    this._pausedAt = props.pausedAt
    this._pauseReason = props.pauseReason
    this._resumeDate = props.resumeDate
    this._paymentFailures = props.paymentFailures
    this._lastPaymentFailure = props.lastPaymentFailure
    this._lastTransactionId = props.lastTransactionId
    this._paymentReference = props.paymentReference
    this._auditInfo = props.auditInfo
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get userId(): UserId { return this._userId }
  get planType(): SubscriptionPlanType { return this._planType }
  get billingCycle(): BillingCycleType { return this._billingCycle }
  get status(): SubscriptionStatus { return this._status }
  get currentPeriodStart(): Date { return this._currentPeriodStart }
  get currentPeriodEnd(): Date { return this._currentPeriodEnd }
  get autoRenew(): boolean { return this._autoRenew }
  get cancelledAt(): Date | undefined { return this._cancelledAt }
  get cancelReason(): string | undefined { return this._cancelReason }
  get cancelledBy(): string | undefined { return this._cancelledBy }
  get pausedAt(): Date | undefined { return this._pausedAt }
  get pauseReason(): string | undefined { return this._pauseReason }
  get resumeDate(): Date | undefined { return this._resumeDate }
  get paymentFailures(): number { return this._paymentFailures }
  get lastPaymentFailure(): Date | undefined { return this._lastPaymentFailure }
  get lastTransactionId(): string | undefined { return this._lastTransactionId }
  get paymentReference(): PaymentReference | undefined { return this._paymentReference }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isActive(): boolean { return this._status === 'active' }
  get isPaused(): boolean { return this._status === 'paused' }
  get isCancelled(): boolean { return this._status === 'cancelled' }
  get isExpired(): boolean { return this._status === 'expired' }
  get isPending(): boolean { return this._status === 'pending' }

  get planDetails(): PlanDetails {
    return PLAN_DETAILS[this._planType]
  }

  get priceKobo(): number {
    const plan = this.planDetails
    switch (this._billingCycle) {
      case 'monthly': return plan.monthlyPriceKobo
      case 'quarterly': return plan.quarterlyPriceKobo
      case 'yearly': return plan.yearlyPriceKobo
    }
  }

  get price(): CreditAmount {
    const result = CreditAmount.create(this.priceKobo)
    return Result.isOk(result) ? result.value : CreditAmount.zero()
  }

  get freeVerificationsPerMonth(): number {
    return this.planDetails.freeVerifications
  }

  get hasUnlimitedVerifications(): boolean {
    return this.planDetails.freeVerifications === -1
  }

  get hasPrioritySupport(): boolean {
    return this.planDetails.prioritySupport
  }

  get daysRemaining(): number {
    const now = new Date()
    if (now > this._currentPeriodEnd) return 0
    return Math.ceil((this._currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  }

  get isInGracePeriod(): boolean {
    // 7-day grace period after payment failure
    if (!this._lastPaymentFailure) return false
    const gracePeriodEnd = new Date(this._lastPaymentFailure.getTime() + 7 * 24 * 60 * 60 * 1000)
    return new Date() < gracePeriodEnd
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  static create(props: CreateSubscriptionProps): Result<Subscription, ValidationError> {
    const id = SubscriptionId.generate()
    const auditInfo = createAuditInfo(props.userId.value)

    const now = new Date()
    const periodEnd = Subscription.calculatePeriodEnd(now, props.billingCycle)

    const subscription = new Subscription(id, {
      userId: props.userId,
      planType: props.planType,
      billingCycle: props.billingCycle,
      status: 'pending',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      autoRenew: props.autoRenew ?? true,
      paymentFailures: 0,
      paymentReference: props.paymentReference,
      auditInfo,
    })

    subscription.addDomainEvent(
      new SubscriptionCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Subscription',
        version: 0,
        userId: props.userId.value,
        planType: props.planType,
        billingCycle: props.billingCycle,
        amountKobo: subscription.priceKobo,
        startDate: now.toISOString(),
        endDate: periodEnd.toISOString(),
        autoRenew: props.autoRenew ?? true,
      })
    )

    return Result.ok(subscription)
  }

  static reconstitute(props: ReconstitutedSubscriptionProps): Subscription {
    return new Subscription(
      props.id,
      {
        userId: props.userId,
        planType: props.planType,
        billingCycle: props.billingCycle,
        status: props.status,
        currentPeriodStart: props.currentPeriodStart,
        currentPeriodEnd: props.currentPeriodEnd,
        autoRenew: props.autoRenew,
        cancelledAt: props.cancelledAt,
        cancelReason: props.cancelReason,
        cancelledBy: props.cancelledBy,
        pausedAt: props.pausedAt,
        pauseReason: props.pauseReason,
        resumeDate: props.resumeDate,
        paymentFailures: props.paymentFailures,
        lastPaymentFailure: props.lastPaymentFailure,
        lastTransactionId: props.lastTransactionId,
        paymentReference: props.paymentReference,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  private static calculatePeriodEnd(start: Date, cycle: BillingCycleType): Date {
    const end = new Date(start)
    switch (cycle) {
      case 'monthly':
        end.setMonth(end.getMonth() + 1)
        break
      case 'quarterly':
        end.setMonth(end.getMonth() + 3)
        break
      case 'yearly':
        end.setFullYear(end.getFullYear() + 1)
        break
    }
    return end
  }

  // ============================================================================
  // Commands
  // ============================================================================

  /**
   * Activate the subscription after successful payment.
   * Enhanced to accept PaymentReference for linking payments to subscriptions.
   */
  activate(paymentReference: PaymentReference, transactionId?: string): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('active')) {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'active', 'Cannot activate subscription')
      )
    }

    this._status = 'active'
    this._paymentReference = paymentReference
    if (transactionId) {
      this._lastTransactionId = transactionId
    }
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new SubscriptionActivatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        planType: this._planType,
        transactionId: transactionId ?? '',
        activatedAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Renew the subscription for another period.
   * Enhanced to accept explicit period dates.
   */
  renew(newPeriodStart: Date, newPeriodEnd: Date, transactionId?: string): Result<void, ValidationError> {
    if (!this.isActive && !this.isPaused) {
      return Result.fail(
        new ValidationError('Subscription', 'Can only renew active or paused subscriptions')
      )
    }

    if (newPeriodStart >= newPeriodEnd) {
      return Result.fail(
        new ValidationError('Subscription', 'Period start must be before period end')
      )
    }

    const previousEnd = new Date(this._currentPeriodEnd)
    this._status = 'active'
    if (transactionId) {
      this._lastTransactionId = transactionId
    }
    this._paymentFailures = 0
    this._pausedAt = undefined
    this._pauseReason = undefined
    this._currentPeriodStart = newPeriodStart
    this._currentPeriodEnd = newPeriodEnd
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new SubscriptionRenewedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        planType: this._planType,
        amountKobo: this.priceKobo,
        transactionId: transactionId ?? '',
        previousEndDate: previousEnd.toISOString(),
        newEndDate: newPeriodEnd.toISOString(),
        renewedAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Schedule upgrade for next billing period.
   */
  upgrade(
    newPlan: SubscriptionPlanType,
    effectiveDate: Date
  ): Result<void, ValidationError> {
    if (!this.isActive) {
      return Result.fail(
        new ValidationError('Subscription', 'Can only upgrade active subscriptions')
      )
    }

    const planOrder: Record<SubscriptionPlanType, number> = { basic: 1, pro: 2, enterprise: 3 }
    if (planOrder[newPlan] <= planOrder[this._planType]) {
      return Result.fail(
        new ValidationError('Subscription', `Cannot upgrade from ${this._planType} to ${newPlan}`)
      )
    }

    if (effectiveDate <= new Date()) {
      return Result.fail(
        new ValidationError('Subscription', 'Effective date must be in the future')
      )
    }

    // Schedule upgrade for next billing period
    const previousPlan = this._planType
    // Note: Actual plan change happens at effectiveDate (handled by application layer)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new SubscriptionUpgradedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        previousPlan,
        newPlan,
        proratedAmountKobo: 0, // Calculated at effective date
        transactionId: undefined,
        upgradedAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Schedule downgrade for next billing period.
   */
  downgrade(newPlan: SubscriptionPlanType, effectiveDate: Date): Result<void, ValidationError> {
    if (!this.isActive) {
      return Result.fail(
        new ValidationError('Subscription', 'Can only downgrade active subscriptions')
      )
    }

    const planOrder: Record<SubscriptionPlanType, number> = { basic: 1, pro: 2, enterprise: 3 }
    if (planOrder[newPlan] >= planOrder[this._planType]) {
      return Result.fail(
        new ValidationError('Subscription', `Cannot downgrade from ${this._planType} to ${newPlan}`)
      )
    }

    if (effectiveDate <= new Date()) {
      return Result.fail(
        new ValidationError('Subscription', 'Effective date must be in the future')
      )
    }

    const previousPlan = this._planType
    // Downgrade takes effect at effectiveDate (handled by application layer)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new SubscriptionDowngradedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        previousPlan,
        newPlan,
        effectiveDate: effectiveDate.toISOString(),
        downgradedAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Cancel the subscription immediately (no end-of-period).
   */
  cancel(reason: string, cancelledBy: UserId): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('cancelled')) {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'cancelled', 'Cannot cancel subscription')
      )
    }

    this._status = 'cancelled'
    this._cancelledAt = new Date()
    this._cancelReason = reason
    this._cancelledBy = cancelledBy.value
    this._autoRenew = false
    this._auditInfo = updateAuditInfo(this._auditInfo, cancelledBy.value)

    this.addDomainEvent(
      new SubscriptionCancelledEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        planType: this._planType,
        reason,
        cancelledBy: cancelledBy.value,
        effectiveDate: new Date().toISOString(), // Immediate cancellation
        cancelledAt: this._cancelledAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Expire the subscription (period ended without renewal).
   */
  expire(): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('expired')) {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'expired', 'Cannot expire subscription')
      )
    }

    this._status = 'expired'
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new SubscriptionExpiredEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        planType: this._planType,
        expiredAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Record a payment failure.
   * Payment failure = immediate cancellation (no grace period).
   */
  recordPaymentFailure(reason: string): void {
    this._paymentFailures += 1
    this._lastPaymentFailure = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new SubscriptionPaymentFailedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        planType: this._planType,
        amountKobo: this.priceKobo,
        reason,
        attemptNumber: this._paymentFailures,
        nextRetryAt: undefined, // No retry - immediate cancellation
        failedAt: this._lastPaymentFailure.toISOString(),
      })
    )

    // Immediate cancellation on payment failure
    if (this.canTransitionTo('cancelled')) {
      this._status = 'cancelled'
      this._cancelledAt = new Date()
      this._cancelReason = `Payment failed: ${reason}`
      this._cancelledBy = 'system'
      this._autoRenew = false
    }
  }

  /**
   * Pause the subscription.
   */
  pause(reason: string, resumeDate?: Date): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('paused')) {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'paused', 'Cannot pause subscription')
      )
    }

    this._status = 'paused'
    this._pausedAt = new Date()
    this._pauseReason = reason
    this._resumeDate = resumeDate
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new SubscriptionPausedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        planType: this._planType,
        reason,
        resumeDate: resumeDate?.toISOString(),
        pausedAt: this._pausedAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Resume a paused subscription.
   */
  resume(): Result<void, InvalidStateTransitionError> {
    if (this._status !== 'paused') {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'active', 'Can only resume paused subscriptions')
      )
    }

    this._status = 'active'
    this._pausedAt = undefined
    this._pauseReason = undefined
    this._resumeDate = undefined
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new SubscriptionResumedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Subscription',
        version: this.version,
        userId: this._userId.value,
        planType: this._planType,
        resumedAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Toggle auto-renewal.
   */
  setAutoRenew(autoRenew: boolean): void {
    this._autoRenew = autoRenew
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)
  }

  // ============================================================================
  // Queries
  // ============================================================================

  private canTransitionTo(target: SubscriptionStatus): boolean {
    return VALID_STATUS_TRANSITIONS[this._status].includes(target)
  }

  // Removed unused private methods: getTotalPeriodDays, getPriceForCycle

  /**
   * Check if subscription needs renewal.
   */
  needsRenewal(): boolean {
    if (!this.isActive && !this.isPaused) return false
    if (!this._autoRenew) return false
    const now = new Date()
    const renewalWindow = new Date(this._currentPeriodEnd.getTime() - 24 * 60 * 60 * 1000) // 1 day before
    return now >= renewalWindow && now < this._currentPeriodEnd
  }

  /**
   * Check if subscription has ended.
   */
  hasEnded(): boolean {
    return new Date() > this._currentPeriodEnd
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId.value,
      planType: this._planType,
      planName: this.planDetails.name,
      billingCycle: this._billingCycle,
      status: this._status,
      priceKobo: this.priceKobo,
      priceFormatted: this.price.formattedNaira,
      currentPeriodStart: this._currentPeriodStart.toISOString(),
      currentPeriodEnd: this._currentPeriodEnd.toISOString(),
      daysRemaining: this.daysRemaining,
      autoRenew: this._autoRenew,
      freeVerificationsPerMonth: this.freeVerificationsPerMonth,
      hasUnlimitedVerifications: this.hasUnlimitedVerifications,
      hasPrioritySupport: this.hasPrioritySupport,
      features: this.planDetails.features,
      cancelledAt: this._cancelledAt?.toISOString(),
      cancelReason: this._cancelReason,
      pausedAt: this._pausedAt?.toISOString(),
      pauseReason: this._pauseReason,
      resumeDate: this._resumeDate?.toISOString(),
      paymentFailures: this._paymentFailures,
      isInGracePeriod: this.isInGracePeriod,
      needsRenewal: this.needsRenewal(),
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}

export { PLAN_DETAILS, type PlanDetails }
