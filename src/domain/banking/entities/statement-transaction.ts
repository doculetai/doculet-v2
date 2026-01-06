/**
 * StatementTransaction Entity
 *
 * Represents a single transaction within a bank statement.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Money } from '@/domain/shared/value-objects/money'

export type TransactionType = 'credit' | 'debit'

export type TransactionCategory =
  | 'transfer'
  | 'payment'
  | 'withdrawal'
  | 'deposit'
  | 'fee'
  | 'interest'
  | 'salary'
  | 'refund'
  | 'purchase'
  | 'other'

interface CreateTransactionProps {
  date: Date
  amount: Money
  type: TransactionType
  narration: string
  reference?: string
  balance?: Money
  category?: TransactionCategory
}

interface ReconstitutedTransactionProps extends CreateTransactionProps {
  id: string
}

export class StatementTransaction extends Entity<EntityId> {
  private readonly _date: Date
  private readonly _amount: Money
  private readonly _type: TransactionType
  private readonly _narration: string
  private readonly _reference: string | null
  private readonly _balance: Money | null
  private readonly _category: TransactionCategory

  private constructor(
    id: EntityId,
    props: {
      date: Date
      amount: Money
      type: TransactionType
      narration: string
      reference: string | null
      balance: Money | null
      category: TransactionCategory
    }
  ) {
    super(id)
    this._date = props.date
    this._amount = props.amount
    this._type = props.type
    this._narration = props.narration
    this._reference = props.reference
    this._balance = props.balance
    this._category = props.category
  }

  // Getters
  get date(): Date { return this._date }
  get amount(): Money { return this._amount }
  get type(): TransactionType { return this._type }
  get narration(): string { return this._narration }
  get reference(): string | null { return this._reference }
  get balance(): Money | null { return this._balance }
  get category(): TransactionCategory { return this._category }

  get isCredit(): boolean { return this._type === 'credit' }
  get isDebit(): boolean { return this._type === 'debit' }

  get signedAmount(): number {
    return this._type === 'credit'
      ? this._amount.amount
      : -this._amount.amount
  }

  // Factory methods
  static create(props: CreateTransactionProps): StatementTransaction {
    return new StatementTransaction(EntityId.generate(), {
      date: props.date,
      amount: props.amount,
      type: props.type,
      narration: props.narration,
      reference: props.reference ?? null,
      balance: props.balance ?? null,
      category: props.category ?? StatementTransaction.categorizeFromNarration(props.narration),
    })
  }

  static reconstitute(props: ReconstitutedTransactionProps): StatementTransaction {
    return new StatementTransaction(EntityId.fromString(props.id), {
      date: props.date,
      amount: props.amount,
      type: props.type,
      narration: props.narration,
      reference: props.reference ?? null,
      balance: props.balance ?? null,
      category: props.category ?? 'other',
    })
  }

  /**
   * Auto-categorize transaction from narration
   */
  private static categorizeFromNarration(narration: string): TransactionCategory {
    const lower = narration.toLowerCase()

    if (lower.includes('salary') || lower.includes('payroll')) return 'salary'
    if (lower.includes('transfer') || lower.includes('trf')) return 'transfer'
    if (lower.includes('fee') || lower.includes('charge')) return 'fee'
    if (lower.includes('interest')) return 'interest'
    if (lower.includes('refund') || lower.includes('reversal')) return 'refund'
    if (lower.includes('withdrawal') || lower.includes('atm')) return 'withdrawal'
    if (lower.includes('deposit') || lower.includes('cash')) return 'deposit'
    if (lower.includes('pos') || lower.includes('purchase')) return 'purchase'
    if (lower.includes('payment') || lower.includes('bill')) return 'payment'

    return 'other'
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      date: this._date.toISOString(),
      amount: this._amount.toJSON(),
      type: this._type,
      narration: this._narration,
      reference: this._reference,
      balance: this._balance?.toJSON() ?? null,
      category: this._category,
      signedAmount: this.signedAmount,
    }
  }
}
