/**
 * AccountBalance Value Object Tests
 *
 * Comprehensive tests for the AccountBalance value object ensuring:
 * - Factory methods work correctly
 * - Balance operations work correctly
 * - Formatting works correctly
 * - Value object comparisons work correctly
 */

import { describe, it, expect } from 'vitest'
import { AccountBalance } from '../account-balance'
import { Result } from '@/domain/shared/types'

describe('AccountBalance', () => {
  describe('create factory method', () => {
    it('should create valid AccountBalance', () => {
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amount).toBe(1000)
        expect(result.value.currency).toBe('NGN')
      }
    })

    it('should create AccountBalance with available and ledger balances', () => {
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
        availableBalance: 800,
        ledgerBalance: 1200,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amount).toBe(1000)
        expect(result.value.availableBalance?.amount).toBe(800)
        expect(result.value.ledgerBalance?.amount).toBe(1200)
      }
    })

    it('should create AccountBalance with custom asOf date', () => {
      const asOf = new Date('2024-01-01')
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
        asOf,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.asOf).toEqual(asOf)
      }
    })

    it('should default asOf to current date', () => {
      const before = new Date()
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })
      const after = new Date()

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.asOf.getTime()).toBeGreaterThanOrEqual(before.getTime())
        expect(result.value.asOf.getTime()).toBeLessThanOrEqual(after.getTime())
      }
    })
  })

  describe('zero factory method', () => {
    it('should create zero balance with default currency', () => {
      const balance = AccountBalance.zero()

      expect(balance.amount).toBe(0)
      expect(balance.currency).toBe('NGN')
      expect(balance.isZero()).toBe(true)
    })

    it('should create zero balance with specified currency', () => {
      const balance = AccountBalance.zero('USD')

      expect(balance.amount).toBe(0)
      expect(balance.currency).toBe('USD')
    })
  })

  describe('amount properties', () => {
    it('should return correct amount in smallest unit', () => {
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amountInSmallestUnit).toBe(100000) // 1000 * 100 kobo
      }
    })
  })

  describe('predicates', () => {
    it('isPositive should return true for positive balance', () => {
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isPositive()).toBe(true)
      }
    })

    it('isPositive should return false for zero balance', () => {
      const balance = AccountBalance.zero()

      expect(balance.isPositive()).toBe(false)
    })

    it('isZero should return true for zero balance', () => {
      const balance = AccountBalance.zero()

      expect(balance.isZero()).toBe(true)
    })

    it('isZero should return false for positive balance', () => {
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isZero()).toBe(false)
      }
    })
  })

  describe('meetsRequirement', () => {
    it('should return true when balance meets requirement', () => {
      const balanceResult = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })
      const requiredResult = AccountBalance.create({
        amount: 500,
        currency: 'NGN',
      })

      expect(Result.isOk(balanceResult)).toBe(true)
      expect(Result.isOk(requiredResult)).toBe(true)

      if (Result.isOk(balanceResult) && Result.isOk(requiredResult)) {
        expect(balanceResult.value.meetsRequirement(requiredResult.value)).toBe(true)
      }
    })

    it('should return true when balance equals requirement', () => {
      const balanceResult = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })
      const requiredResult = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })

      expect(Result.isOk(balanceResult)).toBe(true)
      expect(Result.isOk(requiredResult)).toBe(true)

      if (Result.isOk(balanceResult) && Result.isOk(requiredResult)) {
        expect(balanceResult.value.meetsRequirement(requiredResult.value)).toBe(true)
      }
    })

    it('should return false when balance does not meet requirement', () => {
      const balanceResult = AccountBalance.create({
        amount: 500,
        currency: 'NGN',
      })
      const requiredResult = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })

      expect(Result.isOk(balanceResult)).toBe(true)
      expect(Result.isOk(requiredResult)).toBe(true)

      if (Result.isOk(balanceResult) && Result.isOk(requiredResult)) {
        expect(balanceResult.value.meetsRequirement(requiredResult.value)).toBe(false)
      }
    })

    it('should return false for different currencies', () => {
      const balanceResult = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })
      const requiredResult = AccountBalance.create({
        amount: 500,
        currency: 'USD',
      })

      expect(Result.isOk(balanceResult)).toBe(true)
      expect(Result.isOk(requiredResult)).toBe(true)

      if (Result.isOk(balanceResult) && Result.isOk(requiredResult)) {
        expect(balanceResult.value.meetsRequirement(requiredResult.value)).toBe(false)
      }
    })
  })

  describe('formatting', () => {
    it('should format correctly', () => {
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const formatted = result.value.format()
        expect(formatted).toContain('1,000')
      }
    })
  })

  describe('toJSON', () => {
    it('should serialize to JSON', () => {
      const asOf = new Date('2024-01-01T12:00:00.000Z')
      const result = AccountBalance.create({
        amount: 1000,
        currency: 'NGN',
        asOf,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const json = result.value.toJSON()

        expect(json.amount).toBe(1000)
        expect(json.currency).toBe('NGN')
        expect(json.asOf).toBe(asOf.toISOString())
        expect(json.formatted).toBeDefined()
      }
    })
  })
})
