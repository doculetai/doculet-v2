/**
 * ThemePreference Value Object Tests
 *
 * Comprehensive tests for the ThemePreference value object that represents
 * user theme preference: light, dark, or system (follows OS setting).
 */

import { describe, it, expect } from 'vitest'
import {
  ThemePreference,
  THEME_OPTIONS,
} from '../theme-preference'
import { Result } from '@/domain/shared/types'

describe('ThemePreference', () => {
  describe('Constants', () => {
    it('should define theme options', () => {
      expect(THEME_OPTIONS).toEqual(['light', 'dark', 'system'])
    })
  })

  describe('create', () => {
    it('should create theme preference for light', () => {
      const result = ThemePreference.create('light')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('light')
      }
    })

    it('should create theme preference for dark', () => {
      const result = ThemePreference.create('dark')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('dark')
      }
    })

    it('should create theme preference for system', () => {
      const result = ThemePreference.create('system')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('system')
      }
    })

    it('should normalize case', () => {
      const result = ThemePreference.create('LIGHT')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('light')
      }
    })

    it('should normalize with mixed case', () => {
      const result = ThemePreference.create('DaRk')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('dark')
      }
    })

    it('should trim whitespace', () => {
      const result = ThemePreference.create('  system  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('system')
      }
    })

    it('should fail for empty string', () => {
      const result = ThemePreference.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('required')
      }
    })

    it('should fail for null', () => {
      const result = ThemePreference.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('required')
      }
    })

    it('should fail for undefined', () => {
      const result = ThemePreference.create(undefined as unknown as string)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('required')
      }
    })

    it('should fail for invalid theme', () => {
      const result = ThemePreference.create('invalid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid theme')
        expect(result.error.message).toContain('light, dark, system')
      }
    })

    it('should fail for non-string values', () => {
      const result = ThemePreference.create(123 as unknown as string)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('required')
      }
    })
  })

  describe('Factory Methods', () => {
    describe('light', () => {
      it('should create light theme preference', () => {
        const pref = ThemePreference.light()

        expect(pref.value).toBe('light')
        expect(pref.isLight()).toBe(true)
      })
    })

    describe('dark', () => {
      it('should create dark theme preference', () => {
        const pref = ThemePreference.dark()

        expect(pref.value).toBe('dark')
        expect(pref.isDark()).toBe(true)
      })
    })

    describe('system', () => {
      it('should create system theme preference', () => {
        const pref = ThemePreference.system()

        expect(pref.value).toBe('system')
        expect(pref.isSystem()).toBe(true)
      })
    })

    describe('default', () => {
      it('should return system theme as default', () => {
        const pref = ThemePreference.default()

        expect(pref.value).toBe('system')
        expect(pref.isSystem()).toBe(true)
      })
    })
  })

  describe('Theme Predicates', () => {
    it('isLight should return true only for light theme', () => {
      expect(ThemePreference.light().isLight()).toBe(true)
      expect(ThemePreference.dark().isLight()).toBe(false)
      expect(ThemePreference.system().isLight()).toBe(false)
    })

    it('isDark should return true only for dark theme', () => {
      expect(ThemePreference.light().isDark()).toBe(false)
      expect(ThemePreference.dark().isDark()).toBe(true)
      expect(ThemePreference.system().isDark()).toBe(false)
    })

    it('isSystem should return true only for system theme', () => {
      expect(ThemePreference.light().isSystem()).toBe(false)
      expect(ThemePreference.dark().isSystem()).toBe(false)
      expect(ThemePreference.system().isSystem()).toBe(true)
    })
  })

  describe('Metadata', () => {
    describe('light theme', () => {
      it('should have correct metadata', () => {
        const pref = ThemePreference.light()

        expect(pref.label).toBe('Light')
        expect(pref.description).toBe('Always use light theme')
        expect(pref.icon).toBe('sun')
      })

      it('should have complete metadata object', () => {
        const pref = ThemePreference.light()
        const metadata = pref.metadata

        expect(metadata).toEqual({
          label: 'Light',
          description: 'Always use light theme',
          icon: 'sun',
        })
      })
    })

    describe('dark theme', () => {
      it('should have correct metadata', () => {
        const pref = ThemePreference.dark()

        expect(pref.label).toBe('Dark')
        expect(pref.description).toBe('Always use dark theme')
        expect(pref.icon).toBe('moon')
      })

      it('should have complete metadata object', () => {
        const pref = ThemePreference.dark()
        const metadata = pref.metadata

        expect(metadata).toEqual({
          label: 'Dark',
          description: 'Always use dark theme',
          icon: 'moon',
        })
      })
    })

    describe('system theme', () => {
      it('should have correct metadata', () => {
        const pref = ThemePreference.system()

        expect(pref.label).toBe('System')
        expect(pref.description).toBe('Follow system preference')
        expect(pref.icon).toBe('monitor')
      })

      it('should have complete metadata object', () => {
        const pref = ThemePreference.system()
        const metadata = pref.metadata

        expect(metadata).toEqual({
          label: 'System',
          description: 'Follow system preference',
          icon: 'monitor',
        })
      })
    })
  })

  describe('resolveTheme', () => {
    describe('light theme', () => {
      it('should always return light regardless of system preference', () => {
        const pref = ThemePreference.light()

        expect(pref.resolveTheme(true)).toBe('light')
        expect(pref.resolveTheme(false)).toBe('light')
      })
    })

    describe('dark theme', () => {
      it('should always return dark regardless of system preference', () => {
        const pref = ThemePreference.dark()

        expect(pref.resolveTheme(true)).toBe('dark')
        expect(pref.resolveTheme(false)).toBe('dark')
      })
    })

    describe('system theme', () => {
      it('should return dark when system prefers dark', () => {
        const pref = ThemePreference.system()

        expect(pref.resolveTheme(true)).toBe('dark')
      })

      it('should return light when system prefers light', () => {
        const pref = ThemePreference.system()

        expect(pref.resolveTheme(false)).toBe('light')
      })
    })
  })

  describe('equals', () => {
    it('should return true for same theme values', () => {
      const light1 = ThemePreference.light()
      const light2 = ThemePreference.light()

      expect(light1.equals(light2)).toBe(true)
    })

    it('should return false for different theme values', () => {
      const light = ThemePreference.light()
      const dark = ThemePreference.dark()

      expect(light.equals(dark)).toBe(false)
    })

    it('should handle all theme combinations', () => {
      const themes = [
        ThemePreference.light(),
        ThemePreference.dark(),
        ThemePreference.system(),
      ]

      for (let i = 0; i < themes.length; i++) {
        for (let j = 0; j < themes.length; j++) {
          if (i === j) {
            expect(themes[i].equals(themes[j])).toBe(true)
          } else {
            expect(themes[i].equals(themes[j])).toBe(false)
          }
        }
      }
    })

    it('should work with themes created via create method', () => {
      const result1 = ThemePreference.create('light')
      const result2 = ThemePreference.create('light')

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })
  })

  describe('toString', () => {
    it('should return theme value as string', () => {
      expect(ThemePreference.light().toString()).toBe('light')
      expect(ThemePreference.dark().toString()).toBe('dark')
      expect(ThemePreference.system().toString()).toBe('system')
    })
  })

  describe('toJSON', () => {
    it('should return theme value for JSON serialization', () => {
      expect(ThemePreference.light().toJSON()).toBe('light')
      expect(ThemePreference.dark().toJSON()).toBe('dark')
      expect(ThemePreference.system().toJSON()).toBe('system')
    })

    it('should serialize correctly in JSON.stringify', () => {
      const pref = ThemePreference.dark()
      const obj = { theme: pref }
      const json = JSON.stringify(obj)

      expect(JSON.parse(json)).toEqual({ theme: 'dark' })
    })
  })

  describe('Immutability', () => {
    it('should be immutable - value getter returns same value', () => {
      const pref = ThemePreference.light()
      const value1 = pref.value
      const value2 = pref.value

      expect(value1).toBe(value2)
      expect(value1).toBe('light')
    })
  })

  describe('Edge Cases', () => {
    it('should handle all valid THEME_OPTIONS', () => {
      for (const option of THEME_OPTIONS) {
        const result = ThemePreference.create(option)
        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(option)
        }
      }
    })

    it('should handle whitespace-only string', () => {
      const result = ThemePreference.create('   ')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should handle theme with extra spaces inside (invalid)', () => {
      const result = ThemePreference.create('li ght')

      expect(Result.isErr(result)).toBe(true)
    })
  })
})
