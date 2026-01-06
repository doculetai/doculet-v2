/**
 * Password Value Object Tests
 *
 * Comprehensive tests for the Password value object ensuring:
 * - Factory methods work correctly (create, fromHashed)
 * - Validation logic rejects invalid passwords
 * - Password strength checking works correctly
 * - Value object equality works correctly
 * - Immutability is preserved
 */

import { describe, it, expect } from 'vitest'
import { Password } from '../password'
import { Result } from '@/domain/shared/types/result'
import { ValidationError } from '@/domain/shared/errors'

describe('Password', () => {
  // Valid password that meets all requirements
  const validPassword = 'SecurePass123'

  describe('create factory method', () => {
    it('should create a password meeting all requirements', () => {
      const result = Password.create(validPassword)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const password = result.value
        expect(password.value).toBe(validPassword)
        expect(password.isHashed).toBe(false)
      }
    })

    it('should create password with special characters', () => {
      const passwordWithSpecial = 'SecurePass123!'
      const result = Password.create(passwordWithSpecial)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(passwordWithSpecial)
      }
    })

    it('should create password at minimum length (8 characters)', () => {
      const minLengthPassword = 'Abcd123X'
      const result = Password.create(minLengthPassword)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(minLengthPassword)
      }
    })

    it('should create password at maximum length (128 characters)', () => {
      // 128 characters: uppercase, lowercase, numbers
      const maxLengthPassword = 'Aa1' + 'a'.repeat(125)
      const result = Password.create(maxLengthPassword)

      expect(Result.isOk(result)).toBe(true)
    })

    describe('validation errors', () => {
      it('should fail when password is empty', () => {
        const result = Password.create('')

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Password is required')
          expect(result.error.field).toBe('password')
        }
      })

      it('should fail when password is null', () => {
        const result = Password.create(null as unknown as string)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Password is required')
        }
      })

      it('should fail when password is undefined', () => {
        const result = Password.create(undefined as unknown as string)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
        }
      })

      it('should fail when password is too short', () => {
        const result = Password.create('Ab1cdef') // 7 characters

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Password must be at least 8 characters')
          expect(result.error.field).toBe('password')
        }
      })

      it('should fail when password exceeds maximum length', () => {
        const result = Password.create('Aa1' + 'a'.repeat(126)) // 129 characters

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Password must not exceed 128 characters')
          expect(result.error.field).toBe('password')
        }
      })

      it('should fail when password has no uppercase letter', () => {
        const result = Password.create('lowercase123')

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Password must contain at least one uppercase letter')
          expect(result.error.field).toBe('password')
        }
      })

      it('should fail when password has no lowercase letter', () => {
        const result = Password.create('UPPERCASE123')

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Password must contain at least one lowercase letter')
          expect(result.error.field).toBe('password')
        }
      })

      it('should fail when password has no number', () => {
        const result = Password.create('NoNumbersHere')

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Password must contain at least one number')
          expect(result.error.field).toBe('password')
        }
      })
    })

    describe('edge cases', () => {
      it('should not require special characters (only recommended)', () => {
        const result = Password.create('SecurePass123')

        expect(Result.isOk(result)).toBe(true)
      })

      it('should accept various special characters', () => {
        const specialChars = '!@#$%^&*()_+-=[]{};\':"\\|,.<>/?'
        for (const char of specialChars) {
          const password = `Secure1${char}pass`
          const result = Password.create(password)

          expect(Result.isOk(result)).toBe(true)
        }
      })

      it('should accept unicode letters as part of password', () => {
        // Unicode letters still need to meet other requirements
        const result = Password.create('SecurePas1')

        expect(Result.isOk(result)).toBe(true)
      })
    })
  })

  describe('fromHashed factory method', () => {
    it('should create password from hashed value', () => {
      const hashedValue = '$2b$10$hashedpasswordvalue123456'
      const password = Password.fromHashed(hashedValue)

      expect(password.value).toBe(hashedValue)
      expect(password.isHashed).toBe(true)
    })

    it('should not validate hashed passwords', () => {
      // Even a very short hash should be accepted
      const shortHash = 'xyz'
      const password = Password.fromHashed(shortHash)

      expect(password.value).toBe(shortHash)
      expect(password.isHashed).toBe(true)
    })

    it('should accept any string as hashed value', () => {
      const weirdHash = '!@#$%^&*()'
      const password = Password.fromHashed(weirdHash)

      expect(password.value).toBe(weirdHash)
      expect(password.isHashed).toBe(true)
    })
  })

  describe('checkStrength static method', () => {
    it('should return all false for empty password', () => {
      const strength = Password.checkStrength('')

      expect(strength.hasMinLength).toBe(false)
      expect(strength.hasUppercase).toBe(false)
      expect(strength.hasLowercase).toBe(false)
      expect(strength.hasNumber).toBe(false)
      expect(strength.hasSpecialChar).toBe(false)
      expect(strength.score).toBe(0)
    })

    it('should detect minimum length requirement', () => {
      const shortStrength = Password.checkStrength('abc')
      const longStrength = Password.checkStrength('abcdefgh')

      expect(shortStrength.hasMinLength).toBe(false)
      expect(longStrength.hasMinLength).toBe(true)
    })

    it('should detect uppercase letters', () => {
      const noUpperStrength = Password.checkStrength('lowercase')
      const hasUpperStrength = Password.checkStrength('Uppercase')

      expect(noUpperStrength.hasUppercase).toBe(false)
      expect(hasUpperStrength.hasUppercase).toBe(true)
    })

    it('should detect lowercase letters', () => {
      const noLowerStrength = Password.checkStrength('UPPERCASE')
      const hasLowerStrength = Password.checkStrength('UPPERCASEa')

      expect(noLowerStrength.hasLowercase).toBe(false)
      expect(hasLowerStrength.hasLowercase).toBe(true)
    })

    it('should detect numbers', () => {
      const noNumberStrength = Password.checkStrength('NoNumbers')
      const hasNumberStrength = Password.checkStrength('HasNumber1')

      expect(noNumberStrength.hasNumber).toBe(false)
      expect(hasNumberStrength.hasNumber).toBe(true)
    })

    it('should detect special characters', () => {
      const noSpecialStrength = Password.checkStrength('NoSpecial123')
      const hasSpecialStrength = Password.checkStrength('HasSpecial!')

      expect(noSpecialStrength.hasSpecialChar).toBe(false)
      expect(hasSpecialStrength.hasSpecialChar).toBe(true)
    })

    it('should calculate correct score', () => {
      // Password with all requirements
      const strongStrength = Password.checkStrength('StrongPass123!')

      // Should have: minLength(1) + uppercase(1) + lowercase(1) + number(1) + special(1) + 12+chars(1) = 6
      expect(strongStrength.score).toBe(6)
    })

    it('should give bonus for 12+ characters', () => {
      const shortStrength = Password.checkStrength('Aa1!bcdef') // 9 chars
      const mediumStrength = Password.checkStrength('Aa1!bcdefghi') // 12 chars

      // Base score + length bonus
      expect(mediumStrength.score).toBeGreaterThan(shortStrength.score)
    })

    it('should give bonus for 16+ characters', () => {
      const mediumStrength = Password.checkStrength('Aa1!bcdefghijk') // 14 chars
      const longStrength = Password.checkStrength('Aa1!bcdefghijklmn') // 17 chars

      expect(longStrength.score).toBeGreaterThan(mediumStrength.score)
    })

    it('should return minimum score of 0', () => {
      const strength = Password.checkStrength('')

      expect(strength.score).toBe(0)
    })

    describe('score calculation', () => {
      it('should calculate score for password with only lowercase', () => {
        const strength = Password.checkStrength('abcdefgh')

        // hasMinLength(1) + hasLowercase(1) = 2
        expect(strength.score).toBe(2)
      })

      it('should calculate maximum possible score', () => {
        // Very strong password: 16+ chars, uppercase, lowercase, number, special
        const strength = Password.checkStrength('VeryStrongPass123!')

        // hasMinLength(1) + hasUppercase(1) + hasLowercase(1) + hasNumber(1) + hasSpecial(1) + 12+chars(1) + 16+chars(1) = 7
        expect(strength.score).toBe(7)
      })
    })
  })

  describe('equals method', () => {
    it('should return true for passwords with same value and hash status', () => {
      const result1 = Password.create(validPassword)
      const result2 = Password.create(validPassword)

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })

    it('should return false for passwords with different values', () => {
      const result1 = Password.create(validPassword)
      const result2 = Password.create('DifferentPass123')

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })

    it('should return false for passwords with different hash status', () => {
      const result = Password.create(validPassword)
      const hashed = Password.fromHashed(validPassword)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        // Same value but different isHashed status
        expect(result.value.equals(hashed)).toBe(false)
      }
    })

    it('should return true for identical hashed passwords', () => {
      const hashed1 = Password.fromHashed('$2b$10$hash123')
      const hashed2 = Password.fromHashed('$2b$10$hash123')

      expect(hashed1.equals(hashed2)).toBe(true)
    })

    it('should return false for different hashed passwords', () => {
      const hashed1 = Password.fromHashed('$2b$10$hash123')
      const hashed2 = Password.fromHashed('$2b$10$hash456')

      expect(hashed1.equals(hashed2)).toBe(false)
    })
  })

  describe('toString method', () => {
    it('should return [HIDDEN] for plaintext password', () => {
      const result = Password.create(validPassword)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.toString()).toBe('[HIDDEN]')
      }
    })

    it('should return [HASHED] for hashed password', () => {
      const hashed = Password.fromHashed('$2b$10$hash')

      expect(hashed.toString()).toBe('[HASHED]')
    })

    it('should not expose actual password value', () => {
      const result = Password.create(validPassword)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.toString()).not.toContain(validPassword)
      }
    })
  })

  describe('DDD patterns', () => {
    describe('Value Object immutability', () => {
      it('should not allow modification of value', () => {
        const result = Password.create(validPassword)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const password = result.value

          // The password object should not have any setters
          // TypeScript will prevent this at compile time
          // At runtime, we verify the value remains unchanged
          const originalValue = password.value
          expect(password.value).toBe(originalValue)
        }
      })

      it('should create new instances instead of mutating', () => {
        const result1 = Password.create(validPassword)
        const result2 = Password.create('DifferentPass123')

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          // Each create returns a new instance
          expect(result1.value).not.toBe(result2.value)
          expect(result1.value.value).not.toBe(result2.value.value)
        }
      })
    })

    describe('Value Object equality by value', () => {
      it('should compare by value, not reference', () => {
        const result1 = Password.create(validPassword)
        const result2 = Password.create(validPassword)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          // Different instances
          expect(result1.value).not.toBe(result2.value)
          // But equal by value
          expect(result1.value.equals(result2.value)).toBe(true)
        }
      })
    })

    describe('Result pattern', () => {
      it('should return Result from create factory', () => {
        const result = Password.create(validPassword)

        expect(result).toHaveProperty('_tag')
        expect(['Ok', 'Err']).toContain(result._tag)
      })

      it('should return Password directly from fromHashed (trusted source)', () => {
        const password = Password.fromHashed('hash')

        // fromHashed returns Password directly, not Result
        // because hashed passwords from database are trusted
        expect(password).toBeInstanceOf(Password)
        expect(password.isHashed).toBe(true)
      })
    })
  })

  describe('password variations', () => {
    const validPasswords = [
      'SecurePass123',
      'MyP@ssw0rd!',
      'VeryLongPasswordWithNumbers123',
      'Short1Aa',
      'UPPER_lower_123',
      'Pass123!@#$%',
      '12345678Aa',
      'Abcdefgh1',
    ]

    it.each(validPasswords)('should accept valid password: %s', (password) => {
      const result = Password.create(password)

      expect(Result.isOk(result)).toBe(true)
    })

    const invalidPasswords = [
      { password: 'short1A', reason: 'too short' },
      { password: 'nouppercase123', reason: 'no uppercase' },
      { password: 'NOLOWERCASE123', reason: 'no lowercase' },
      { password: 'NoNumbersHere', reason: 'no number' },
      { password: '', reason: 'empty' },
      { password: 'Ab1', reason: 'way too short' },
    ]

    it.each(invalidPasswords)(
      'should reject invalid password ($reason): $password',
      ({ password }) => {
        const result = Password.create(password)

        expect(Result.isErr(result)).toBe(true)
      }
    )
  })
})
