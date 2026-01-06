/**
 * Payment Reference Value Object
 *
 * Represents a Paystack payment reference.
 * Used to track and verify payments.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export class PaymentReference {
  private readonly _value: string
  private readonly _provider: 'paystack' | 'manual' | 'system'

  private constructor(value: string, provider: 'paystack' | 'manual' | 'system') {
    this._value = value
    this._provider = provider
  }

  get value(): string {
    return this._value
  }

  get provider(): 'paystack' | 'manual' | 'system' {
    return this._provider
  }

  get isPaystack(): boolean {
    return this._provider === 'paystack'
  }

  get isManual(): boolean {
    return this._provider === 'manual'
  }

  get isSystem(): boolean {
    return this._provider === 'system'
  }

  static create(value: string): Result<PaymentReference, ValidationError> {
    if (!value || value.trim().length < 5) {
      return Result.fail(
        new ValidationError('PaymentReference', 'Payment reference must be at least 5 characters')
      )
    }

    // Determine provider from prefix
    const trimmed = value.trim()
    let provider: 'paystack' | 'manual' | 'system' = 'paystack'

    if (trimmed.startsWith('manual_')) {
      provider = 'manual'
    } else if (trimmed.startsWith('sys_')) {
      provider = 'system'
    }

    return Result.ok(new PaymentReference(trimmed, provider))
  }

  /**
   * Generate a new Paystack-style reference.
   */
  static generatePaystack(): PaymentReference {
    const timestamp = Date.now().toString(36)
    const random = Math.random().toString(36).substring(2, 10)
    return new PaymentReference(`ps_${timestamp}_${random}`, 'paystack')
  }

  /**
   * Generate a new payment reference (defaults to Paystack).
   */
  static generate(): PaymentReference {
    return PaymentReference.generatePaystack()
  }

  /**
   * Generate a manual reference (for admin credits).
   */
  static generateManual(adminId: string): PaymentReference {
    const timestamp = Date.now().toString(36)
    const shortId = adminId.substring(0, 8)
    return new PaymentReference(`manual_${shortId}_${timestamp}`, 'manual')
  }

  /**
   * Generate a system reference (for bonuses, promotions).
   */
  static generateSystem(reason: string): PaymentReference {
    const timestamp = Date.now().toString(36)
    const sanitizedReason = reason.replace(/[^a-z0-9]/gi, '').substring(0, 10).toLowerCase()
    return new PaymentReference(`sys_${sanitizedReason}_${timestamp}`, 'system')
  }

  /**
   * Validate a Paystack reference format.
   */
  static isValidPaystackFormat(value: string): boolean {
    // Paystack references are typically alphanumeric with underscores
    return /^[a-zA-Z0-9_-]{10,}$/.test(value)
  }

  equals(other: PaymentReference): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: string; provider: string } {
    return {
      value: this._value,
      provider: this._provider,
    }
  }
}
