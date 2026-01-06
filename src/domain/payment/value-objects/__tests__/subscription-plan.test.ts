/**
 * SubscriptionPlan and BillingCycle Value Object Tests
 *
 * Comprehensive tests for SubscriptionPlan and BillingCycle value objects ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid values
 * - Plan and cycle metadata is correct
 * - Comparison methods work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import {
  SubscriptionPlan,
  BillingCycle,
  SUBSCRIPTION_PLAN_TYPES,
  BILLING_CYCLES,
} from '../subscription-plan'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('SubscriptionPlan', () => {
  describe('create factory method', () => {
    it('should create valid plan for all types', () => {
      for (const plan of SUBSCRIPTION_PLAN_TYPES) {
        const result = SubscriptionPlan.create(plan)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(plan)
        }
      }
    })

    it('should reject invalid plan', () => {
      const result = SubscriptionPlan.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })
  })

  describe('static factory methods', () => {
    it('should create basic plan', () => {
      const plan = SubscriptionPlan.basic()
      expect(plan.value).toBe('basic')
      expect(plan.tier).toBe(1)
    })

    it('should create pro plan', () => {
      const plan = SubscriptionPlan.pro()
      expect(plan.value).toBe('pro')
      expect(plan.tier).toBe(2)
    })

    it('should create enterprise plan', () => {
      const plan = SubscriptionPlan.enterprise()
      expect(plan.value).toBe('enterprise')
      expect(plan.tier).toBe(3)
    })
  })

  describe('plan metadata', () => {
    it('should return correct metadata for basic', () => {
      const plan = SubscriptionPlan.basic()
      expect(plan.name).toBe('Basic')
      expect(plan.description).toBe('Essential features for individual users')
      expect(plan.tier).toBe(1)
    })

    it('should return correct metadata for pro', () => {
      const plan = SubscriptionPlan.pro()
      expect(plan.name).toBe('Pro')
      expect(plan.description).toBe('Advanced features for power users')
      expect(plan.tier).toBe(2)
    })

    it('should return correct metadata for enterprise', () => {
      const plan = SubscriptionPlan.enterprise()
      expect(plan.name).toBe('Enterprise')
      expect(plan.description).toBe('Full access with priority support')
      expect(plan.tier).toBe(3)
    })
  })

  describe('comparison methods', () => {
    it('should correctly compare plan tiers', () => {
      const basic = SubscriptionPlan.basic()
      const pro = SubscriptionPlan.pro()
      const enterprise = SubscriptionPlan.enterprise()

      expect(pro.isHigherThan(basic)).toBe(true)
      expect(basic.isLowerThan(pro)).toBe(true)
      expect(enterprise.isHigherThan(pro)).toBe(true)
      expect(pro.isHigherThan(enterprise)).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another plan with same value', () => {
      const plan1 = SubscriptionPlan.basic()
      const plan2 = SubscriptionPlan.basic()

      expect(plan1.equals(plan2)).toBe(true)
    })

    it('should not be equal to different plan', () => {
      const plan1 = SubscriptionPlan.basic()
      const plan2 = SubscriptionPlan.pro()

      expect(plan1.equals(plan2)).toBe(false)
    })
  })
})

describe('BillingCycle', () => {
  describe('create factory method', () => {
    it('should create valid cycle for all types', () => {
      for (const cycle of BILLING_CYCLES) {
        const result = BillingCycle.create(cycle)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(cycle)
        }
      }
    })

    it('should reject invalid cycle', () => {
      const result = BillingCycle.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })
  })

  describe('static factory methods', () => {
    it('should create monthly cycle', () => {
      const cycle = BillingCycle.monthly()
      expect(cycle.value).toBe('monthly')
      expect(cycle.months).toBe(1)
      expect(cycle.discountPercent).toBe(0)
    })

    it('should create quarterly cycle', () => {
      const cycle = BillingCycle.quarterly()
      expect(cycle.value).toBe('quarterly')
      expect(cycle.months).toBe(3)
      expect(cycle.discountPercent).toBe(10)
    })

    it('should create yearly cycle', () => {
      const cycle = BillingCycle.yearly()
      expect(cycle.value).toBe('yearly')
      expect(cycle.months).toBe(12)
      expect(cycle.discountPercent).toBe(20)
    })
  })

  describe('cycle metadata', () => {
    it('should return correct metadata for monthly', () => {
      const cycle = BillingCycle.monthly()
      expect(cycle.label).toBe('Monthly')
      expect(cycle.months).toBe(1)
      expect(cycle.discountPercent).toBe(0)
    })

    it('should return correct metadata for quarterly', () => {
      const cycle = BillingCycle.quarterly()
      expect(cycle.label).toBe('Quarterly')
      expect(cycle.months).toBe(3)
      expect(cycle.discountPercent).toBe(10)
    })

    it('should return correct metadata for yearly', () => {
      const cycle = BillingCycle.yearly()
      expect(cycle.label).toBe('Yearly')
      expect(cycle.months).toBe(12)
      expect(cycle.discountPercent).toBe(20)
    })
  })

  describe('calculatePrice', () => {
    it('should calculate price without discount for monthly', () => {
      const cycle = BillingCycle.monthly()
      const price = cycle.calculatePrice(100000) // 1000 NGN per month

      expect(price).toBe(100000) // No discount
    })

    it('should calculate price with discount for quarterly', () => {
      const cycle = BillingCycle.quarterly()
      const price = cycle.calculatePrice(100000) // 1000 NGN per month

      // 3 months * 100000 = 300000, 10% discount = 270000
      expect(price).toBe(270000)
    })

    it('should calculate price with discount for yearly', () => {
      const cycle = BillingCycle.yearly()
      const price = cycle.calculatePrice(100000) // 1000 NGN per month

      // 12 months * 100000 = 1200000, 20% discount = 960000
      expect(price).toBe(960000)
    })
  })

  describe('calculateEndDate', () => {
    it('should calculate end date correctly for monthly', () => {
      const cycle = BillingCycle.monthly()
      const startDate = new Date('2024-01-01')
      const endDate = cycle.calculateEndDate(startDate)

      expect(endDate.getMonth()).toBe(1) // February (0-indexed)
    })

    it('should calculate end date correctly for quarterly', () => {
      const cycle = BillingCycle.quarterly()
      const startDate = new Date('2024-01-01')
      const endDate = cycle.calculateEndDate(startDate)

      expect(endDate.getMonth()).toBe(3) // April (0-indexed)
    })

    it('should calculate end date correctly for yearly', () => {
      const cycle = BillingCycle.yearly()
      const startDate = new Date('2024-01-01')
      const endDate = cycle.calculateEndDate(startDate)

      expect(endDate.getFullYear()).toBe(2025)
    })
  })

  describe('equality', () => {
    it('should be equal to another cycle with same value', () => {
      const cycle1 = BillingCycle.monthly()
      const cycle2 = BillingCycle.monthly()

      expect(cycle1.equals(cycle2)).toBe(true)
    })

    it('should not be equal to different cycle', () => {
      const cycle1 = BillingCycle.monthly()
      const cycle2 = BillingCycle.quarterly()

      expect(cycle1.equals(cycle2)).toBe(false)
    })
  })
})

