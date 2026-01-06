/**
 * Subscription Plan Value Objects
 *
 * Types and values for subscription plans and billing cycles.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

// ============================================================================
// Subscription Plan Type
// ============================================================================

export const SUBSCRIPTION_PLAN_TYPES = ['basic', 'pro', 'enterprise'] as const
export type SubscriptionPlanType = (typeof SUBSCRIPTION_PLAN_TYPES)[number]

interface PlanMetadata {
  name: string
  description: string
  tier: number
}

const PLAN_METADATA: Record<SubscriptionPlanType, PlanMetadata> = {
  basic: {
    name: 'Basic',
    description: 'Essential features for individual users',
    tier: 1,
  },
  pro: {
    name: 'Pro',
    description: 'Advanced features for power users',
    tier: 2,
  },
  enterprise: {
    name: 'Enterprise',
    description: 'Full access with priority support',
    tier: 3,
  },
}

export class SubscriptionPlan {
  private readonly _value: SubscriptionPlanType

  private constructor(value: SubscriptionPlanType) {
    this._value = value
  }

  get value(): SubscriptionPlanType {
    return this._value
  }

  get name(): string {
    return PLAN_METADATA[this._value].name
  }

  get description(): string {
    return PLAN_METADATA[this._value].description
  }

  get tier(): number {
    return PLAN_METADATA[this._value].tier
  }

  static create(value: string): Result<SubscriptionPlan, ValidationError> {
    if (!SUBSCRIPTION_PLAN_TYPES.includes(value as SubscriptionPlanType)) {
      return Result.fail(
        new ValidationError(
          'SubscriptionPlan',
          `Invalid plan: ${value}. Must be one of: ${SUBSCRIPTION_PLAN_TYPES.join(', ')}`
        )
      )
    }
    return Result.ok(new SubscriptionPlan(value as SubscriptionPlanType))
  }

  static basic(): SubscriptionPlan {
    return new SubscriptionPlan('basic')
  }

  static pro(): SubscriptionPlan {
    return new SubscriptionPlan('pro')
  }

  static enterprise(): SubscriptionPlan {
    return new SubscriptionPlan('enterprise')
  }

  isHigherThan(other: SubscriptionPlan): boolean {
    return this.tier > other.tier
  }

  isLowerThan(other: SubscriptionPlan): boolean {
    return this.tier < other.tier
  }

  equals(other: SubscriptionPlan): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: SubscriptionPlanType; name: string; tier: number } {
    return {
      value: this._value,
      name: this.name,
      tier: this.tier,
    }
  }
}

// ============================================================================
// Billing Cycle
// ============================================================================

export const BILLING_CYCLES = ['monthly', 'quarterly', 'yearly'] as const
export type BillingCycleType = (typeof BILLING_CYCLES)[number]

interface CycleMetadata {
  label: string
  months: number
  discountPercent: number
}

const CYCLE_METADATA: Record<BillingCycleType, CycleMetadata> = {
  monthly: {
    label: 'Monthly',
    months: 1,
    discountPercent: 0,
  },
  quarterly: {
    label: 'Quarterly',
    months: 3,
    discountPercent: 10,
  },
  yearly: {
    label: 'Yearly',
    months: 12,
    discountPercent: 20,
  },
}

export class BillingCycle {
  private readonly _value: BillingCycleType

  private constructor(value: BillingCycleType) {
    this._value = value
  }

  get value(): BillingCycleType {
    return this._value
  }

  get label(): string {
    return CYCLE_METADATA[this._value].label
  }

  get months(): number {
    return CYCLE_METADATA[this._value].months
  }

  get discountPercent(): number {
    return CYCLE_METADATA[this._value].discountPercent
  }

  static create(value: string): Result<BillingCycle, ValidationError> {
    if (!BILLING_CYCLES.includes(value as BillingCycleType)) {
      return Result.fail(
        new ValidationError(
          'BillingCycle',
          `Invalid cycle: ${value}. Must be one of: ${BILLING_CYCLES.join(', ')}`
        )
      )
    }
    return Result.ok(new BillingCycle(value as BillingCycleType))
  }

  static monthly(): BillingCycle {
    return new BillingCycle('monthly')
  }

  static quarterly(): BillingCycle {
    return new BillingCycle('quarterly')
  }

  static yearly(): BillingCycle {
    return new BillingCycle('yearly')
  }

  /**
   * Calculate discounted price for this cycle
   */
  calculatePrice(monthlyPriceKobo: number): number {
    const basePrice = monthlyPriceKobo * this.months
    const discount = basePrice * (this.discountPercent / 100)
    return Math.round(basePrice - discount)
  }

  /**
   * Calculate the end date from a start date
   */
  calculateEndDate(startDate: Date): Date {
    const endDate = new Date(startDate)
    endDate.setMonth(endDate.getMonth() + this.months)
    return endDate
  }

  equals(other: BillingCycle): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: BillingCycleType; label: string; months: number; discountPercent: number } {
    return {
      value: this._value,
      label: this.label,
      months: this.months,
      discountPercent: this.discountPercent,
    }
  }
}
