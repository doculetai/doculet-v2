/**
 * Free Verification Quota Entity
 *
 * Tracks the user's free verification quota for the current billing period.
 * Business rule: Each user gets 3 free AI verifications per month.
 */

import { Entity, EntityId } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const MAX_FREE_VERIFICATIONS = 3

interface FreeVerificationQuotaProps {
  usedCount: number
  periodStart: Date
  periodEnd: Date
  maxAllowed: number
}

interface ReconstitutedQuotaProps extends FreeVerificationQuotaProps {
  id: string
}

export class FreeVerificationQuota extends Entity<EntityId> {
  private _usedCount: number
  private readonly _periodStart: Date
  private readonly _periodEnd: Date
  private readonly _maxAllowed: number

  private constructor(id: EntityId, props: FreeVerificationQuotaProps) {
    super(id)
    this._usedCount = props.usedCount
    this._periodStart = props.periodStart
    this._periodEnd = props.periodEnd
    this._maxAllowed = props.maxAllowed
  }

  // Getters
  get usedCount(): number {
    return this._usedCount
  }

  get remaining(): number {
    return Math.max(0, this._maxAllowed - this._usedCount)
  }

  get periodStart(): Date {
    return this._periodStart
  }

  get periodEnd(): Date {
    return this._periodEnd
  }

  get maxAllowed(): number {
    return this._maxAllowed
  }

  get isExhausted(): boolean {
    return this._usedCount >= this._maxAllowed
  }

  // Factory Methods

  /**
   * Create a new quota for the current month.
   */
  static create(): FreeVerificationQuota {
    const now = new Date()
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)

    return new FreeVerificationQuota(EntityId.generate(), {
      usedCount: 0,
      periodStart,
      periodEnd,
      maxAllowed: MAX_FREE_VERIFICATIONS,
    })
  }

  /**
   * Create quota for a specific month.
   */
  static forMonth(year: number, month: number): FreeVerificationQuota {
    const periodStart = new Date(year, month, 1)
    const periodEnd = new Date(year, month + 1, 0, 23, 59, 59, 999)

    return new FreeVerificationQuota(EntityId.generate(), {
      usedCount: 0,
      periodStart,
      periodEnd,
      maxAllowed: MAX_FREE_VERIFICATIONS,
    })
  }

  /**
   * Reconstitute from persistence.
   */
  static reconstitute(props: ReconstitutedQuotaProps): FreeVerificationQuota {
    return new FreeVerificationQuota(EntityId.fromString(props.id), {
      usedCount: props.usedCount,
      periodStart: props.periodStart,
      periodEnd: props.periodEnd,
      maxAllowed: props.maxAllowed,
    })
  }

  // Commands

  /**
   * Use one free verification.
   */
  use(): Result<void, ValidationError> {
    if (this.isExhausted) {
      return Result.fail(
        new ValidationError(
          'FreeVerificationQuota',
          `No free verifications remaining. Maximum ${this._maxAllowed} per month.`
        )
      )
    }

    if (this.isExpired()) {
      return Result.fail(
        new ValidationError(
          'FreeVerificationQuota',
          'Quota period has expired. Please reset quota for new period.'
        )
      )
    }

    this._usedCount += 1
    return Result.ok(undefined)
  }

  /**
   * Reset the quota for a new period.
   */
  reset(newPeriodStart?: Date): FreeVerificationQuota {
    const start = newPeriodStart ?? new Date()
    const periodStart = new Date(start.getFullYear(), start.getMonth(), 1)
    const periodEnd = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999)

    return new FreeVerificationQuota(EntityId.generate(), {
      usedCount: 0,
      periodStart,
      periodEnd,
      maxAllowed: this._maxAllowed,
    })
  }

  // Queries

  /**
   * Check if there are free verifications available.
   */
  canUse(): boolean {
    return !this.isExhausted && !this.isExpired()
  }

  /**
   * Check if the current period has expired.
   */
  isExpired(): boolean {
    return new Date() > this._periodEnd
  }

  /**
   * Check if a date falls within this quota period.
   */
  isWithinPeriod(date: Date): boolean {
    return date >= this._periodStart && date <= this._periodEnd
  }

  /**
   * Get days remaining in the period.
   */
  getDaysRemaining(): number {
    const now = new Date()
    if (now > this._periodEnd) return 0
    const diff = this._periodEnd.getTime() - now.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }

  /**
   * Get usage percentage.
   */
  getUsagePercentage(): number {
    return (this._usedCount / this._maxAllowed) * 100
  }

  equals(other: FreeVerificationQuota): boolean {
    return (
      this._id.equals(other._id) &&
      this._usedCount === other._usedCount &&
      this._periodStart.getTime() === other._periodStart.getTime() &&
      this._periodEnd.getTime() === other._periodEnd.getTime()
    )
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      usedCount: this._usedCount,
      remaining: this.remaining,
      maxAllowed: this._maxAllowed,
      periodStart: this._periodStart.toISOString(),
      periodEnd: this._periodEnd.toISOString(),
      isExhausted: this.isExhausted,
      isExpired: this.isExpired(),
      daysRemaining: this.getDaysRemaining(),
    }
  }
}

export { MAX_FREE_VERIFICATIONS }
