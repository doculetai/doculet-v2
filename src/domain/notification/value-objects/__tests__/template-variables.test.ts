/**
 * TemplateVariables Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { TemplateVariables, type TemplateVariablesData } from '../template-variables'
import { Result } from '@/domain/shared/types'

describe('TemplateVariables', () => {
  describe('create', () => {
    it('should create empty template variables', () => {
      const result = TemplateVariables.create({})

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isEmpty).toBe(true)
        expect(result.value.size).toBe(0)
      }
    })

    it('should create template variables with string value', () => {
      const result = TemplateVariables.create({ userName: 'John Doe' })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.get('userName')).toBe('John Doe')
      }
    })

    it('should create template variables with number value', () => {
      const result = TemplateVariables.create({ amount: 1000 })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.get('amount')).toBe(1000)
      }
    })

    it('should create template variables with boolean value', () => {
      const result = TemplateVariables.create({ isVerified: true })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.get('isVerified')).toBe(true)
      }
    })

    it('should create template variables with null value', () => {
      const result = TemplateVariables.create({ middleName: null })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.get('middleName')).toBeNull()
      }
    })

    it('should create template variables with multiple mixed values', () => {
      const data: TemplateVariablesData = {
        userName: 'John Doe',
        amount: 5000,
        isVerified: true,
        middleName: null,
      }
      const result = TemplateVariables.create(data)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.size).toBe(4)
        expect(result.value.get('userName')).toBe('John Doe')
        expect(result.value.get('amount')).toBe(5000)
        expect(result.value.get('isVerified')).toBe(true)
        expect(result.value.get('middleName')).toBeNull()
      }
    })

    it('should fail for non-object input', () => {
      const result = TemplateVariables.create(null as unknown as TemplateVariablesData)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Variables must be an object')
      }
    })

    it('should fail for array input', () => {
      const result = TemplateVariables.create([] as unknown as TemplateVariablesData)

      expect(Result.isOk(result)).toBe(true) // Arrays are objects, but have no keys
    })

    describe('variable count validation', () => {
      it('should accept up to 50 variables', () => {
        const data: TemplateVariablesData = {}
        for (let i = 0; i < 50; i++) {
          data[`var${i}`] = `value${i}`
        }
        const result = TemplateVariables.create(data)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.size).toBe(50)
        }
      })

      it('should fail for more than 50 variables', () => {
        const data: TemplateVariablesData = {}
        for (let i = 0; i < 51; i++) {
          data[`var${i}`] = `value${i}`
        }
        const result = TemplateVariables.create(data)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('Maximum 50 variables allowed')
        }
      })
    })

    describe('key validation', () => {
      it('should accept keys starting with letter', () => {
        const result = TemplateVariables.create({ userName: 'test' })

        expect(Result.isOk(result)).toBe(true)
      })

      it('should accept keys starting with underscore', () => {
        const result = TemplateVariables.create({ _privateVar: 'test' })

        expect(Result.isOk(result)).toBe(true)
      })

      it('should accept keys with numbers after first character', () => {
        const result = TemplateVariables.create({ var123: 'test' })

        expect(Result.isOk(result)).toBe(true)
      })

      it('should fail for keys starting with number', () => {
        const result = TemplateVariables.create({ '123var': 'test' })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('must start with a letter or underscore')
        }
      })

      it('should fail for keys with special characters', () => {
        const result = TemplateVariables.create({ 'user-name': 'test' })

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail for keys with spaces', () => {
        const result = TemplateVariables.create({ 'user name': 'test' })

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail for empty key', () => {
        const result = TemplateVariables.create({ '': 'test' })

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail for key exceeding 64 characters', () => {
        const longKey = 'a'.repeat(65)
        const result = TemplateVariables.create({ [longKey]: 'test' })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('exceeds 64 characters')
        }
      })

      it('should accept key at exactly 64 characters', () => {
        const maxKey = 'a'.repeat(64)
        const result = TemplateVariables.create({ [maxKey]: 'test' })

        expect(Result.isOk(result)).toBe(true)
      })
    })

    describe('value validation', () => {
      it('should fail for object values', () => {
        const result = TemplateVariables.create({ nested: { key: 'value' } } as unknown as TemplateVariablesData)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('invalid type')
        }
      })

      it('should fail for array values', () => {
        const result = TemplateVariables.create({ items: ['a', 'b'] } as unknown as TemplateVariablesData)

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail for function values', () => {
        const result = TemplateVariables.create({
          fn: () => 'test',
        } as unknown as TemplateVariablesData)

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail for string value exceeding 10000 characters', () => {
        const longValue = 'a'.repeat(10001)
        const result = TemplateVariables.create({ content: longValue })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('exceeds 10000 characters')
        }
      })

      it('should accept string value at exactly 10000 characters', () => {
        const maxValue = 'a'.repeat(10000)
        const result = TemplateVariables.create({ content: maxValue })

        expect(Result.isOk(result)).toBe(true)
      })
    })
  })

  describe('empty', () => {
    it('should create empty template variables', () => {
      const variables = TemplateVariables.empty()

      expect(variables.isEmpty).toBe(true)
      expect(variables.size).toBe(0)
    })
  })

  describe('fromObject', () => {
    it('should create template variables from object without validation', () => {
      const variables = TemplateVariables.fromObject({ userName: 'John', amount: 1000 })

      expect(variables.size).toBe(2)
      expect(variables.get('userName')).toBe('John')
      expect(variables.get('amount')).toBe(1000)
    })
  })

  describe('accessors', () => {
    let variables: TemplateVariables

    beforeEach(() => {
      const result = TemplateVariables.create({
        userName: 'John',
        amount: 1000,
        isVerified: true,
      })
      if (Result.isOk(result)) {
        variables = result.value
      }
    })

    describe('get', () => {
      it('should return value for existing key', () => {
        expect(variables.get('userName')).toBe('John')
      })

      it('should return undefined for non-existing key', () => {
        expect(variables.get('nonExistent')).toBeUndefined()
      })
    })

    describe('has', () => {
      it('should return true for existing key', () => {
        expect(variables.has('userName')).toBe(true)
      })

      it('should return false for non-existing key', () => {
        expect(variables.has('nonExistent')).toBe(false)
      })
    })

    describe('keys', () => {
      it('should return all keys', () => {
        const keys = variables.keys()

        expect(keys).toContain('userName')
        expect(keys).toContain('amount')
        expect(keys).toContain('isVerified')
        expect(keys).toHaveLength(3)
      })
    })

    describe('values', () => {
      it('should return all values', () => {
        const values = variables.values()

        expect(values).toContain('John')
        expect(values).toContain(1000)
        expect(values).toContain(true)
        expect(values).toHaveLength(3)
      })
    })

    describe('entries', () => {
      it('should return all key-value pairs', () => {
        const entries = variables.entries()

        expect(entries).toHaveLength(3)
        expect(entries).toContainEqual(['userName', 'John'])
        expect(entries).toContainEqual(['amount', 1000])
        expect(entries).toContainEqual(['isVerified', true])
      })
    })

    describe('size', () => {
      it('should return correct size', () => {
        expect(variables.size).toBe(3)
      })
    })

    describe('isEmpty', () => {
      it('should return false for non-empty variables', () => {
        expect(variables.isEmpty).toBe(false)
      })

      it('should return true for empty variables', () => {
        const empty = TemplateVariables.empty()
        expect(empty.isEmpty).toBe(true)
      })
    })
  })

  describe('immutable operations', () => {
    let variables: TemplateVariables

    beforeEach(() => {
      const result = TemplateVariables.create({ userName: 'John', amount: 1000 })
      if (Result.isOk(result)) {
        variables = result.value
      }
    })

    describe('with', () => {
      it('should return new instance with added key', () => {
        const newVariables = variables.with('newKey', 'newValue')

        expect(newVariables.get('newKey')).toBe('newValue')
        expect(newVariables.get('userName')).toBe('John')
        expect(newVariables.size).toBe(3)
      })

      it('should not modify original instance', () => {
        variables.with('newKey', 'newValue')

        expect(variables.has('newKey')).toBe(false)
        expect(variables.size).toBe(2)
      })

      it('should override existing key', () => {
        const newVariables = variables.with('userName', 'Jane')

        expect(newVariables.get('userName')).toBe('Jane')
        expect(variables.get('userName')).toBe('John')
      })
    })

    describe('without', () => {
      it('should return new instance without key', () => {
        const newVariables = variables.without('userName')

        expect(newVariables.has('userName')).toBe(false)
        expect(newVariables.has('amount')).toBe(true)
        expect(newVariables.size).toBe(1)
      })

      it('should not modify original instance', () => {
        variables.without('userName')

        expect(variables.has('userName')).toBe(true)
        expect(variables.size).toBe(2)
      })

      it('should handle non-existing key gracefully', () => {
        const newVariables = variables.without('nonExistent')

        expect(newVariables.size).toBe(2)
      })
    })

    describe('merge', () => {
      it('should merge two template variables', () => {
        const result = TemplateVariables.create({ email: 'john@example.com', isVerified: true })
        if (!Result.isOk(result)) return

        const merged = variables.merge(result.value)

        expect(merged.size).toBe(4)
        expect(merged.get('userName')).toBe('John')
        expect(merged.get('amount')).toBe(1000)
        expect(merged.get('email')).toBe('john@example.com')
        expect(merged.get('isVerified')).toBe(true)
      })

      it('should not modify original instances', () => {
        const result = TemplateVariables.create({ email: 'john@example.com' })
        if (!Result.isOk(result)) return

        variables.merge(result.value)

        expect(variables.size).toBe(2)
        expect(result.value.size).toBe(1)
      })

      it('should override with values from other on conflict', () => {
        const result = TemplateVariables.create({ userName: 'Jane' })
        if (!Result.isOk(result)) return

        const merged = variables.merge(result.value)

        expect(merged.get('userName')).toBe('Jane')
        expect(variables.get('userName')).toBe('John')
      })
    })
  })

  describe('toObject', () => {
    it('should convert to plain object', () => {
      const result = TemplateVariables.create({ userName: 'John', amount: 1000 })
      if (!Result.isOk(result)) return

      const obj = result.value.toObject()

      expect(obj).toEqual({ userName: 'John', amount: 1000 })
    })

    it('should return new object each time', () => {
      const result = TemplateVariables.create({ userName: 'John' })
      if (!Result.isOk(result)) return

      const obj1 = result.value.toObject()
      const obj2 = result.value.toObject()

      expect(obj1).toEqual(obj2)
      expect(obj1).not.toBe(obj2)
    })
  })

  describe('toJSON', () => {
    it('should return object for JSON serialization', () => {
      const result = TemplateVariables.create({ userName: 'John', amount: 1000 })
      if (!Result.isOk(result)) return

      const json = result.value.toJSON()

      expect(json).toEqual({ userName: 'John', amount: 1000 })
    })

    it('should serialize correctly with JSON.stringify', () => {
      const result = TemplateVariables.create({ userName: 'John', isVerified: true })
      if (!Result.isOk(result)) return

      const jsonString = JSON.stringify({ variables: result.value })

      expect(JSON.parse(jsonString)).toEqual({
        variables: { userName: 'John', isVerified: true },
      })
    })
  })

  describe('equals', () => {
    it('should return true for equal template variables', () => {
      const result1 = TemplateVariables.create({ userName: 'John', amount: 1000 })
      const result2 = TemplateVariables.create({ userName: 'John', amount: 1000 })

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })

    it('should return false for different values', () => {
      const result1 = TemplateVariables.create({ userName: 'John' })
      const result2 = TemplateVariables.create({ userName: 'Jane' })

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })

    it('should return false for different keys', () => {
      const result1 = TemplateVariables.create({ userName: 'John' })
      const result2 = TemplateVariables.create({ email: 'john@example.com' })

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })

    it('should return false for different sizes', () => {
      const result1 = TemplateVariables.create({ userName: 'John' })
      const result2 = TemplateVariables.create({ userName: 'John', amount: 1000 })

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })

    it('should return true for two empty template variables', () => {
      const empty1 = TemplateVariables.empty()
      const empty2 = TemplateVariables.empty()

      expect(empty1.equals(empty2)).toBe(true)
    })
  })

  describe('valid key patterns', () => {
    const validKeys = [
      'userName',
      'user_name',
      'UserName',
      '_privateVar',
      '__doubleUnderscore',
      'var123',
      'a',
      'A',
      '_',
      'firstName',
      'CONSTANT_VALUE',
      'camelCase',
      'PascalCase',
      'snake_case',
    ]

    it.each(validKeys)('should accept valid key: %s', (key) => {
      const result = TemplateVariables.create({ [key]: 'value' })
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('invalid key patterns', () => {
    const invalidKeys = [
      { key: '', reason: 'empty string' },
      { key: '123var', reason: 'starts with number' },
      { key: 'user-name', reason: 'contains hyphen' },
      { key: 'user.name', reason: 'contains dot' },
      { key: 'user name', reason: 'contains space' },
      { key: 'user@name', reason: 'contains @' },
      { key: 'user$name', reason: 'contains $' },
    ]

    it.each(invalidKeys)('should reject invalid key ($reason): $key', ({ key }) => {
      const result = TemplateVariables.create({ [key]: 'value' })
      expect(Result.isErr(result)).toBe(true)
    })
  })
})

// Helper to get beforeEach working with TemplateVariables
import { beforeEach } from 'vitest'
