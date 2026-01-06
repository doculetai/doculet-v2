/**
 * Credit Aggregate Root Tests
 *
 * Comprehensive tests for the Credit aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - State transitions are enforced
 * - Expiration logic works correctly
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { Credit } from '../credit'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditAmount } from '../../value-objects/credit-amount'
import { CreditSourceVO } from '../../value-objects/credit-source'
import { CreditStatusVO } from '../../value-objects/credit-status'
import {
  CreditPurchasedEvent,
  CreditActivatedEvent,
  CreditConsumedEvent,
  CreditExpiredEvent,
} from '../../events/credit-events'
import { Result } from '@/domain/shared/types'

describe('Credit', () => {
  let validUserId: UserId
  let validAmount: CreditAmount

  beforeEach(() => {
    validUserId = UserId.generate()
    validAmount = CreditAmount.fromCredits(100).value
  })

  describe('create factory method', () => {
    it('should create pending credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value

      expect(credit.status.value).toBe('pending')
      expect(credit.amount.equals(validAmount)).toBe(true)
      expect(credit.userId.equals(validUserId)).toBe(true)
    })

    it('should raise CreditPurchasedEvent on creation', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value

      const events = credit.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(CreditPurchasedEvent)
    })

    it('should set expiration date if provided', () => {
      const expiresAt = new Date('2025-12-31')
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
        expiresAt,
      }).value

      expect(credit.expiresAt).toEqual(expiresAt)
    })
  })

  describe('activate', () => {
    it('should activate pending credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.clearDomainEvents()

      const result = credit.activate()

      expect(Result.isOk(result)).toBe(true)
      expect(credit.status.value).toBe('active')
      expect(credit.activatedAt).toBeDefined()

      const events = credit.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const activatedEvent = events.find((e) => e instanceof CreditActivatedEvent)
      expect(activatedEvent).toBeDefined()
    })

    it('should reject activating non-pending credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.activate()
      credit.clearDomainEvents()

      const result = credit.activate()

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('consume', () => {
    it('should consume active credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.activate()
      credit.clearDomainEvents()

      const consumeAmount = CreditAmount.fromCredits(50).value
      const result = credit.consume(consumeAmount, 'Verification')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.kobo).toBe(5000) // 50 credits remaining
      }
      expect(credit.amount.kobo).toBe(5000)

      const events = credit.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const consumedEvent = events.find((e) => e instanceof CreditConsumedEvent)
      expect(consumedEvent).toBeDefined()
    })

    it('should mark credit as used when fully consumed', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.activate()
      credit.clearDomainEvents()

      const result = credit.consume(validAmount, 'Verification')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isZero()).toBe(true)
      }
      expect(credit.status.value).toBe('used')
      expect(credit.consumedAt).toBeDefined()
    })

    it('should reject consuming more than available', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.activate()

      const consumeAmount = CreditAmount.fromCredits(150).value
      const result = credit.consume(consumeAmount, 'Verification')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject consuming expired credit', () => {
      const expiresAt = new Date(Date.now() - 1000) // Expired
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
        expiresAt,
      }).value
      credit.activate()

      const consumeAmount = CreditAmount.fromCredits(50).value
      const result = credit.consume(consumeAmount, 'Verification')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('expire', () => {
    it('should expire active credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.activate()
      credit.clearDomainEvents()

      const result = credit.expire()

      expect(Result.isOk(result)).toBe(true)
      expect(credit.status.value).toBe('expired')
      expect(credit.expiredAt).toBeDefined()

      const events = credit.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const expiredEvent = events.find((e) => e instanceof CreditExpiredEvent)
      expect(expiredEvent).toBeDefined()
    })

    it('should reject expiring already used credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.activate()
      credit.consume(validAmount, 'Verification')
      credit.clearDomainEvents()

      const result = credit.expire()

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('isExpired', () => {
    it('should detect expired credit', () => {
      const expiresAt = new Date(Date.now() - 1000) // Expired
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
        expiresAt,
      }).value

      expect(credit.isExpired()).toBe(true)
    })

    it('should detect non-expired credit', () => {
      const expiresAt = new Date(Date.now() + 86400000) // Tomorrow
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
        expiresAt,
      }).value

      expect(credit.isExpired()).toBe(false)
    })

    it('should return false for credit without expiration', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value

      expect(credit.isExpired()).toBe(false)
    })
  })

  describe('canConsume', () => {
    it('should return true for active non-expired credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value
      credit.activate()

      expect(credit.canConsume()).toBe(true)
    })

    it('should return false for expired credit', () => {
      const expiresAt = new Date(Date.now() - 1000)
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
        expiresAt,
      }).value
      credit.activate()

      expect(credit.canConsume()).toBe(false)
    })

    it('should return false for pending credit', () => {
      const credit = Credit.create({
        userId: validUserId,
        amount: validAmount,
        source: CreditSourceVO.purchase(),
      }).value

      expect(credit.canConsume()).toBe(false)
    })
  })
})

