/**
 * Payment Aggregate Root Tests
 *
 * Comprehensive tests for the Payment aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - State transitions are enforced
 * - Invariants are enforced
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Payment } from '../payment'
import { PaymentReference } from '../../value-objects/payment-reference'
import { CreditAmount } from '../../value-objects/credit-amount'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import {
  PaymentInitiatedEvent,
  PaymentCompletedEvent,
  PaymentFailedEvent,
  PaymentRefundedEvent,
} from '../../events/payment-events'

describe('Payment', () => {
  let validUserId: UserId
  let validAmount: CreditAmount

  beforeEach(() => {
    validUserId = UserId.generate()
    validAmount = CreditAmount.fromCredits(100).value
  })

  describe('create factory method', () => {
    it('should create pending payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value

      expect(payment.isPending).toBe(true)
      expect(payment.userId.equals(validUserId)).toBe(true)
      expect(payment.amount.equals(validAmount)).toBe(true)
      expect(payment.email).toBe('test@example.com')
    })

    it('should raise PaymentInitiatedEvent on creation', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value

      const events = payment.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(PaymentInitiatedEvent)
    })

    it('should set expiry time', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value

      expect(payment.expiresAt).toBeDefined()
      if (payment.expiresAt) {
        const now = new Date()
        const expectedExpiry = new Date(now.getTime() + 24 * 60 * 60 * 1000)
        expect(payment.expiresAt.getTime()).toBeGreaterThan(now.getTime())
      }
    })

    it('should generate reference if not provided', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value

      expect(payment.id).toBeInstanceOf(PaymentReference)
      expect(payment.id.value).toBeTruthy()
    })
  })

  describe('complete', () => {
    it('should complete pending payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value
      payment.clearDomainEvents()

      const result = payment.complete('provider_ref_123', 'auth_code_456')

      expect(Result.isOk(result)).toBe(true)
      expect(payment.isSuccess).toBe(true)
      expect(payment.providerReference).toBe('provider_ref_123')
      expect(payment.authorizationCode).toBe('auth_code_456')
      expect(payment.completedAt).toBeDefined()

      const events = payment.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const completedEvent = events.find((e) => e instanceof PaymentCompletedEvent)
      expect(completedEvent).toBeDefined()
    })

    it('should reject completing non-pending payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value
      payment.complete('ref_123')
      payment.clearDomainEvents()

      const result = payment.complete('ref_456')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject completing expired payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value

      // Manually set expired time
      const expiredDate = new Date(Date.now() - 1000)
      ;(payment as any)._expiresAt = expiredDate

      const result = payment.complete('ref_123')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fail', () => {
    it('should fail pending payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value
      payment.clearDomainEvents()

      const result = payment.fail('Insufficient funds', 'INSUFFICIENT_FUNDS')

      expect(Result.isOk(result)).toBe(true)
      expect(payment.isFailed).toBe(true)
      expect(payment.failureReason).toBe('Insufficient funds')
      expect(payment.failureCode).toBe('INSUFFICIENT_FUNDS')
      expect(payment.failedAt).toBeDefined()

      const events = payment.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const failedEvent = events.find((e) => e instanceof PaymentFailedEvent)
      expect(failedEvent).toBeDefined()
    })

    it('should reject failing non-pending payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value
      payment.complete('ref_123')
      payment.clearDomainEvents()

      const result = payment.fail('Error')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('refund', () => {
    it('should refund successful payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value
      payment.complete('ref_123')
      payment.clearDomainEvents()

      const result = payment.refund('refund_ref_456', 'Customer request', 'admin_123')

      expect(Result.isOk(result)).toBe(true)
      expect(payment.isRefunded).toBe(true)
      expect(payment.refundReference).toBe('refund_ref_456')
      expect(payment.refundReason).toBe('Customer request')
      expect(payment.refundedBy).toBe('admin_123')
      expect(payment.refundedAt).toBeDefined()

      const events = payment.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const refundedEvent = events.find((e) => e instanceof PaymentRefundedEvent)
      expect(refundedEvent).toBeDefined()
    })

    it('should reject refunding non-successful payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value
      payment.fail('Error')
      payment.clearDomainEvents()

      const result = payment.refund('refund_ref', 'Reason', 'admin')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('hasExpired', () => {
    it('should detect expired payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value

      // Manually set expired time
      const expiredDate = new Date(Date.now() - 1000)
      ;(payment as any)._expiresAt = expiredDate

      expect(payment.hasExpired).toBe(true)
    })

    it('should detect non-expired payment', () => {
      const payment = Payment.create({
        userId: validUserId,
        amount: validAmount,
        email: 'test@example.com',
        description: 'Test payment',
      }).value

      expect(payment.hasExpired).toBe(false)
    })
  })
})

