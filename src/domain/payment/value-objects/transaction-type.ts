/**
 * Transaction Type Value Object
 *
 * Represents the type of credit transaction.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const TRANSACTION_TYPES = [
  'credit',       // Adding credits (purchase, refund, bonus)
  'debit',        // Removing credits (verification charge, fee)
  'reserve',      // Temporary hold on credits
  'release',      // Release of reserved credits
] as const

export type TransactionTypeValue = (typeof TRANSACTION_TYPES)[number]

interface TransactionTypeMetadata {
  label: string
  description: string
  affectsBalance: 'increase' | 'decrease' | 'none'
  affectsAvailable: 'increase' | 'decrease' | 'none'
}

const TYPE_METADATA: Record<TransactionTypeValue, TransactionTypeMetadata> = {
  credit: {
    label: 'Credit',
    description: 'Credits added to wallet',
    affectsBalance: 'increase',
    affectsAvailable: 'increase',
  },
  debit: {
    label: 'Debit',
    description: 'Credits removed from wallet',
    affectsBalance: 'decrease',
    affectsAvailable: 'decrease',
  },
  reserve: {
    label: 'Reserve',
    description: 'Credits temporarily held',
    affectsBalance: 'none',
    affectsAvailable: 'decrease',
  },
  release: {
    label: 'Release',
    description: 'Reserved credits released',
    affectsBalance: 'none',
    affectsAvailable: 'increase',
  },
}

export class TransactionType {
  private readonly _value: TransactionTypeValue

  private constructor(value: TransactionTypeValue) {
    this._value = value
  }

  get value(): TransactionTypeValue {
    return this._value
  }

  get label(): string {
    return TYPE_METADATA[this._value].label
  }

  get description(): string {
    return TYPE_METADATA[this._value].description
  }

  get affectsBalance(): 'increase' | 'decrease' | 'none' {
    return TYPE_METADATA[this._value].affectsBalance
  }

  get affectsAvailable(): 'increase' | 'decrease' | 'none' {
    return TYPE_METADATA[this._value].affectsAvailable
  }

  static create(value: string): Result<TransactionType, ValidationError> {
    if (!TRANSACTION_TYPES.includes(value as TransactionTypeValue)) {
      return Result.fail(
        new ValidationError(
          'TransactionType',
          `Invalid type: ${value}. Must be one of: ${TRANSACTION_TYPES.join(', ')}`
        )
      )
    }
    return Result.ok(new TransactionType(value as TransactionTypeValue))
  }

  // Factory methods
  static credit(): TransactionType {
    return new TransactionType('credit')
  }

  static debit(): TransactionType {
    return new TransactionType('debit')
  }

  static reserve(): TransactionType {
    return new TransactionType('reserve')
  }

  static release(): TransactionType {
    return new TransactionType('release')
  }

  // Queries
  isCredit(): boolean {
    return this._value === 'credit'
  }

  isDebit(): boolean {
    return this._value === 'debit'
  }

  isReserve(): boolean {
    return this._value === 'reserve'
  }

  isRelease(): boolean {
    return this._value === 'release'
  }

  increasesBalance(): boolean {
    return this.affectsBalance === 'increase'
  }

  decreasesBalance(): boolean {
    return this.affectsBalance === 'decrease'
  }

  increasesAvailable(): boolean {
    return this.affectsAvailable === 'increase'
  }

  decreasesAvailable(): boolean {
    return this.affectsAvailable === 'decrease'
  }

  equals(other: TransactionType): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: TransactionTypeValue; label: string } {
    return {
      value: this._value,
      label: this.label,
    }
  }
}
