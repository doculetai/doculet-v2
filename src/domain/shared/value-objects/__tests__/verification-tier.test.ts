/**
 * VerificationTier Value Object Tests
 *
 * Comprehensive tests for the VerificationTier value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid tiers
 * - Tier metadata is correct
 * - Comparison methods work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { VerificationTier } from '../verification-tier'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('VerificationTier', () => {
  describe('create factory method', () => {
    it('should create valid tier for all types', () => {
      const tiers = ['ai_only', 'bank_confirmed', 'full']

      for (const tier of tiers) {
        const result = VerificationTier.create(tier)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(tier)
        }
      }
    })

    it('should normalize tier to lowercase', () => {
      const result = VerificationTier.create('AI_ONLY')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('ai_only')
      }
    })

    it('should reject invalid tier', () => {
      const result = VerificationTier.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('tier')
      }
    })

    it('should reject empty string', () => {
      const result = VerificationTier.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = VerificationTier.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('static instances', () => {
    it('should have AI_ONLY instance', () => {
      expect(VerificationTier.AI_ONLY.value).toBe('ai_only')
      expect(VerificationTier.AI_ONLY.level).toBe(1)
    })

    it('should have BANK_CONFIRMED instance', () => {
      expect(VerificationTier.BANK_CONFIRMED.value).toBe('bank_confirmed')
      expect(VerificationTier.BANK_CONFIRMED.level).toBe(2)
    })

    it('should have FULL instance', () => {
      expect(VerificationTier.FULL.value).toBe('full')
      expect(VerificationTier.FULL.level).toBe(3)
    })
  })

  describe('tier metadata', () => {
    it('should return correct level for all tiers', () => {
      expect(VerificationTier.AI_ONLY.level).toBe(1)
      expect(VerificationTier.BANK_CONFIRMED.level).toBe(2)
      expect(VerificationTier.FULL.level).toBe(3)
    })

    it('should return correct name for all tiers', () => {
      expect(VerificationTier.AI_ONLY.name).toBe('AI Analysis')
      expect(VerificationTier.BANK_CONFIRMED.name).toBe('Bank Confirmed')
      expect(VerificationTier.FULL.name).toBe('Full Verification')
    })

    it('should return correct credits cost', () => {
      expect(VerificationTier.AI_ONLY.creditsCost).toBe(1)
      expect(VerificationTier.BANK_CONFIRMED.creditsCost).toBe(3)
      expect(VerificationTier.FULL.creditsCost).toBe(5)
    })
  })

  describe('verification requirements', () => {
    it('should correctly identify bank verification requirement', () => {
      expect(VerificationTier.AI_ONLY.requiresBankVerification()).toBe(false)
      expect(VerificationTier.BANK_CONFIRMED.requiresBankVerification()).toBe(true)
      expect(VerificationTier.FULL.requiresBankVerification()).toBe(true)
    })

    it('should correctly identify identity verification requirement', () => {
      expect(VerificationTier.AI_ONLY.requiresIdentityVerification()).toBe(false)
      expect(VerificationTier.BANK_CONFIRMED.requiresIdentityVerification()).toBe(false)
      expect(VerificationTier.FULL.requiresIdentityVerification()).toBe(true)
    })
  })

  describe('comparison methods', () => {
    it('should compare tiers correctly', () => {
      expect(VerificationTier.FULL.isAtLeast(VerificationTier.BANK_CONFIRMED)).toBe(true)
      expect(VerificationTier.BANK_CONFIRMED.isAtLeast(VerificationTier.AI_ONLY)).toBe(true)
      expect(VerificationTier.AI_ONLY.isAtLeast(VerificationTier.AI_ONLY)).toBe(true)
      expect(VerificationTier.AI_ONLY.isAtLeast(VerificationTier.FULL)).toBe(false)
    })

    it('should identify higher tiers correctly', () => {
      expect(VerificationTier.FULL.isHigherThan(VerificationTier.BANK_CONFIRMED)).toBe(true)
      expect(VerificationTier.BANK_CONFIRMED.isHigherThan(VerificationTier.AI_ONLY)).toBe(true)
      expect(VerificationTier.AI_ONLY.isHigherThan(VerificationTier.AI_ONLY)).toBe(false)
    })
  })

  describe('all', () => {
    it('should return all tiers', () => {
      const all = VerificationTier.all()

      expect(all).toHaveLength(3)
      expect(all.map((t) => t.value)).toEqual(['ai_only', 'bank_confirmed', 'full'])
    })
  })

  describe('fromString', () => {
    it('should create tier from string', () => {
      expect(VerificationTier.fromString('ai_only')).toBe(VerificationTier.AI_ONLY)
      expect(VerificationTier.fromString('bank_confirmed')).toBe(VerificationTier.BANK_CONFIRMED)
      expect(VerificationTier.fromString('full')).toBe(VerificationTier.FULL)
    })

    it('should throw error for invalid string', () => {
      expect(() => VerificationTier.fromString('invalid')).toThrow()
    })
  })

  describe('equality', () => {
    it('should be equal to another tier with same value', () => {
      const tier1 = VerificationTier.AI_ONLY
      const tier2 = VerificationTier.create('ai_only').value

      expect(tier1.equals(tier2)).toBe(true)
    })

    it('should not be equal to tier with different value', () => {
      expect(VerificationTier.AI_ONLY.equals(VerificationTier.FULL)).toBe(false)
    })
  })
})

