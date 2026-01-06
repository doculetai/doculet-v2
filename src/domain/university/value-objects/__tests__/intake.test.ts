/**
 * Intake Value Object Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { Intake, INTAKE_SEASONS } from '../intake'
import { Result } from '@/domain/shared/types'

describe('Intake', () => {
  describe('create', () => {
    it('should create Intake from valid season and year', () => {
      const currentYear = new Date().getFullYear()
      const result = Intake.create({ season: 'fall', year: currentYear })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.season).toBe('fall')
        expect(result.value.year).toBe(currentYear)
      }
    })

    it('should fail for invalid season', () => {
      const currentYear = new Date().getFullYear()
      const result = Intake.create({ season: 'autumn' as 'fall', year: currentYear })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for year too far in the past', () => {
      const currentYear = new Date().getFullYear()
      const result = Intake.create({ season: 'fall', year: currentYear - 5 })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for year too far in the future', () => {
      const currentYear = new Date().getFullYear()
      const result = Intake.create({ season: 'fall', year: currentYear + 10 })

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(INTAKE_SEASONS)('should accept valid season: %s', (season) => {
      const currentYear = new Date().getFullYear()
      const result = Intake.create({ season, year: currentYear })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.season).toBe(season)
      }
    })
  })

  describe('fromString', () => {
    it('should parse "season-year" format', () => {
      const currentYear = new Date().getFullYear()
      const result = Intake.fromString(`fall-${currentYear}`)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.season).toBe('fall')
        expect(result.value.year).toBe(currentYear)
      }
    })

    it('should parse "Season Year" format', () => {
      const currentYear = new Date().getFullYear()
      const result = Intake.fromString(`Fall ${currentYear}`)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.season).toBe('fall')
        expect(result.value.year).toBe(currentYear)
      }
    })

    it('should handle case insensitivity', () => {
      const currentYear = new Date().getFullYear()
      const result = Intake.fromString(`FALL ${currentYear}`)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.season).toBe('fall')
      }
    })

    it('should fail for invalid format', () => {
      const result = Intake.fromString('invalid-format')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('currentOrNext', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return spring for January', () => {
      vi.setSystemTime(new Date(2025, 0, 15)) // January 15
      const intake = Intake.currentOrNext()

      expect(intake.season).toBe('spring')
      expect(intake.year).toBe(2025)
    })

    it('should return summer for March-May', () => {
      vi.setSystemTime(new Date(2025, 3, 15)) // April 15
      const intake = Intake.currentOrNext()

      expect(intake.season).toBe('summer')
      expect(intake.year).toBe(2025)
    })

    it('should return fall for June-August', () => {
      vi.setSystemTime(new Date(2025, 6, 15)) // July 15
      const intake = Intake.currentOrNext()

      expect(intake.season).toBe('fall')
      expect(intake.year).toBe(2025)
    })

    it('should return spring of next year for September-December', () => {
      vi.setSystemTime(new Date(2025, 9, 15)) // October 15
      const intake = Intake.currentOrNext()

      expect(intake.season).toBe('spring')
      expect(intake.year).toBe(2026)
    })
  })

  describe('upcomingIntakes', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 0, 15)) // January 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return specified number of upcoming intakes', () => {
      const intakes = Intake.upcomingIntakes(4)

      expect(intakes.length).toBe(4)
    })

    it('should return intakes in chronological order', () => {
      const intakes = Intake.upcomingIntakes(4)

      for (let i = 1; i < intakes.length; i++) {
        expect(intakes[i - 1]?.isBefore(intakes[i]!)).toBe(true)
      }
    })
  })

  describe('metadata', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return correct label', () => {
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.label).toBe('Fall 2025')
      }
    })

    it('should return correct season label', () => {
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.seasonLabel).toBe('Fall')
      }
    })
  })

  describe('startDate', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return correct start date for spring', () => {
      const result = Intake.create({ season: 'spring', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const startDate = result.value.startDate
        expect(startDate.getMonth()).toBe(0) // January
        expect(startDate.getFullYear()).toBe(2025)
      }
    })

    it('should return correct start date for fall', () => {
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const startDate = result.value.startDate
        expect(startDate.getMonth()).toBe(7) // August
        expect(startDate.getFullYear()).toBe(2025)
      }
    })
  })

  describe('applicationDeadline', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should calculate deadline before start date', () => {
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const deadline = result.value.applicationDeadline
        const startDate = result.value.startDate
        expect(deadline < startDate).toBe(true)
      }
    })
  })

  describe('isApplicationOpen', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return true when before deadline', () => {
      vi.setSystemTime(new Date(2025, 0, 15)) // January 15, 2025
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isApplicationOpen()).toBe(true)
      }
    })

    it('should return false when after deadline', () => {
      vi.setSystemTime(new Date(2025, 7, 1)) // August 1, 2025
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isApplicationOpen()).toBe(false)
      }
    })
  })

  describe('hasStarted', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return false when before start date', () => {
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.hasStarted()).toBe(false)
      }
    })

    it('should return true when after start date', () => {
      vi.setSystemTime(new Date(2025, 8, 15)) // September 15, 2025
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.hasStarted()).toBe(true)
      }
    })
  })

  describe('daysUntilDeadline', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return positive number when before deadline', () => {
      vi.setSystemTime(new Date(2025, 0, 1)) // January 1, 2025
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.daysUntilDeadline()).toBeGreaterThan(0)
      }
    })

    it('should return negative number when after deadline', () => {
      vi.setSystemTime(new Date(2025, 7, 1)) // August 1, 2025
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.daysUntilDeadline()).toBeLessThan(0)
      }
    })
  })

  describe('next and previous', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return next intake', () => {
      const result = Intake.create({ season: 'spring', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const next = result.value.next()
        expect(next.season).toBe('summer')
        expect(next.year).toBe(2025)
      }
    })

    it('should wrap to next year', () => {
      const result = Intake.create({ season: 'winter', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const next = result.value.next()
        expect(next.season).toBe('spring')
        expect(next.year).toBe(2026)
      }
    })

    it('should return previous intake', () => {
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const prev = result.value.previous()
        expect(prev.season).toBe('summer')
        expect(prev.year).toBe(2025)
      }
    })

    it('should wrap to previous year', () => {
      const result = Intake.create({ season: 'spring', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const prev = result.value.previous()
        expect(prev.season).toBe('winter')
        expect(prev.year).toBe(2024)
      }
    })
  })

  describe('comparison', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should compare intakes by year', () => {
      const result1 = Intake.create({ season: 'fall', year: 2024 })
      const result2 = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result1) && Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.compareTo(result2.value)).toBeLessThan(0)
        expect(result2.value.compareTo(result1.value)).toBeGreaterThan(0)
      }
    })

    it('should compare intakes by season when same year', () => {
      const result1 = Intake.create({ season: 'spring', year: 2025 })
      const result2 = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result1) && Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.compareTo(result2.value)).toBeLessThan(0)
      }
    })

    it('should return 0 for equal intakes', () => {
      const result1 = Intake.create({ season: 'fall', year: 2025 })
      const result2 = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result1) && Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.compareTo(result2.value)).toBe(0)
      }
    })

    it('should correctly use isBefore', () => {
      const result1 = Intake.create({ season: 'spring', year: 2025 })
      const result2 = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result1) && Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.isBefore(result2.value)).toBe(true)
        expect(result2.value.isBefore(result1.value)).toBe(false)
      }
    })

    it('should correctly use isAfter', () => {
      const result1 = Intake.create({ season: 'spring', year: 2025 })
      const result2 = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result1) && Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result2.value.isAfter(result1.value)).toBe(true)
        expect(result1.value.isAfter(result2.value)).toBe(false)
      }
    })
  })

  describe('equals', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return true for equal intakes', () => {
      const result1 = Intake.create({ season: 'fall', year: 2025 })
      const result2 = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result1) && Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })

    it('should return false for different seasons', () => {
      const result1 = Intake.create({ season: 'spring', year: 2025 })
      const result2 = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result1) && Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })
  })

  describe('toString', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return formatted string', () => {
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.toString()).toBe('fall-2025')
      }
    })
  })

  describe('toJSON', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2025, 5, 15)) // June 15, 2025
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should return serializable object', () => {
      const result = Intake.create({ season: 'fall', year: 2025 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const json = result.value.toJSON()
        expect(json.season).toBe('fall')
        expect(json.year).toBe(2025)
        expect(json.label).toBe('Fall 2025')
        expect(json.startDate).toBeDefined()
        expect(json.deadline).toBeDefined()
      }
    })
  })
})
