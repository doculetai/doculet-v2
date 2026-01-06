/**
 * Funding Requirement Value Object
 *
 * Represents the financial requirements for a university program.
 * Includes tuition, living expenses, and other costs.
 *
 * All amounts are stored in USD cents (smallest unit).
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const FUNDING_PERIODS = ['per_year', 'per_semester', 'total'] as const
export type FundingPeriod = (typeof FUNDING_PERIODS)[number]

interface FundingBreakdown {
  tuition: number
  livingExpenses: number
  healthInsurance: number
  books: number
  transportation: number
  other: number
}

interface CreateFundingRequirementProps {
  tuitionCentsUSD: number
  livingExpensesCentsUSD?: number
  healthInsuranceCentsUSD?: number
  booksCentsUSD?: number
  transportationCentsUSD?: number
  otherCentsUSD?: number
  period: FundingPeriod
  programDurationMonths: number
}

export class FundingRequirement {
  private readonly _tuitionCents: number
  private readonly _livingExpensesCents: number
  private readonly _healthInsuranceCents: number
  private readonly _booksCents: number
  private readonly _transportationCents: number
  private readonly _otherCents: number
  private readonly _period: FundingPeriod
  private readonly _programDurationMonths: number

  private constructor(
    tuitionCents: number,
    livingExpensesCents: number,
    healthInsuranceCents: number,
    booksCents: number,
    transportationCents: number,
    otherCents: number,
    period: FundingPeriod,
    programDurationMonths: number
  ) {
    this._tuitionCents = tuitionCents
    this._livingExpensesCents = livingExpensesCents
    this._healthInsuranceCents = healthInsuranceCents
    this._booksCents = booksCents
    this._transportationCents = transportationCents
    this._otherCents = otherCents
    this._period = period
    this._programDurationMonths = programDurationMonths
  }

  // Getters
  get tuitionCents(): number {
    return this._tuitionCents
  }

  get livingExpensesCents(): number {
    return this._livingExpensesCents
  }

  get healthInsuranceCents(): number {
    return this._healthInsuranceCents
  }

  get booksCents(): number {
    return this._booksCents
  }

  get transportationCents(): number {
    return this._transportationCents
  }

  get otherCents(): number {
    return this._otherCents
  }

  get period(): FundingPeriod {
    return this._period
  }

  get programDurationMonths(): number {
    return this._programDurationMonths
  }

  get totalPerPeriodCents(): number {
    return (
      this._tuitionCents +
      this._livingExpensesCents +
      this._healthInsuranceCents +
      this._booksCents +
      this._transportationCents +
      this._otherCents
    )
  }

  get totalPerPeriodUSD(): number {
    return this.totalPerPeriodCents / 100
  }

  get tuitionUSD(): number {
    return this._tuitionCents / 100
  }

  /**
   * Get total program cost based on duration and period.
   */
  get totalProgramCostCents(): number {
    switch (this._period) {
      case 'total':
        return this.totalPerPeriodCents
      case 'per_year':
        return this.totalPerPeriodCents * Math.ceil(this._programDurationMonths / 12)
      case 'per_semester':
        return this.totalPerPeriodCents * Math.ceil(this._programDurationMonths / 6)
    }
  }

  get totalProgramCostUSD(): number {
    return this.totalProgramCostCents / 100
  }

  /**
   * Get the minimum funding required for first year.
   * US visa requirements typically need proof of first year funding.
   */
  get firstYearRequirementCents(): number {
    switch (this._period) {
      case 'total':
        // For total cost, divide by program years
        const years = Math.max(1, Math.ceil(this._programDurationMonths / 12))
        return Math.ceil(this.totalPerPeriodCents / years)
      case 'per_year':
        return this.totalPerPeriodCents
      case 'per_semester':
        return this.totalPerPeriodCents * 2 // Two semesters per year
    }
  }

  get firstYearRequirementUSD(): number {
    return this.firstYearRequirementCents / 100
  }

  static create(props: CreateFundingRequirementProps): Result<FundingRequirement, ValidationError> {
    // Validate tuition is positive
    if (props.tuitionCentsUSD < 0) {
      return Result.fail(
        new ValidationError('FundingRequirement', 'Tuition cannot be negative')
      )
    }

    // Validate period
    if (!FUNDING_PERIODS.includes(props.period)) {
      return Result.fail(
        new ValidationError(
          'FundingRequirement',
          `Invalid period: ${props.period}. Must be one of: ${FUNDING_PERIODS.join(', ')}`
        )
      )
    }

    // Validate duration
    if (props.programDurationMonths <= 0) {
      return Result.fail(
        new ValidationError('FundingRequirement', 'Program duration must be positive')
      )
    }

    return Result.ok(
      new FundingRequirement(
        props.tuitionCentsUSD,
        props.livingExpensesCentsUSD ?? 0,
        props.healthInsuranceCentsUSD ?? 0,
        props.booksCentsUSD ?? 0,
        props.transportationCentsUSD ?? 0,
        props.otherCentsUSD ?? 0,
        props.period,
        props.programDurationMonths
      )
    )
  }

  /**
   * Create with only tuition (simplified).
   */
  static tuitionOnly(
    tuitionCentsUSD: number,
    period: FundingPeriod,
    programDurationMonths: number
  ): Result<FundingRequirement, ValidationError> {
    return FundingRequirement.create({
      tuitionCentsUSD,
      period,
      programDurationMonths,
    })
  }

  // Queries
  getBreakdown(): FundingBreakdown {
    return {
      tuition: this._tuitionCents,
      livingExpenses: this._livingExpensesCents,
      healthInsurance: this._healthInsuranceCents,
      books: this._booksCents,
      transportation: this._transportationCents,
      other: this._otherCents,
    }
  }

  getBreakdownUSD(): Record<keyof FundingBreakdown, number> {
    const breakdown = this.getBreakdown()
    return {
      tuition: breakdown.tuition / 100,
      livingExpenses: breakdown.livingExpenses / 100,
      healthInsurance: breakdown.healthInsurance / 100,
      books: breakdown.books / 100,
      transportation: breakdown.transportation / 100,
      other: breakdown.other / 100,
    }
  }

  /**
   * Check if a given amount meets the funding requirement.
   *
   * TODO: This is a key business logic decision point.
   * The user should implement the isMet() logic below.
   */
  isMet(availableFundsCents: number, checkType: 'first_year' | 'total' = 'first_year'): boolean {
    // PLACEHOLDER: User to implement funding verification logic
    const requiredAmount = checkType === 'first_year'
      ? this.firstYearRequirementCents
      : this.totalProgramCostCents

    return availableFundsCents >= requiredAmount
  }

  /**
   * Calculate the funding gap (shortfall).
   */
  calculateGapCents(
    availableFundsCents: number,
    checkType: 'first_year' | 'total' = 'first_year'
  ): number {
    const requiredAmount = checkType === 'first_year'
      ? this.firstYearRequirementCents
      : this.totalProgramCostCents

    return Math.max(0, requiredAmount - availableFundsCents)
  }

  calculateGapUSD(
    availableFundsUSD: number,
    checkType: 'first_year' | 'total' = 'first_year'
  ): number {
    return this.calculateGapCents(availableFundsUSD * 100, checkType) / 100
  }

  /**
   * Calculate funding coverage percentage.
   */
  calculateCoveragePercent(
    availableFundsCents: number,
    checkType: 'first_year' | 'total' = 'first_year'
  ): number {
    const requiredAmount = checkType === 'first_year'
      ? this.firstYearRequirementCents
      : this.totalProgramCostCents

    if (requiredAmount === 0) return 100
    return Math.min(100, (availableFundsCents / requiredAmount) * 100)
  }

  equals(other: FundingRequirement): boolean {
    return (
      this._tuitionCents === other._tuitionCents &&
      this._livingExpensesCents === other._livingExpensesCents &&
      this._healthInsuranceCents === other._healthInsuranceCents &&
      this._booksCents === other._booksCents &&
      this._transportationCents === other._transportationCents &&
      this._otherCents === other._otherCents &&
      this._period === other._period &&
      this._programDurationMonths === other._programDurationMonths
    )
  }

  toJSON(): Record<string, unknown> {
    return {
      tuitionCents: this._tuitionCents,
      livingExpensesCents: this._livingExpensesCents,
      healthInsuranceCents: this._healthInsuranceCents,
      booksCents: this._booksCents,
      transportationCents: this._transportationCents,
      otherCents: this._otherCents,
      period: this._period,
      programDurationMonths: this._programDurationMonths,
      totalPerPeriodCents: this.totalPerPeriodCents,
      totalProgramCostCents: this.totalProgramCostCents,
      firstYearRequirementCents: this.firstYearRequirementCents,
      totalPerPeriodUSD: this.totalPerPeriodUSD,
      totalProgramCostUSD: this.totalProgramCostUSD,
      firstYearRequirementUSD: this.firstYearRequirementUSD,
    }
  }
}
