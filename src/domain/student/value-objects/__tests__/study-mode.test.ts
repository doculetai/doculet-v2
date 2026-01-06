/**
 * StudyMode Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { StudyMode, STUDY_MODES } from '../study-mode'
import { Result } from '@/domain/shared/types'

describe('StudyMode', () => {
  describe('create', () => {
    it('should create StudyMode from valid string', () => {
      const result = StudyMode.create('full_time')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('full_time')
      }
    })

    it('should normalize input to lowercase', () => {
      const result = StudyMode.create('FULL_TIME')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('full_time')
      }
    })

    it('should trim whitespace', () => {
      const result = StudyMode.create('  part_time  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('part_time')
      }
    })

    it('should fail for invalid mode', () => {
      const result = StudyMode.create('invalid_mode')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid study mode')
      }
    })

    it('should fail for empty string', () => {
      const result = StudyMode.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for null value', () => {
      const result = StudyMode.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(STUDY_MODES)('should accept valid mode: %s', (mode) => {
      const result = StudyMode.create(mode)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(mode)
      }
    })
  })

  describe('fromTrusted', () => {
    it('should create StudyMode without validation', () => {
      const mode = StudyMode.fromTrusted('full_time')

      expect(mode.value).toBe('full_time')
    })
  })

  describe('factory methods', () => {
    it('should create full_time mode', () => {
      const mode = StudyMode.fullTime()
      expect(mode.value).toBe('full_time')
      expect(mode.isFullTime()).toBe(true)
    })

    it('should create part_time mode', () => {
      const mode = StudyMode.partTime()
      expect(mode.value).toBe('part_time')
      expect(mode.isPartTime()).toBe(true)
    })

    it('should create online mode', () => {
      const mode = StudyMode.online()
      expect(mode.value).toBe('online')
      expect(mode.isOnline()).toBe(true)
    })

    it('should create hybrid mode', () => {
      const mode = StudyMode.hybrid()
      expect(mode.value).toBe('hybrid')
      expect(mode.isHybrid()).toBe(true)
    })
  })

  describe('metadata', () => {
    it('should return correct label', () => {
      const mode = StudyMode.fullTime()
      expect(mode.label).toBe('Full-Time')
    })

    it('should return correct description', () => {
      const mode = StudyMode.fullTime()
      expect(mode.description).toContain('Full-time')
    })

    it('should indicate physical presence requirement', () => {
      expect(StudyMode.fullTime().requiresPhysicalPresence).toBe(true)
      expect(StudyMode.partTime().requiresPhysicalPresence).toBe(true)
      expect(StudyMode.online().requiresPhysicalPresence).toBe(false)
      expect(StudyMode.hybrid().requiresPhysicalPresence).toBe(true)
    })

    it('should return typical credits per semester', () => {
      expect(StudyMode.fullTime().typicalCreditsPerSemester).toBe(15)
      expect(StudyMode.partTime().typicalCreditsPerSemester).toBe(9)
      expect(StudyMode.online().typicalCreditsPerSemester).toBe(12)
    })
  })

  describe('predicates', () => {
    it('should correctly identify visa requirement', () => {
      expect(StudyMode.fullTime().requiresStudentVisa()).toBe(true)
      expect(StudyMode.hybrid().requiresStudentVisa()).toBe(true)
      expect(StudyMode.online().requiresStudentVisa()).toBe(false)
      expect(StudyMode.partTime().requiresStudentVisa()).toBe(false)
    })

    it('should correctly identify physical component', () => {
      expect(StudyMode.fullTime().hasPhysicalComponent()).toBe(true)
      expect(StudyMode.partTime().hasPhysicalComponent()).toBe(true)
      expect(StudyMode.hybrid().hasPhysicalComponent()).toBe(true)
      expect(StudyMode.online().hasPhysicalComponent()).toBe(false)
    })

    it('should correctly identify online component', () => {
      expect(StudyMode.online().hasOnlineComponent()).toBe(true)
      expect(StudyMode.hybrid().hasOnlineComponent()).toBe(true)
      expect(StudyMode.fullTime().hasOnlineComponent()).toBe(false)
      expect(StudyMode.partTime().hasOnlineComponent()).toBe(false)
    })
  })

  describe('equals', () => {
    it('should return true for equal modes', () => {
      const mode1 = StudyMode.fullTime()
      const mode2 = StudyMode.fullTime()

      expect(mode1.equals(mode2)).toBe(true)
    })

    it('should return false for different modes', () => {
      const mode1 = StudyMode.fullTime()
      const mode2 = StudyMode.partTime()

      expect(mode1.equals(mode2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the mode value', () => {
      const mode = StudyMode.fullTime()
      expect(mode.toString()).toBe('full_time')
    })
  })

  describe('toJSON', () => {
    it('should return the mode value for JSON serialization', () => {
      const mode = StudyMode.fullTime()
      expect(mode.toJSON()).toBe('full_time')
    })
  })
})
