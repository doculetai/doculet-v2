/**
 * IntakeYear Value Object Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { IntakeYear, SEMESTERS } from '../intake-year'
import { Result } from '@/domain/shared/types'

describe('IntakeYear', () => {
  describe('create', () => {
    it('should create IntakeYear from valid year and semester', () => {
      const result = IntakeYear.create(2025, 'fall')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.year).toBe(2025)
        expect(result.value.semester).toBe('fall')
      }
    })

    it('should normalize semester to lowercase', () => {
      const result = IntakeYear.create(2025, 'FALL')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.semester).toBe('fall')
      }
    })

    it('should trim whitespace from semester', () => {
      const result = IntakeYear.create(2025, '  spring  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.semester).toBe('spring')
      }
    })

    it('should fail for year before 2020', () => {
      const result = IntakeYear.create(2019, 'fall')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Year must be between')
      }
    })

    it('should fail for year too far in the future', () => {
      const result = IntakeYear.create(2040, 'fall')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Year must be between')
      }
    })

    it('should fail for invalid semester', () => {
      const result = IntakeYear.create(2025, 'autumn')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid semester')
      }
    })

    it('should fail for missing year', () => {
      const result = IntakeYear.create(null as unknown as number, 'fall')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for missing semester', () => {
      const result = IntakeYear.create(2025, '' as string)

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(SEMESTERS)('should accept valid semester: %s', (semester) => {
      const result = IntakeYear.create(2025, semester)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.semester).toBe(semester)
      }
    })
  })

  describe('fromTrusted', () => {
    it('should create IntakeYear without validation', () => {
      const intake = IntakeYear.fromTrusted(2025, 'fall')

      expect(intake.year).toBe(2025)
      expect(intake.semester).toBe('fall')
    })
  })

  describe('fromDate', () => {
    it('should create spring intake for January-May', () => {
      const result = IntakeYear.fromDate(new Date(2025, 2, 15)) // March 15

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.semester).toBe('spring')
        expect(result.value.year).toBe(2025)
      }
    })

    it('should create summer intake for June-August', () => {
      const result = IntakeYear.fromDate(new Date(2025, 6, 15)) // July 15

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.semester).toBe('summer')
      }
    })

    it('should create fall intake for September-December', () => {
      const result = IntakeYear.fromDate(new Date(2025, 9, 15)) // October 15

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.semester).toBe('fall')
      }
    })
  })

  describe('nextAvailable', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return spring for January-February', () => {
      vi.setSystemTime(new Date(2025, 0, 15)) // January 15
      const intake = IntakeYear.nextAvailable()

      expect(intake.semester).toBe('spring')
      expect(intake.year).toBe(2025)
    })

    it('should return summer for March-May', () => {
      vi.setSystemTime(new Date(2025, 3, 15)) // April 15
      const intake = IntakeYear.nextAvailable()

      expect(intake.semester).toBe('summer')
      expect(intake.year).toBe(2025)
    })

    it('should return fall for June-September', () => {
      vi.setSystemTime(new Date(2025, 6, 15)) // July 15
      const intake = IntakeYear.nextAvailable()

      expect(intake.semester).toBe('fall')
      expect(intake.year).toBe(2025)
    })

    it('should return spring of next year for October-December', () => {
      vi.setSystemTime(new Date(2025, 10, 15)) // November 15
      const intake = IntakeYear.nextAvailable()

      expect(intake.semester).toBe('spring')
      expect(intake.year).toBe(2026)
    })
  })

  describe('metadata', () => {
    it('should return semester label', () => {
      const intake = IntakeYear.fromTrusted(2025, 'fall')
      expect(intake.semesterLabel).toBe('Fall')
    })

    it('should return semester order', () => {
      expect(IntakeYear.fromTrusted(2025, 'spring').semesterOrder).toBe(1)
      expect(IntakeYear.fromTrusted(2025, 'summer').semesterOrder).toBe(2)
      expect(IntakeYear.fromTrusted(2025, 'fall').semesterOrder).toBe(3)
    })
  })

  describe('time-based checks', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should correctly identify past intakes', () => {
      vi.setSystemTime(new Date(2025, 6, 15)) // July 2025
      const pastIntake = IntakeYear.fromTrusted(2025, 'spring')
      const futureIntake = IntakeYear.fromTrusted(2025, 'fall')

      expect(pastIntake.isPast()).toBe(true)
      expect(futureIntake.isPast()).toBe(false)
    })

    it('should correctly identify future intakes', () => {
      vi.setSystemTime(new Date(2025, 2, 15)) // March 2025
      const futureIntake = IntakeYear.fromTrusted(2025, 'fall')
      const pastIntake = IntakeYear.fromTrusted(2024, 'fall')

      expect(futureIntake.isFuture()).toBe(true)
      expect(pastIntake.isFuture()).toBe(false)
    })
  })

  describe('getApproximateStartDate', () => {
    it('should return correct start date for spring', () => {
      const intake = IntakeYear.fromTrusted(2025, 'spring')
      const startDate = intake.getApproximateStartDate()

      expect(startDate.getFullYear()).toBe(2025)
      expect(startDate.getMonth()).toBe(0) // January
    })

    it('should return correct start date for fall', () => {
      const intake = IntakeYear.fromTrusted(2025, 'fall')
      const startDate = intake.getApproximateStartDate()

      expect(startDate.getFullYear()).toBe(2025)
      expect(startDate.getMonth()).toBe(8) // September
    })
  })

  describe('comparison', () => {
    it('should compare intakes by year', () => {
      const earlier = IntakeYear.fromTrusted(2024, 'fall')
      const later = IntakeYear.fromTrusted(2025, 'fall')

      expect(earlier.compareTo(later)).toBeLessThan(0)
      expect(later.compareTo(earlier)).toBeGreaterThan(0)
    })

    it('should compare intakes by semester when same year', () => {
      const spring = IntakeYear.fromTrusted(2025, 'spring')
      const fall = IntakeYear.fromTrusted(2025, 'fall')

      expect(spring.compareTo(fall)).toBeLessThan(0)
      expect(fall.compareTo(spring)).toBeGreaterThan(0)
    })

    it('should return 0 for equal intakes', () => {
      const intake1 = IntakeYear.fromTrusted(2025, 'fall')
      const intake2 = IntakeYear.fromTrusted(2025, 'fall')

      expect(intake1.compareTo(intake2)).toBe(0)
    })

    it('should correctly use isBefore', () => {
      const earlier = IntakeYear.fromTrusted(2024, 'fall')
      const later = IntakeYear.fromTrusted(2025, 'spring')

      expect(earlier.isBefore(later)).toBe(true)
      expect(later.isBefore(earlier)).toBe(false)
    })

    it('should correctly use isAfter', () => {
      const earlier = IntakeYear.fromTrusted(2024, 'fall')
      const later = IntakeYear.fromTrusted(2025, 'spring')

      expect(later.isAfter(earlier)).toBe(true)
      expect(earlier.isAfter(later)).toBe(false)
    })
  })

  describe('equals', () => {
    it('should return true for equal intakes', () => {
      const intake1 = IntakeYear.fromTrusted(2025, 'fall')
      const intake2 = IntakeYear.fromTrusted(2025, 'fall')

      expect(intake1.equals(intake2)).toBe(true)
    })

    it('should return false for different years', () => {
      const intake1 = IntakeYear.fromTrusted(2025, 'fall')
      const intake2 = IntakeYear.fromTrusted(2026, 'fall')

      expect(intake1.equals(intake2)).toBe(false)
    })

    it('should return false for different semesters', () => {
      const intake1 = IntakeYear.fromTrusted(2025, 'spring')
      const intake2 = IntakeYear.fromTrusted(2025, 'fall')

      expect(intake1.equals(intake2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return formatted string', () => {
      const intake = IntakeYear.fromTrusted(2025, 'fall')
      expect(intake.toString()).toBe('Fall 2025')
    })
  })

  describe('toJSON', () => {
    it('should return serializable object', () => {
      const intake = IntakeYear.fromTrusted(2025, 'fall')
      const json = intake.toJSON()

      expect(json.year).toBe(2025)
      expect(json.semester).toBe('fall')
    })
  })
})
