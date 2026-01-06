/**
 * Subscription ID Value Object
 *
 * Branded type for subscription identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type SubscriptionIdBrand = Brand<string, 'SubscriptionId'>

export class SubscriptionId {
  private readonly _value: SubscriptionIdBrand

  private constructor(value: string) {
    this._value = value as SubscriptionIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<SubscriptionId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('SubscriptionId', 'Invalid UUID format')
      )
    }
    return Result.ok(new SubscriptionId(value))
  }

  static generate(): SubscriptionId {
    return new SubscriptionId(uuidv4())
  }

  equals(other: SubscriptionId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  /**
   * Create SubscriptionId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): SubscriptionId {
    return new SubscriptionId(value)
  }
}
