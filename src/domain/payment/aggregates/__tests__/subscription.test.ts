/**
 * Subscription Aggregate Root Tests
 *
 * Comprehensive tests for the Subscription aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - State transitions are enforced
 * - Invariants are enforced
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Subscription } from '../subscription'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { SubscriptionCreatedEvent, SubscriptionActivatedEvent } from '../../events/subscription-events'
import { Result } from '@/domain/shared/types'

describe('Subscription', () => {
  let validUserId: UserId

  beforeEach(() => {
    validUserId = UserId.generate()
  })

  describe('create factory method', () => {
    it('should create pending subscription', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value

      expect(subscription.isPending).toBe(true)
      expect(subscription.userId.equals(validUserId)).toBe(true)
      expect(subscription.planType).toBe('basic')
      expect(subscription.billingCycle).toBe('monthly')
    })

    it('should raise SubscriptionCreatedEvent on creation', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'pro',
        billingCycle: 'monthly',
      }).value

      const events = subscription.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(SubscriptionCreatedEvent)
    })

    it('should set correct period end for monthly cycle', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value

      const periodEnd = subscription.currentPeriodEnd
      const periodStart = subscription.currentPeriodStart
      const diff = periodEnd.getTime() - periodStart.getTime()
      const days = diff / (1000 * 60 * 60 * 24)

      expect(days).toBeGreaterThanOrEqual(28) // At least 28 days
      expect(days).toBeLessThanOrEqual(31) // At most 31 days
    })

    it('should set autoRenew to true by default', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value

      expect(subscription.autoRenew).toBe(true)
    })
  })

  describe('activate', () => {
    it('should activate pending subscription', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value
      subscription.clearDomainEvents()

      const result = subscription.activate()

      expect(Result.isOk(result)).toBe(true)
      expect(subscription.isActive).toBe(true)

      const events = subscription.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const activatedEvent = events.find((e) => e instanceof SubscriptionActivatedEvent)
      expect(activatedEvent).toBeDefined()
    })

    it('should reject activating non-pending subscription', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value
      subscription.activate()
      subscription.clearDomainEvents()

      const result = subscription.activate()

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('plan details', () => {
    it('should return correct price for basic plan', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value

      expect(subscription.priceKobo).toBe(200000) // ₦2,000
    })

    it('should return correct price for pro plan', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'pro',
        billingCycle: 'monthly',
      }).value

      expect(subscription.priceKobo).toBe(500000) // ₦5,000
    })

    it('should return correct free verifications', () => {
      const basic = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value

      expect(basic.freeVerificationsPerMonth).toBe(5)

      const enterprise = Subscription.create({
        userId: validUserId,
        planType: 'enterprise',
        billingCycle: 'monthly',
      }).value

      expect(enterprise.hasUnlimitedVerifications).toBe(true)
    })

    it('should identify priority support', () => {
      const basic = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value

      expect(basic.hasPrioritySupport).toBe(false)

      const pro = Subscription.create({
        userId: validUserId,
        planType: 'pro',
        billingCycle: 'monthly',
      }).value

      expect(pro.hasPrioritySupport).toBe(true)
    })
  })

  describe('daysRemaining', () => {
    it('should calculate days remaining correctly', () => {
      const subscription = Subscription.create({
        userId: validUserId,
        planType: 'basic',
        billingCycle: 'monthly',
      }).value

      const days = subscription.daysRemaining
      expect(days).toBeGreaterThan(0)
      expect(days).toBeLessThanOrEqual(31)
    })
  })
})

