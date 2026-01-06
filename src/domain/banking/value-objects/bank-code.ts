/**
 * BankCode Value Object
 *
 * Nigerian bank code (CBN bank code).
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

// Common Nigerian bank codes
const NIGERIAN_BANKS: Record<string, string> = {
  '044': 'Access Bank',
  '023': 'Citibank',
  '050': 'EcoBank',
  '070': 'Fidelity Bank',
  '011': 'First Bank',
  '214': 'First City Monument Bank',
  '058': 'Guaranty Trust Bank',
  '030': 'Heritage Bank',
  '301': 'Jaiz Bank',
  '082': 'Keystone Bank',
  '076': 'Polaris Bank',
  '101': 'Providus Bank',
  '221': 'Stanbic IBTC',
  '068': 'Standard Chartered',
  '232': 'Sterling Bank',
  '100': 'Suntrust Bank',
  '032': 'Union Bank',
  '033': 'United Bank for Africa',
  '215': 'Unity Bank',
  '035': 'Wema Bank',
  '057': 'Zenith Bank',
}

export class BankCode {
  private readonly _value: string
  private readonly _bankName: string | null

  private constructor(value: string, bankName: string | null) {
    this._value = value
    this._bankName = bankName
  }

  get value(): string {
    return this._value
  }

  get bankName(): string | null {
    return this._bankName
  }

  get isKnownBank(): boolean {
    return this._bankName !== null
  }

  static create(value: string): Result<BankCode, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Bank code is required', 'bankCode'))
    }

    const normalized = value.trim()

    // Bank codes are typically 3 digits
    if (!/^\d{3}$/.test(normalized)) {
      return Result.fail(new ValidationError('Bank code must be 3 digits', 'bankCode'))
    }

    const bankName = NIGERIAN_BANKS[normalized] ?? null

    return Result.ok(new BankCode(normalized, bankName))
  }

  static fromString(value: string): BankCode {
    const result = BankCode.create(value)
    if (!Result.isOk(result)) {
      throw new Error(result.error.message)
    }
    return result.value
  }

  equals(other: BankCode): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { code: string; bankName: string | null } {
    return {
      code: this._value,
      bankName: this._bankName,
    }
  }
}
