/**
 * AcademicLevel Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { AcademicLevel, ACADEMIC_LEVELS } from '../academic-level'
import { Result } from '@/domain/shared/types'

describe('AcademicLevel', () => {
  describe('create', () => {
    it('should create AcademicLevel from valid string', () => {
      const result = AcademicLevel.create('undergraduate')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('undergraduate')
      }
    })

    it('should normalize input to lowercase', () => {
      const result = AcademicLevel.create('UNDERGRADUATE')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('undergraduate')
      }
    })

    it('should trim whitespace', () => {
      const result = AcademicLevel.create('  postgraduate  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('postgraduate')
      }
    })

    it('should fail for invalid level', () => {
      const result = AcademicLevel.create('invalid_level')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid academic level')
      }
    })

    it('should fail for empty string', () => {
      const result = AcademicLevel.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for null value', () => {
      const result = AcademicLevel.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(ACADEMIC_LEVELS)('should accept valid level: %s', (level) => {
      const result = AcademicLevel.create(level)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(level)
      }
    })
  })

  describe('fromTrusted', () => {
    it('should create AcademicLevel without validation', () => {
      const level = AcademicLevel.fromTrusted('undergraduate')

      expect(level.value).toBe('undergraduate')
    })
  })

  describe('factory methods', () => {
    it('should create undergraduate level', () => {
      const level = AcademicLevel.undergraduate()
      expect(level.value).toBe('undergraduate')
      expect(level.isUndergraduate()).toBe(true)
    })

    it('should create postgraduate level', () => {
      const level = AcademicLevel.postgraduate()
      expect(level.value).toBe('postgraduate')
      expect(level.isPostgraduate()).toBe(true)
    })

    it('should create doctoral level', () => {
      const level = AcademicLevel.doctoral()
      expect(level.value).toBe('doctoral')
      expect(level.isDoctoral()).toBe(true)
    })

    it('should create professional level', () => {
      const level = AcademicLevel.professional()
      expect(level.value).toBe('professional')
      expect(level.isProfessional()).toBe(true)
    })
  })

  describe('metadata', () => {
    it('should return correct label', () => {
      const level = AcademicLevel.undergraduate()
      expect(level.label).toBe('Undergraduate')
    })

    it('should return correct description', () => {
      const level = AcademicLevel.undergraduate()
      expect(level.description).toContain("Bachelor's")
    })

    it('should return typical duration years', () => {
      expect(AcademicLevel.undergraduate().typicalDurationYears).toBe(4)
      expect(AcademicLevel.postgraduate().typicalDurationYears).toBe(2)
      expect(AcademicLevel.doctoral().typicalDurationYears).toBe(5)
    })

    it('should return correct order', () => {
      expect(AcademicLevel.undergraduate().order).toBe(4)
      expect(AcademicLevel.postgraduate().order).toBe(5)
      expect(AcademicLevel.doctoral().order).toBe(6)
    })
  })

  describe('predicates', () => {
    it('should correctly identify higher education levels', () => {
      expect(AcademicLevel.undergraduate().isHigherEducation()).toBe(true)
      expect(AcademicLevel.postgraduate().isHigherEducation()).toBe(true)
      expect(AcademicLevel.doctoral().isHigherEducation()).toBe(true)
      expect(AcademicLevel.professional().isHigherEducation()).toBe(true)
      expect(AcademicLevel.secondary().isHigherEducation()).toBe(false)
      expect(AcademicLevel.certificate().isHigherEducation()).toBe(false)
    })

    it('should correctly identify graduate levels', () => {
      expect(AcademicLevel.postgraduate().isGraduateLevel()).toBe(true)
      expect(AcademicLevel.doctoral().isGraduateLevel()).toBe(true)
      expect(AcademicLevel.professional().isGraduateLevel()).toBe(true)
      expect(AcademicLevel.undergraduate().isGraduateLevel()).toBe(false)
    })
  })

  describe('comparison', () => {
    it('should correctly compare levels - isHigherThan', () => {
      const undergrad = AcademicLevel.undergraduate()
      const postgrad = AcademicLevel.postgraduate()

      expect(postgrad.isHigherThan(undergrad)).toBe(true)
      expect(undergrad.isHigherThan(postgrad)).toBe(false)
    })

    it('should correctly compare levels - isLowerThan', () => {
      const undergrad = AcademicLevel.undergraduate()
      const postgrad = AcademicLevel.postgraduate()

      expect(undergrad.isLowerThan(postgrad)).toBe(true)
      expect(postgrad.isLowerThan(undergrad)).toBe(false)
    })

    it('should handle equal levels in comparison', () => {
      const level1 = AcademicLevel.undergraduate()
      const level2 = AcademicLevel.undergraduate()

      expect(level1.isHigherThan(level2)).toBe(false)
      expect(level1.isLowerThan(level2)).toBe(false)
    })
  })

  describe('equals', () => {
    it('should return true for equal levels', () => {
      const level1 = AcademicLevel.undergraduate()
      const level2 = AcademicLevel.undergraduate()

      expect(level1.equals(level2)).toBe(true)
    })

    it('should return false for different levels', () => {
      const level1 = AcademicLevel.undergraduate()
      const level2 = AcademicLevel.postgraduate()

      expect(level1.equals(level2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the level value', () => {
      const level = AcademicLevel.undergraduate()
      expect(level.toString()).toBe('undergraduate')
    })
  })

  describe('toJSON', () => {
    it('should return the level value for JSON serialization', () => {
      const level = AcademicLevel.undergraduate()
      expect(level.toJSON()).toBe('undergraduate')
    })
  })
})
