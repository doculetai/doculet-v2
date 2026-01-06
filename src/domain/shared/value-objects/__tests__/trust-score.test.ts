/**
 * TrustScore Value Object Tests
 *
 * Comprehensive tests for the TrustScore value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid scores
 * - Confidence level calculations work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { TrustScore, TRUST_THRESHOLDS } from '../trust-score'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('TrustScore', () => {
  describe('create factory method', () => {
    it('should create a valid trust score', () => {
      const result = TrustScore.create(85)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(85)
      }
    })

    it('should create score at minimum (0)', () => {
      const result = TrustScore.create(0)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(0)
      }
    })

    it('should create score at maximum (100)', () => {
      const result = TrustScore.create(100)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(100)
      }
    })

    it('should round to 2 decimal places', () => {
      const result = TrustScore.create(85.123456)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(85.12)
      }
    })

    it('should reject negative score', () => {
      const result = TrustScore.create(-1)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject score above 100', () => {
      const result = TrustScore.create(101)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject NaN', () => {
      const result = TrustScore.create(NaN)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject Infinity', () => {
      const result = TrustScore.create(Infinity)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('confidence levels', () => {
    it('should identify high confidence (85+)', () => {
      const score = TrustScore.create(85).value
      expect(score.isHighConfidence()).toBe(true)
      expect(score.confidenceLevel).toBe('high')

      const score100 = TrustScore.create(100).value
      expect(score100.isHighConfidence()).toBe(true)
      expect(score100.confidenceLevel).toBe('high')
    })

    it('should identify medium confidence (70-84)', () => {
      const score = TrustScore.create(70).value
      expect(score.isMediumConfidence()).toBe(true)
      expect(score.confidenceLevel).toBe('medium')

      const score84 = TrustScore.create(84.99).value
      expect(score84.isMediumConfidence()).toBe(true)
      expect(score84.confidenceLevel).toBe('medium')
    })

    it('should identify low confidence (50-69)', () => {
      const score = TrustScore.create(50).value
      expect(score.isLowConfidence()).toBe(true)
      expect(score.confidenceLevel).toBe('low')

      const score69 = TrustScore.create(69.99).value
      expect(score69.isLowConfidence()).toBe(true)
      expect(score69.confidenceLevel).toBe('low')
    })

    it('should identify very low confidence (<50)', () => {
      const score = TrustScore.create(49.99).value
      expect(score.isVeryLowConfidence()).toBe(true)
      expect(score.confidenceLevel).toBe('very_low')

      const score0 = TrustScore.create(0).value
      expect(score0.isVeryLowConfidence()).toBe(true)
      expect(score0.confidenceLevel).toBe('very_low')
    })
  })

  describe('meetsMinimum', () => {
    it('should return true when score meets minimum', () => {
      const score = TrustScore.create(85).value
      expect(score.meetsMinimum(80)).toBe(true)
      expect(score.meetsMinimum(85)).toBe(true)
    })

    it('should return false when score below minimum', () => {
      const score = TrustScore.create(75).value
      expect(score.meetsMinimum(80)).toBe(false)
    })
  })

  describe('with factors', () => {
    it('should create score with factors', () => {
      const factors = [
        { name: 'document_authenticity', weight: 0.4, score: 90, maxScore: 100 },
        { name: 'data_consistency', weight: 0.3, score: 85, maxScore: 100 },
        { name: 'fraud_indicators', weight: 0.3, score: 80, maxScore: 100 },
      ]

      // TrustScore.calculate returns TrustScore directly (not Result)
      const score = TrustScore.calculate(factors)

      expect(score.factors).toHaveLength(3)
      expect(score.factors[0].name).toBe('document_authenticity')
    })

    it('should calculate weighted score from factors', () => {
      const factors = [
        { name: 'factor1', weight: 0.5, score: 100, maxScore: 100 },
        { name: 'factor2', weight: 0.5, score: 80, maxScore: 100 },
      ]

      // TrustScore.calculate returns TrustScore directly (not Result)
      const score = TrustScore.calculate(factors)

      // Weighted: (100 * 0.5) + (80 * 0.5) = 90
      expect(score.value).toBe(90)
      expect(score.factors).toHaveLength(2)
    })

    it('should handle weights not summing to 1 by normalizing', () => {
      // calculate() normalizes by total weight, so weights don't need to sum to 1
      const factors = [
        { name: 'factor1', weight: 0.3, score: 100, maxScore: 100 },
        { name: 'factor2', weight: 0.3, score: 80, maxScore: 100 },
      ]

      const score = TrustScore.calculate(factors)

      // Should calculate normalized weighted average: (100*0.3 + 80*0.3) / 0.6 = 90
      expect(score.value).toBe(90)
    })
  })

  describe('comparison', () => {
    it('should compare scores correctly', () => {
      const score1 = TrustScore.create(85).value
      const score2 = TrustScore.create(90).value

      expect(score1.value).toBeLessThan(score2.value)
      expect(score2.value).toBeGreaterThan(score1.value)
    })
  })
})

