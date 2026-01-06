/**
 * PaymentReference Value Object Tests
 *
 * Comprehensive tests for the PaymentReference value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid references
 * - Provider detection works correctly
 * - Generation methods work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { PaymentReference } from '../payment-reference'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('PaymentReference', () => {
  describe('create factory method', () => {
    it('should create valid payment reference', () => {
      const result = PaymentReference.create('ps_1234567890')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('ps_1234567890')
        expect(result.value.provider).toBe('paystack')
      }
    })

    it('should detect Paystack provider', () => {
      const result = PaymentReference.create('ps_abc123')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isPaystack).toBe(true)
      }
    })

    it('should detect manual provider', () => {
      const result = PaymentReference.create('manual_admin_123456')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isManual).toBe(true)
        expect(result.value.provider).toBe('manual')
      }
    })

    it('should detect system provider', () => {
      const result = PaymentReference.create('sys_bonus_123456')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isSystem).toBe(true)
        expect(result.value.provider).toBe('system')
      }
    })

    it('should trim whitespace', () => {
      const result = PaymentReference.create('  ps_1234567890  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('ps_1234567890')
      }
    })

    it('should reject reference that is too short', () => {
      const result = PaymentReference.create('ps_12')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = PaymentReference.create('')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('generate methods', () => {
    it('should generate Paystack reference', () => {
      const ref = PaymentReference.generatePaystack()

      expect(ref.isPaystack).toBe(true)
      expect(ref.value).toMatch(/^ps_/)
    })

    it('should generate unique references', () => {
      const ref1 = PaymentReference.generate()
      const ref2 = PaymentReference.generate()

      expect(ref1.value).not.toBe(ref2.value)
    })

    it('should generate manual reference', () => {
      const ref = PaymentReference.generateManual('admin-123')

      expect(ref.isManual).toBe(true)
      expect(ref.value).toMatch(/^manual_/)
    })

    it('should generate system reference', () => {
      const ref = PaymentReference.generateSystem('bonus')

      expect(ref.isSystem).toBe(true)
      expect(ref.value).toMatch(/^sys_/)
    })
  })

  describe('isValidPaystackFormat', () => {
    it('should validate Paystack format', () => {
      expect(PaymentReference.isValidPaystackFormat('ps_1234567890')).toBe(true)
      expect(PaymentReference.isValidPaystackFormat('ref_abc123')).toBe(true)
    })

    it('should reject invalid formats', () => {
      expect(PaymentReference.isValidPaystackFormat('ps_')).toBe(false)
      expect(PaymentReference.isValidPaystackFormat('')).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another reference with same value', () => {
      const ref1 = PaymentReference.create('ps_1234567890').value
      const ref2 = PaymentReference.create('ps_1234567890').value

      expect(ref1.equals(ref2)).toBe(true)
    })

    it('should not be equal to different reference', () => {
      const ref1 = PaymentReference.create('ps_1234567890').value
      const ref2 = PaymentReference.create('ps_0987654321').value

      expect(ref1.equals(ref2)).toBe(false)
    })
  })

  describe('toJSON', () => {
    it('should return correct JSON structure', () => {
      const ref = PaymentReference.create('ps_1234567890').value
      const json = ref.toJSON()

      expect(json).toHaveProperty('value')
      expect(json).toHaveProperty('provider')
      expect(json.value).toBe('ps_1234567890')
      expect(json.provider).toBe('paystack')
    })
  })
})

