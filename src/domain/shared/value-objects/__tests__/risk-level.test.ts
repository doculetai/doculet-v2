/**
 * RiskLevel Value Object Tests
 *
 * Comprehensive tests for the RiskLevel value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid risk levels
 * - Risk level calculations work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { RiskLevel } from '../risk-level'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('RiskLevel', () => {
  describe('create factory method', () => {
    it('should create valid risk level for all types', () => {
      const levels = ['low', 'medium', 'high', 'critical']

      for (const level of levels) {
        const result = RiskLevel.create(level)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(level)
        }
      }
    })

    it('should normalize risk level to lowercase', () => {
      const result = RiskLevel.create('LOW')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('low')
      }
    })

    it('should reject invalid risk level', () => {
      const result = RiskLevel.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('riskLevel')
      }
    })

    it('should reject empty string', () => {
      const result = RiskLevel.create('')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('static instances', () => {
    it('should have LOW instance', () => {
      expect(RiskLevel.LOW.value).toBe('low')
    })

    it('should have MEDIUM instance', () => {
      expect(RiskLevel.MEDIUM.value).toBe('medium')
    })

    it('should have HIGH instance', () => {
      expect(RiskLevel.HIGH.value).toBe('high')
    })

    it('should have CRITICAL instance', () => {
      expect(RiskLevel.CRITICAL.value).toBe('critical')
    })
  })

  describe('fromTrustScore', () => {
    it('should return LOW for high trust score', () => {
      const level = RiskLevel.fromTrustScore(90)
      expect(level.value).toBe('low')
    })

    it('should return MEDIUM for medium trust score', () => {
      const level = RiskLevel.fromTrustScore(75)
      expect(level.value).toBe('medium')
    })

    it('should return HIGH for low trust score', () => {
      const level = RiskLevel.fromTrustScore(60)
      expect(level.value).toBe('high')
    })

    it('should return CRITICAL for very low trust score', () => {
      const level = RiskLevel.fromTrustScore(30)
      expect(level.value).toBe('critical')
    })
  })

  describe('severity and metadata', () => {
    it('should return correct severity for all levels', () => {
      expect(RiskLevel.LOW.severity).toBe(1)
      expect(RiskLevel.MEDIUM.severity).toBe(2)
      expect(RiskLevel.HIGH.severity).toBe(3)
      expect(RiskLevel.CRITICAL.severity).toBe(4)
    })

    it('should return correct name for all levels', () => {
      expect(RiskLevel.LOW.name).toBe('Low Risk')
      expect(RiskLevel.MEDIUM.name).toBe('Medium Risk')
      expect(RiskLevel.HIGH.name).toBe('High Risk')
      expect(RiskLevel.CRITICAL.name).toBe('Critical Risk')
    })

    it('should return correct color for all levels', () => {
      expect(RiskLevel.LOW.color).toBe('green')
      expect(RiskLevel.MEDIUM.color).toBe('yellow')
      expect(RiskLevel.HIGH.color).toBe('orange')
      expect(RiskLevel.CRITICAL.color).toBe('red')
    })
  })

  describe('requiresManualReview', () => {
    it('should return false for low and medium risk', () => {
      expect(RiskLevel.LOW.requiresManualReview()).toBe(false)
      expect(RiskLevel.MEDIUM.requiresManualReview()).toBe(false)
    })

    it('should return true for high and critical risk', () => {
      expect(RiskLevel.HIGH.requiresManualReview()).toBe(true)
      expect(RiskLevel.CRITICAL.requiresManualReview()).toBe(true)
    })
  })

  describe('isSafe and isDangerous', () => {
    it('should identify safe risk levels', () => {
      expect(RiskLevel.LOW.isSafe()).toBe(true)
      expect(RiskLevel.MEDIUM.isSafe()).toBe(true)
      expect(RiskLevel.HIGH.isSafe()).toBe(false)
      expect(RiskLevel.CRITICAL.isSafe()).toBe(false)
    })

    it('should identify dangerous risk levels', () => {
      expect(RiskLevel.LOW.isDangerous()).toBe(false)
      expect(RiskLevel.MEDIUM.isDangerous()).toBe(false)
      expect(RiskLevel.HIGH.isDangerous()).toBe(true)
      expect(RiskLevel.CRITICAL.isDangerous()).toBe(true)
    })
  })

  describe('comparison methods', () => {
    it('should compare severity correctly', () => {
      expect(RiskLevel.HIGH.isAtLeast(RiskLevel.MEDIUM)).toBe(true)
      expect(RiskLevel.MEDIUM.isAtLeast(RiskLevel.HIGH)).toBe(false)
      expect(RiskLevel.LOW.isAtLeast(RiskLevel.LOW)).toBe(true)
    })

    it('should identify higher severity correctly', () => {
      expect(RiskLevel.HIGH.isHigherThan(RiskLevel.MEDIUM)).toBe(true)
      expect(RiskLevel.MEDIUM.isHigherThan(RiskLevel.HIGH)).toBe(false)
      expect(RiskLevel.LOW.isHigherThan(RiskLevel.LOW)).toBe(false)
    })
  })

  describe('all', () => {
    it('should return all risk levels', () => {
      const all = RiskLevel.all()

      expect(all).toHaveLength(4)
      expect(all.map((l) => l.value)).toEqual(['low', 'medium', 'high', 'critical'])
    })
  })

  describe('equality', () => {
    it('should be equal to another level with same value', () => {
      const level1 = RiskLevel.LOW
      const level2 = RiskLevel.create('low').value

      expect(level1.equals(level2)).toBe(true)
    })

    it('should not be equal to level with different value', () => {
      expect(RiskLevel.LOW.equals(RiskLevel.HIGH)).toBe(false)
    })
  })
})

