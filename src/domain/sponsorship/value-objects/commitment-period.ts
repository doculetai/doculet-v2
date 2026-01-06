/**
 * CommitmentPeriod Value Object
 *
 * Defines the period over which a sponsor commits to providing funds.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const COMMITMENT_PERIODS = [
  'one_time',      // Single payment
  'per_semester',  // Per semester (2x per year)
  'per_year',      // Annual payment
  'per_month',     // Monthly payment
  'total',         // Total for entire program duration
] as const

export type CommitmentPeriodType = (typeof COMMITMENT_PERIODS)[number]

interface PeriodMetadata {
  readonly label: string
  readonly description: string
  readonly multiplierPerYear: number // How many times per year
}

const PERIOD_METADATA: Record<CommitmentPeriodType, PeriodMetadata> = {
  one_time: {
    label: 'One-time',
    description: 'Single payment',
    multiplierPerYear: 1,
  },
  per_semester: {
    label: 'Per Semester',
    description: 'Twice per academic year',
    multiplierPerYear: 2,
  },
  per_year: {
    label: 'Per Year',
    description: 'Once per academic year',
    multiplierPerYear: 1,
  },
  per_month: {
    label: 'Per Month',
    description: 'Monthly contribution',
    multiplierPerYear: 12,
  },
  total: {
    label: 'Total',
    description: 'Total for entire program',
    multiplierPerYear: 0, // Special case - not recurring
  },
}

export class CommitmentPeriod {
  private readonly _value: CommitmentPeriodType

  private constructor(value: CommitmentPeriodType) {
    this._value = value
  }

  get value(): CommitmentPeriodType {
    return this._value
  }

  get metadata(): PeriodMetadata {
    return PERIOD_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get multiplierPerYear(): number {
    return this.metadata.multiplierPerYear
  }

  get isRecurring(): boolean {
    return this._value !== 'one_time' && this._value !== 'total'
  }

  /**
   * Calculate annual amount from a periodic amount
   */
  calculateAnnualAmount(periodAmount: number): number {
    if (this._value === 'total' || this._value === 'one_time') {
      return periodAmount // Not annualized
    }
    return periodAmount * this.multiplierPerYear
  }

  static create(value: string): Result<CommitmentPeriod, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Period is required', 'period'))
    }

    const normalized = value.toLowerCase().trim() as CommitmentPeriodType

    if (!COMMITMENT_PERIODS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid period: ${value}. Valid values: ${COMMITMENT_PERIODS.join(', ')}`,
          'period'
        )
      )
    }

    return Result.ok(new CommitmentPeriod(normalized))
  }

  // Factory methods
  static oneTime(): CommitmentPeriod {
    return new CommitmentPeriod('one_time')
  }

  static perSemester(): CommitmentPeriod {
    return new CommitmentPeriod('per_semester')
  }

  static perYear(): CommitmentPeriod {
    return new CommitmentPeriod('per_year')
  }

  static perMonth(): CommitmentPeriod {
    return new CommitmentPeriod('per_month')
  }

  static total(): CommitmentPeriod {
    return new CommitmentPeriod('total')
  }

  equals(other: CommitmentPeriod): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
