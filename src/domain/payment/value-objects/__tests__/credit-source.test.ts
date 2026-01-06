/**
 * CreditSource Value Object Tests
 *
 * Comprehensive tests for the CreditSourceVO value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid values
 * - Predicate methods work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { CreditSourceVO, type CreditSource } from '../credit-source'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('CreditSourceVO', () => {
  const validSources: CreditSource[] = ['purchase', 'bonus', 'referral', 'promotion', 'refund']

  describe('create factory method', () => {
    it.each(validSources)('should create valid CreditSourceVO for "%s"', (source) => {
      const result = CreditSourceVO.create(source)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(source)
      }
    })

    it('should reject invalid source', () => {
      const result = CreditSourceVO.create('invalid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = CreditSourceVO.create('')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create CreditSourceVO from trusted source', () => {
      const source = CreditSourceVO.fromTrusted('purchase')

      expect(source.value).toBe('purchase')
    })
  })

  describe('static factory methods', () => {
    it('should create purchase source', () => {
      const source = CreditSourceVO.purchase()

      expect(source.value).toBe('purchase')
      expect(source.isPurchase()).toBe(true)
    })

    it('should create bonus source', () => {
      const source = CreditSourceVO.bonus()

      expect(source.value).toBe('bonus')
      expect(source.isBonus()).toBe(true)
    })

    it('should create referral source', () => {
      const source = CreditSourceVO.referral()

      expect(source.value).toBe('referral')
      expect(source.isReferral()).toBe(true)
    })

    it('should create promotion source', () => {
      const source = CreditSourceVO.promotion()

      expect(source.value).toBe('promotion')
      expect(source.isPromotion()).toBe(true)
    })

    it('should create refund source', () => {
      const source = CreditSourceVO.refund()

      expect(source.value).toBe('refund')
      expect(source.isRefund()).toBe(true)
    })
  })

  describe('predicate methods', () => {
    it('isPurchase should return true only for purchase', () => {
      expect(CreditSourceVO.purchase().isPurchase()).toBe(true)
      expect(CreditSourceVO.bonus().isPurchase()).toBe(false)
    })

    it('isBonus should return true only for bonus', () => {
      expect(CreditSourceVO.bonus().isBonus()).toBe(true)
      expect(CreditSourceVO.purchase().isBonus()).toBe(false)
    })

    it('isReferral should return true only for referral', () => {
      expect(CreditSourceVO.referral().isReferral()).toBe(true)
      expect(CreditSourceVO.purchase().isReferral()).toBe(false)
    })

    it('isPromotion should return true only for promotion', () => {
      expect(CreditSourceVO.promotion().isPromotion()).toBe(true)
      expect(CreditSourceVO.purchase().isPromotion()).toBe(false)
    })

    it('isRefund should return true only for refund', () => {
      expect(CreditSourceVO.refund().isRefund()).toBe(true)
      expect(CreditSourceVO.purchase().isRefund()).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another CreditSourceVO with same value', () => {
      const source1 = CreditSourceVO.purchase()
      const source2 = CreditSourceVO.purchase()

      expect(source1.equals(source2)).toBe(true)
    })

    it('should not be equal to different CreditSourceVO', () => {
      const source1 = CreditSourceVO.purchase()
      const source2 = CreditSourceVO.bonus()

      expect(source1.equals(source2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return source string', () => {
      const source = CreditSourceVO.purchase()

      expect(source.toString()).toBe('purchase')
      expect(source.toJSON()).toBe('purchase')
    })
  })
})
