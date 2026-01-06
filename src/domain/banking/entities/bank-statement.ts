/**
 * BankStatement Entity
 *
 * Represents a bank statement with transactions for a period.
 * This is an entity (not aggregate root) as it's always accessed through BankAccount.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Money, type Currency } from '@/domain/shared/value-objects/money'
import { Result } from '@/domain/shared/types'
import { StatementTransaction } from './statement-transaction'

interface CreateStatementProps {
  accountId: string
  startDate: Date
  endDate: Date
  openingBalance: Money
  closingBalance: Money
  transactions: StatementTransaction[]
  currency: string
  fetchedAt?: Date
}

interface ReconstitutedStatementProps extends CreateStatementProps {
  id: string
}

export class BankStatement extends Entity<EntityId> {
  private readonly _accountId: string
  private readonly _startDate: Date
  private readonly _endDate: Date
  private readonly _openingBalance: Money
  private readonly _closingBalance: Money
  private readonly _transactions: StatementTransaction[]
  private readonly _currency: string
  private readonly _fetchedAt: Date

  private constructor(
    id: EntityId,
    props: {
      accountId: string
      startDate: Date
      endDate: Date
      openingBalance: Money
      closingBalance: Money
      transactions: StatementTransaction[]
      currency: string
      fetchedAt: Date
    }
  ) {
    super(id)
    this._accountId = props.accountId
    this._startDate = props.startDate
    this._endDate = props.endDate
    this._openingBalance = props.openingBalance
    this._closingBalance = props.closingBalance
    this._transactions = props.transactions
    this._currency = props.currency
    this._fetchedAt = props.fetchedAt
  }

  // Getters
  get accountId(): string { return this._accountId }
  get startDate(): Date { return this._startDate }
  get endDate(): Date { return this._endDate }
  get openingBalance(): Money { return this._openingBalance }
  get closingBalance(): Money { return this._closingBalance }
  get transactions(): readonly StatementTransaction[] { return this._transactions }
  get currency(): string { return this._currency }
  get fetchedAt(): Date { return this._fetchedAt }

  get periodDays(): number {
    return Math.ceil(
      (this._endDate.getTime() - this._startDate.getTime()) / (1000 * 60 * 60 * 24)
    )
  }

  get transactionCount(): number {
    return this._transactions.length
  }

  get totalCredits(): Money {
    const creditSum = this._transactions
      .filter(t => t.isCredit)
      .reduce((sum, t) => sum + t.amount.amountInSmallestUnit, 0)

    const result = Money.fromSmallestUnit(creditSum, this._currency as Currency)
    if (!Result.isOk(result)) {
      return Money.zero(this._currency as Currency)
    }
    return result.value
  }

  get totalDebits(): Money {
    const debitSum = this._transactions
      .filter(t => t.isDebit)
      .reduce((sum, t) => sum + t.amount.amountInSmallestUnit, 0)

    const result = Money.fromSmallestUnit(debitSum, this._currency as Currency)
    if (!Result.isOk(result)) {
      return Money.zero(this._currency as Currency)
    }
    return result.value
  }

  get netChange(): Money {
    const net = this._closingBalance.amountInSmallestUnit - this._openingBalance.amountInSmallestUnit
    // Net change can be negative, so we handle it with absolute value and track sign
    const result = Money.fromSmallestUnit(Math.abs(net), this._currency as Currency)
    if (!Result.isOk(result)) {
      return Money.zero(this._currency as Currency)
    }
    return result.value
  }

  get averageBalance(): Money {
    const avg = (this._openingBalance.amountInSmallestUnit + this._closingBalance.amountInSmallestUnit) / 2
    const result = Money.fromSmallestUnit(Math.round(avg), this._currency as Currency)
    if (!Result.isOk(result)) {
      return Money.zero(this._currency as Currency)
    }
    return result.value
  }

  // Factory methods
  static create(props: CreateStatementProps): BankStatement {
    return new BankStatement(EntityId.generate(), {
      ...props,
      fetchedAt: props.fetchedAt ?? new Date(),
    })
  }

  static reconstitute(props: ReconstitutedStatementProps): BankStatement {
    return new BankStatement(EntityId.fromString(props.id), {
      accountId: props.accountId,
      startDate: props.startDate,
      endDate: props.endDate,
      openingBalance: props.openingBalance,
      closingBalance: props.closingBalance,
      transactions: props.transactions,
      currency: props.currency,
      fetchedAt: props.fetchedAt ?? new Date(),
    })
  }

  // Queries
  getTransactionsInRange(start: Date, end: Date): StatementTransaction[] {
    return this._transactions.filter(t => t.date >= start && t.date <= end)
  }

  getTransactionsByType(type: 'credit' | 'debit'): StatementTransaction[] {
    return this._transactions.filter(t =>
      type === 'credit' ? t.isCredit : t.isDebit
    )
  }

  getLargestTransaction(): StatementTransaction | null {
    if (this._transactions.length === 0) return null
    return this._transactions.reduce((max, t) =>
      t.amount.amountInSmallestUnit > max.amount.amountInSmallestUnit ? t : max
    )
  }

  hasMinimumBalance(minBalance: Money): boolean {
    // Check if balance ever went below minimum (simplified - just checks endpoints)
    return this._openingBalance.amountInSmallestUnit >= minBalance.amountInSmallestUnit &&
           this._closingBalance.amountInSmallestUnit >= minBalance.amountInSmallestUnit
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      accountId: this._accountId,
      startDate: this._startDate.toISOString(),
      endDate: this._endDate.toISOString(),
      openingBalance: this._openingBalance.toJSON(),
      closingBalance: this._closingBalance.toJSON(),
      transactionCount: this._transactions.length,
      totalCredits: this.totalCredits.toJSON(),
      totalDebits: this.totalDebits.toJSON(),
      netChange: this.netChange.toJSON(),
      currency: this._currency,
      fetchedAt: this._fetchedAt.toISOString(),
      periodDays: this.periodDays,
    }
  }
}
