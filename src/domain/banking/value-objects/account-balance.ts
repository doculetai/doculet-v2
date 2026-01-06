/**
 * AccountBalance Value Object
 *
 * Represents a bank account balance with currency.
 * Uses the shared Money value object internally.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { Money, type Currency } from '@/domain/shared/value-objects/money'

export class AccountBalance {
  private readonly _money: Money
  private readonly _availableBalance: Money | null
  private readonly _ledgerBalance: Money | null
  private readonly _asOf: Date

  private constructor(
    money: Money,
    availableBalance: Money | null,
    ledgerBalance: Money | null,
    asOf: Date
  ) {
    this._money = money
    this._availableBalance = availableBalance
    this._ledgerBalance = ledgerBalance
    this._asOf = asOf
  }

  get amount(): number {
    return this._money.amount
  }

  get amountInSmallestUnit(): number {
    return this._money.amountInSmallestUnit
  }

  get currency(): string {
    return this._money.currency
  }

  get availableBalance(): Money | null {
    return this._availableBalance
  }

  get ledgerBalance(): Money | null {
    return this._ledgerBalance
  }

  get asOf(): Date {
    return this._asOf
  }

  get money(): Money {
    return this._money
  }

  format(): string {
    return this._money.format()
  }

  static create(props: {
    amount: number
    currency: string
    availableBalance?: number
    ledgerBalance?: number
    asOf?: Date
  }): Result<AccountBalance, ValidationError> {
    const moneyResult = Money.fromAmount(props.amount, props.currency as Currency)
    if (!Result.isOk(moneyResult)) {
      return Result.fail(moneyResult.error)
    }

    let availableMoney: Money | null = null
    if (props.availableBalance !== undefined) {
      const availableResult = Money.fromAmount(props.availableBalance, props.currency as Currency)
      if (Result.isOk(availableResult)) {
        availableMoney = availableResult.value
      }
    }

    let ledgerMoney: Money | null = null
    if (props.ledgerBalance !== undefined) {
      const ledgerResult = Money.fromAmount(props.ledgerBalance, props.currency as Currency)
      if (Result.isOk(ledgerResult)) {
        ledgerMoney = ledgerResult.value
      }
    }

    return Result.ok(
      new AccountBalance(
        moneyResult.value,
        availableMoney,
        ledgerMoney,
        props.asOf ?? new Date()
      )
    )
  }

  static zero(currency: string = 'NGN'): AccountBalance {
    const result = AccountBalance.create({ amount: 0, currency })
    if (!Result.isOk(result)) {
      throw new Error('Failed to create zero balance')
    }
    return result.value
  }

  isPositive(): boolean {
    return this._money.amountInSmallestUnit > 0
  }

  isZero(): boolean {
    return this._money.isZero()
  }

  meetsRequirement(required: AccountBalance): boolean {
    if (this._money.currency !== required._money.currency) {
      return false
    }
    return this._money.amountInSmallestUnit >= required._money.amountInSmallestUnit
  }

  toJSON(): {
    amount: number
    currency: string
    formatted: string
    asOf: string
  } {
    return {
      amount: this._money.amount,
      currency: this._money.currency,
      formatted: this.format(),
      asOf: this._asOf.toISOString(),
    }
  }
}
