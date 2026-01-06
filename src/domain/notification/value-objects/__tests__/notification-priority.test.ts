/**
 * NotificationPriority Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { NotificationPriority, PRIORITY_LEVELS } from '../notification-priority'
import { Result } from '@/domain/shared/types'

describe('NotificationPriority', () => {
  describe('create', () => {
    it('should create low priority', () => {
      const result = NotificationPriority.create('low')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('low')
        expect(result.value.isLow()).toBe(true)
      }
    })

    it('should create normal priority', () => {
      const result = NotificationPriority.create('normal')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('normal')
        expect(result.value.isNormal()).toBe(true)
      }
    })

    it('should create high priority', () => {
      const result = NotificationPriority.create('high')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('high')
        expect(result.value.isHigh()).toBe(true)
      }
    })

    it('should create critical priority', () => {
      const result = NotificationPriority.create('critical')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('critical')
        expect(result.value.isCritical()).toBe(true)
      }
    })

    it('should normalize case and whitespace', () => {
      const result = NotificationPriority.create('  HIGH  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('high')
      }
    })

    it('should fail for empty string', () => {
      const result = NotificationPriority.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Priority is required')
      }
    })

    it('should fail for null value', () => {
      const result = NotificationPriority.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Priority is required')
      }
    })

    it('should fail for invalid priority', () => {
      const result = NotificationPriority.create('urgent')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid priority')
        expect(result.error.message).toContain('urgent')
      }
    })
  })

  describe('fromString', () => {
    it('should create priority from string (alias for create)', () => {
      const result = NotificationPriority.fromString('normal')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('normal')
      }
    })
  })

  describe('factory methods', () => {
    it('should create low priority', () => {
      const priority = NotificationPriority.low()
      expect(priority.value).toBe('low')
      expect(priority.isLow()).toBe(true)
    })

    it('should create normal priority', () => {
      const priority = NotificationPriority.normal()
      expect(priority.value).toBe('normal')
      expect(priority.isNormal()).toBe(true)
    })

    it('should create high priority', () => {
      const priority = NotificationPriority.high()
      expect(priority.value).toBe('high')
      expect(priority.isHigh()).toBe(true)
    })

    it('should create critical priority', () => {
      const priority = NotificationPriority.critical()
      expect(priority.value).toBe('critical')
      expect(priority.isCritical()).toBe(true)
    })
  })

  describe('predicates', () => {
    it('isLow should only return true for low priority', () => {
      expect(NotificationPriority.low().isLow()).toBe(true)
      expect(NotificationPriority.normal().isLow()).toBe(false)
      expect(NotificationPriority.high().isLow()).toBe(false)
      expect(NotificationPriority.critical().isLow()).toBe(false)
    })

    it('isNormal should only return true for normal priority', () => {
      expect(NotificationPriority.low().isNormal()).toBe(false)
      expect(NotificationPriority.normal().isNormal()).toBe(true)
      expect(NotificationPriority.high().isNormal()).toBe(false)
      expect(NotificationPriority.critical().isNormal()).toBe(false)
    })

    it('isHigh should only return true for high priority', () => {
      expect(NotificationPriority.low().isHigh()).toBe(false)
      expect(NotificationPriority.normal().isHigh()).toBe(false)
      expect(NotificationPriority.high().isHigh()).toBe(true)
      expect(NotificationPriority.critical().isHigh()).toBe(false)
    })

    it('isCritical should only return true for critical priority', () => {
      expect(NotificationPriority.low().isCritical()).toBe(false)
      expect(NotificationPriority.normal().isCritical()).toBe(false)
      expect(NotificationPriority.high().isCritical()).toBe(false)
      expect(NotificationPriority.critical().isCritical()).toBe(true)
    })
  })

  describe('comparison', () => {
    describe('isHigherThan', () => {
      it('critical is higher than all others', () => {
        const critical = NotificationPriority.critical()

        expect(critical.isHigherThan(NotificationPriority.high())).toBe(true)
        expect(critical.isHigherThan(NotificationPriority.normal())).toBe(true)
        expect(critical.isHigherThan(NotificationPriority.low())).toBe(true)
      })

      it('high is higher than normal and low', () => {
        const high = NotificationPriority.high()

        expect(high.isHigherThan(NotificationPriority.normal())).toBe(true)
        expect(high.isHigherThan(NotificationPriority.low())).toBe(true)
        expect(high.isHigherThan(NotificationPriority.critical())).toBe(false)
      })

      it('normal is higher than low only', () => {
        const normal = NotificationPriority.normal()

        expect(normal.isHigherThan(NotificationPriority.low())).toBe(true)
        expect(normal.isHigherThan(NotificationPriority.high())).toBe(false)
        expect(normal.isHigherThan(NotificationPriority.critical())).toBe(false)
      })

      it('low is not higher than any', () => {
        const low = NotificationPriority.low()

        expect(low.isHigherThan(NotificationPriority.normal())).toBe(false)
        expect(low.isHigherThan(NotificationPriority.high())).toBe(false)
        expect(low.isHigherThan(NotificationPriority.critical())).toBe(false)
      })

      it('same priority is not higher', () => {
        const normal = NotificationPriority.normal()
        expect(normal.isHigherThan(NotificationPriority.normal())).toBe(false)
      })
    })

    describe('isLowerThan', () => {
      it('low is lower than all others', () => {
        const low = NotificationPriority.low()

        expect(low.isLowerThan(NotificationPriority.normal())).toBe(true)
        expect(low.isLowerThan(NotificationPriority.high())).toBe(true)
        expect(low.isLowerThan(NotificationPriority.critical())).toBe(true)
      })

      it('normal is lower than high and critical', () => {
        const normal = NotificationPriority.normal()

        expect(normal.isLowerThan(NotificationPriority.high())).toBe(true)
        expect(normal.isLowerThan(NotificationPriority.critical())).toBe(true)
        expect(normal.isLowerThan(NotificationPriority.low())).toBe(false)
      })

      it('high is lower than critical only', () => {
        const high = NotificationPriority.high()

        expect(high.isLowerThan(NotificationPriority.critical())).toBe(true)
        expect(high.isLowerThan(NotificationPriority.normal())).toBe(false)
        expect(high.isLowerThan(NotificationPriority.low())).toBe(false)
      })

      it('critical is not lower than any', () => {
        const critical = NotificationPriority.critical()

        expect(critical.isLowerThan(NotificationPriority.high())).toBe(false)
        expect(critical.isLowerThan(NotificationPriority.normal())).toBe(false)
        expect(critical.isLowerThan(NotificationPriority.low())).toBe(false)
      })

      it('same priority is not lower', () => {
        const normal = NotificationPriority.normal()
        expect(normal.isLowerThan(NotificationPriority.normal())).toBe(false)
      })
    })
  })

  describe('metadata', () => {
    describe('low priority', () => {
      it('should have correct metadata', () => {
        const priority = NotificationPriority.low()

        expect(priority.label).toBe('Low')
        expect(priority.numericValue).toBe(0)
        expect(priority.bypassQuietHours).toBe(false)
        expect(priority.maxRetries).toBe(1)
        expect(priority.retryDelayMinutes).toBe(60)
      })
    })

    describe('normal priority', () => {
      it('should have correct metadata', () => {
        const priority = NotificationPriority.normal()

        expect(priority.label).toBe('Normal')
        expect(priority.numericValue).toBe(1)
        expect(priority.bypassQuietHours).toBe(false)
        expect(priority.maxRetries).toBe(3)
        expect(priority.retryDelayMinutes).toBe(30)
      })
    })

    describe('high priority', () => {
      it('should have correct metadata', () => {
        const priority = NotificationPriority.high()

        expect(priority.label).toBe('High')
        expect(priority.numericValue).toBe(2)
        expect(priority.bypassQuietHours).toBe(false)
        expect(priority.maxRetries).toBe(5)
        expect(priority.retryDelayMinutes).toBe(15)
      })
    })

    describe('critical priority', () => {
      it('should have correct metadata', () => {
        const priority = NotificationPriority.critical()

        expect(priority.label).toBe('Critical')
        expect(priority.numericValue).toBe(3)
        expect(priority.bypassQuietHours).toBe(true)
        expect(priority.maxRetries).toBe(10)
        expect(priority.retryDelayMinutes).toBe(5)
      })
    })
  })

  describe('bypass quiet hours', () => {
    it('only critical should bypass quiet hours', () => {
      expect(NotificationPriority.low().bypassQuietHours).toBe(false)
      expect(NotificationPriority.normal().bypassQuietHours).toBe(false)
      expect(NotificationPriority.high().bypassQuietHours).toBe(false)
      expect(NotificationPriority.critical().bypassQuietHours).toBe(true)
    })
  })

  describe('retry configuration', () => {
    it('max retries should increase with priority', () => {
      expect(NotificationPriority.low().maxRetries).toBeLessThan(
        NotificationPriority.normal().maxRetries
      )
      expect(NotificationPriority.normal().maxRetries).toBeLessThan(
        NotificationPriority.high().maxRetries
      )
      expect(NotificationPriority.high().maxRetries).toBeLessThan(
        NotificationPriority.critical().maxRetries
      )
    })

    it('retry delay should decrease with priority', () => {
      expect(NotificationPriority.low().retryDelayMinutes).toBeGreaterThan(
        NotificationPriority.normal().retryDelayMinutes
      )
      expect(NotificationPriority.normal().retryDelayMinutes).toBeGreaterThan(
        NotificationPriority.high().retryDelayMinutes
      )
      expect(NotificationPriority.high().retryDelayMinutes).toBeGreaterThan(
        NotificationPriority.critical().retryDelayMinutes
      )
    })
  })

  describe('equals', () => {
    it('should return true for equal priorities', () => {
      const priority1 = NotificationPriority.normal()
      const priority2 = NotificationPriority.normal()

      expect(priority1.equals(priority2)).toBe(true)
    })

    it('should return false for different priorities', () => {
      const priority1 = NotificationPriority.low()
      const priority2 = NotificationPriority.high()

      expect(priority1.equals(priority2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the priority value as string', () => {
      expect(NotificationPriority.low().toString()).toBe('low')
      expect(NotificationPriority.normal().toString()).toBe('normal')
      expect(NotificationPriority.high().toString()).toBe('high')
      expect(NotificationPriority.critical().toString()).toBe('critical')
    })
  })

  describe('toJSON', () => {
    it('should return the priority value for JSON serialization', () => {
      const priority = NotificationPriority.normal()

      expect(priority.toJSON()).toBe('normal')
      expect(JSON.stringify({ priority })).toBe('{"priority":"normal"}')
    })
  })

  describe('PRIORITY_LEVELS constant', () => {
    it('should contain all valid priority levels', () => {
      expect(PRIORITY_LEVELS).toContain('low')
      expect(PRIORITY_LEVELS).toContain('normal')
      expect(PRIORITY_LEVELS).toContain('high')
      expect(PRIORITY_LEVELS).toContain('critical')
      expect(PRIORITY_LEVELS.length).toBe(4)
    })

    it('should be in ascending order', () => {
      expect(PRIORITY_LEVELS[0]).toBe('low')
      expect(PRIORITY_LEVELS[1]).toBe('normal')
      expect(PRIORITY_LEVELS[2]).toBe('high')
      expect(PRIORITY_LEVELS[3]).toBe('critical')
    })
  })

  describe('numeric value ordering', () => {
    it('should have numeric values in ascending order', () => {
      expect(NotificationPriority.low().numericValue).toBe(0)
      expect(NotificationPriority.normal().numericValue).toBe(1)
      expect(NotificationPriority.high().numericValue).toBe(2)
      expect(NotificationPriority.critical().numericValue).toBe(3)
    })
  })
})
