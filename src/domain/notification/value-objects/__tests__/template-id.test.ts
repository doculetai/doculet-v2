/**
 * TemplateId Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { TemplateId } from '../template-id'
import { Result } from '@/domain/shared/types'

describe('TemplateId', () => {
  describe('create', () => {
    it('should create template ID with valid lowercase string', () => {
      const result = TemplateId.create('welcome-email')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('welcome-email')
      }
    })

    it('should create template ID with underscores', () => {
      const result = TemplateId.create('password_reset')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('password_reset')
      }
    })

    it('should create template ID with numbers', () => {
      const result = TemplateId.create('template123')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('template123')
      }
    })

    it('should create template ID with mixed valid characters', () => {
      const result = TemplateId.create('notification-v2_final')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('notification-v2_final')
      }
    })

    it('should trim whitespace', () => {
      const result = TemplateId.create('  welcome-email  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('welcome-email')
      }
    })

    it('should fail for empty string', () => {
      const result = TemplateId.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Template ID is required')
      }
    })

    it('should fail for null value', () => {
      const result = TemplateId.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Template ID is required')
      }
    })

    it('should fail for undefined value', () => {
      const result = TemplateId.create(undefined as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for whitespace-only string', () => {
      const result = TemplateId.create('   ')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for string starting with number', () => {
      const result = TemplateId.create('123-template')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('must start with a letter')
      }
    })

    it('should fail for string starting with underscore', () => {
      const result = TemplateId.create('_template')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('must start with a letter')
      }
    })

    it('should fail for string starting with hyphen', () => {
      const result = TemplateId.create('-template')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for uppercase letters', () => {
      const result = TemplateId.create('WelcomeEmail')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('lowercase letters')
      }
    })

    it('should fail for spaces in template ID', () => {
      const result = TemplateId.create('welcome email')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for special characters', () => {
      const result = TemplateId.create('template@email')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for string over 100 characters', () => {
      const longId = 'a'.repeat(101)
      const result = TemplateId.create(longId)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('between 1 and 100 characters')
      }
    })

    it('should accept string at exactly 100 characters', () => {
      const maxId = 'a'.repeat(100)
      const result = TemplateId.create(maxId)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should accept single character starting with letter', () => {
      const result = TemplateId.create('a')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('a')
      }
    })
  })

  describe('fromString', () => {
    it('should create template ID from valid string', () => {
      const templateId = TemplateId.fromString('welcome-email')
      expect(templateId.value).toBe('welcome-email')
    })

    it('should throw error for empty string', () => {
      expect(() => TemplateId.fromString('')).toThrow('TemplateId must be a non-empty string')
    })

    it('should throw error for null value', () => {
      expect(() => TemplateId.fromString(null as unknown as string)).toThrow(
        'TemplateId must be a non-empty string'
      )
    })

    it('should throw error for undefined value', () => {
      expect(() => TemplateId.fromString(undefined as unknown as string)).toThrow(
        'TemplateId must be a non-empty string'
      )
    })

    it('should not validate format (for reconstitution)', () => {
      // fromString bypasses validation for trusted sources
      const templateId = TemplateId.fromString('ANY_FORMAT_123')
      expect(templateId.value).toBe('ANY_FORMAT_123')
    })
  })

  describe('equals', () => {
    it('should return true for equal template IDs', () => {
      const result1 = TemplateId.create('welcome-email')
      const result2 = TemplateId.create('welcome-email')

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })

    it('should return false for different template IDs', () => {
      const result1 = TemplateId.create('welcome-email')
      const result2 = TemplateId.create('password-reset')

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })

    it('should work with other UniqueId types', () => {
      const result = TemplateId.create('welcome-email')
      if (Result.isOk(result)) {
        const otherId = { value: 'welcome-email', equals: () => false, toString: () => 'welcome-email' }
        expect(result.value.equals(otherId)).toBe(true)
      }
    })
  })

  describe('toString', () => {
    it('should return the template ID as string', () => {
      const result = TemplateId.create('welcome-email')

      if (Result.isOk(result)) {
        expect(result.value.toString()).toBe('welcome-email')
      }
    })
  })

  describe('toJSON', () => {
    it('should return the template ID for JSON serialization', () => {
      const result = TemplateId.create('welcome-email')

      if (Result.isOk(result)) {
        expect(result.value.toJSON()).toBe('welcome-email')
        expect(JSON.stringify({ templateId: result.value })).toBe('{"templateId":"welcome-email"}')
      }
    })
  })

  describe('valid template ID patterns', () => {
    const validPatterns = [
      'welcome',
      'welcome-email',
      'welcome_email',
      'welcome-email-v2',
      'welcome_email_v2',
      'a',
      'a1',
      'a-1',
      'a_1',
      'verification-completed',
      'payment_received_notification',
      'sponsor-invitation-v3',
      'document123',
    ]

    it.each(validPatterns)('should accept valid pattern: %s', (pattern) => {
      const result = TemplateId.create(pattern)
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('invalid template ID patterns', () => {
    const invalidPatterns = [
      { value: '', reason: 'empty string' },
      { value: '123template', reason: 'starts with number' },
      { value: '-template', reason: 'starts with hyphen' },
      { value: '_template', reason: 'starts with underscore' },
      { value: 'Template', reason: 'uppercase letters' },
      { value: 'template@email', reason: 'special character @' },
      { value: 'template.email', reason: 'special character .' },
      { value: 'template email', reason: 'contains space' },
      { value: 'template/email', reason: 'special character /' },
      { value: 'UPPERCASE', reason: 'all uppercase' },
      { value: 'camelCase', reason: 'camel case' },
    ]

    it.each(invalidPatterns)('should reject invalid pattern ($reason): $value', ({ value }) => {
      const result = TemplateId.create(value)
      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('immutability', () => {
    it('should not allow modification of value property', () => {
      const result = TemplateId.create('welcome-email')

      if (Result.isOk(result)) {
        const originalValue = result.value.value

        // Attempt to modify (TypeScript should prevent this, but runtime check)
        expect(() => {
          (result.value as { value: string }).value = 'new-value'
        }).toThrow()

        expect(result.value.value).toBe(originalValue)
      }
    })
  })
})
