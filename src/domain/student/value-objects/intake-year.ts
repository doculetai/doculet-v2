/**
 * IntakeYear Value Object
 *
 * Represents the target intake period for a student.
 * Combines year and semester to identify when a student plans to start.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const SEMESTERS = [
  'spring',   // January - May
  'summer',   // June - August
  'fall',     // September - December
  'winter',   // December - February (some institutions)
] as const

export type SemesterType = (typeof SEMESTERS)[number]

interface SemesterMetadata {
  readonly label: string
  readonly months: readonly number[]
  readonly order: number
}

const SEMESTER_METADATA: Record<SemesterType, SemesterMetadata> = {
  spring: {
    label: 'Spring',
    months: [1, 2, 3, 4, 5],
    order: 1,
  },
  summer: {
    label: 'Summer',
    months: [6, 7, 8],
    order: 2,
  },
  fall: {
    label: 'Fall',
    months: [9, 10, 11, 12],
    order: 3,
  },
  winter: {
    label: 'Winter',
    months: [12, 1, 2],
    order: 4,
  },
}

interface IntakeYearProps {
  year: number
  semester: SemesterType
}

const MIN_YEAR = 2020
const MAX_YEAR_OFFSET = 5 // Maximum 5 years into the future

export class IntakeYear {
  private readonly _year: number
  private readonly _semester: SemesterType

  private constructor(props: IntakeYearProps) {
    this._year = props.year
    this._semester = props.semester
  }

  get year(): number {
    return this._year
  }

  get semester(): SemesterType {
    return this._semester
  }

  get semesterLabel(): string {
    return SEMESTER_METADATA[this._semester].label
  }

  get semesterOrder(): number {
    return SEMESTER_METADATA[this._semester].order
  }

  /**
   * Create from year and semester
   */
  static create(
    year: number,
    semester: string
  ): Result<IntakeYear, ValidationError> {
    // Validate year
    if (!year || typeof year !== 'number') {
      return Result.fail(new ValidationError('Year is required', 'year'))
    }

    const currentYear = new Date().getFullYear()
    const maxYear = currentYear + MAX_YEAR_OFFSET

    if (year < MIN_YEAR || year > maxYear) {
      return Result.fail(
        new ValidationError(
          `Year must be between ${MIN_YEAR} and ${maxYear}`,
          'year'
        )
      )
    }

    // Validate semester
    if (!semester || typeof semester !== 'string') {
      return Result.fail(new ValidationError('Semester is required', 'semester'))
    }

    const normalizedSemester = semester.toLowerCase().trim() as SemesterType

    if (!SEMESTERS.includes(normalizedSemester)) {
      return Result.fail(
        new ValidationError(
          `Invalid semester: ${semester}. Valid: ${SEMESTERS.join(', ')}`,
          'semester'
        )
      )
    }

    return Result.ok(new IntakeYear({ year, semester: normalizedSemester }))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(year: number, semester: SemesterType): IntakeYear {
    return new IntakeYear({ year, semester })
  }

  /**
   * Create from a Date object
   */
  static fromDate(date: Date): Result<IntakeYear, ValidationError> {
    const year = date.getFullYear()
    const month = date.getMonth() + 1 // getMonth() is 0-indexed

    let semester: SemesterType
    if (month >= 1 && month <= 5) {
      semester = 'spring'
    } else if (month >= 6 && month <= 8) {
      semester = 'summer'
    } else {
      semester = 'fall'
    }

    return IntakeYear.create(year, semester)
  }

  /**
   * Create for next available intake
   */
  static nextAvailable(): IntakeYear {
    const now = new Date()
    const month = now.getMonth() + 1
    let year = now.getFullYear()
    let semester: SemesterType

    // Determine next intake based on current month
    // Allow 3 months lead time for applications
    if (month <= 2) {
      semester = 'spring'
    } else if (month <= 5) {
      semester = 'summer'
    } else if (month <= 9) {
      semester = 'fall'
    } else {
      semester = 'spring'
      year += 1
    }

    return new IntakeYear({ year, semester })
  }

  /**
   * Check if this intake is in the past
   */
  isPast(): boolean {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() + 1

    if (this._year < currentYear) {
      return true
    }

    if (this._year > currentYear) {
      return false
    }

    // Same year - check semester
    const semesterMonths = SEMESTER_METADATA[this._semester].months
    const lastMonth = Math.max(...semesterMonths)
    return currentMonth > lastMonth
  }

  /**
   * Check if this intake is in the future
   */
  isFuture(): boolean {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() + 1

    if (this._year > currentYear) {
      return true
    }

    if (this._year < currentYear) {
      return false
    }

    // Same year - check semester
    const semesterMonths = SEMESTER_METADATA[this._semester].months
    const firstMonth = Math.min(...semesterMonths)
    return currentMonth < firstMonth
  }

  /**
   * Check if this intake is current
   */
  isCurrent(): boolean {
    return !this.isPast() && !this.isFuture()
  }

  /**
   * Get the approximate start date of this intake
   */
  getApproximateStartDate(): Date {
    const firstMonth = Math.min(...SEMESTER_METADATA[this._semester].months)
    return new Date(this._year, firstMonth - 1, 1)
  }

  /**
   * Compare with another intake (returns -1, 0, or 1)
   */
  compareTo(other: IntakeYear): number {
    if (this._year !== other._year) {
      return this._year < other._year ? -1 : 1
    }

    const thisOrder = this.semesterOrder
    const otherOrder = other.semesterOrder

    if (thisOrder === otherOrder) {
      return 0
    }

    return thisOrder < otherOrder ? -1 : 1
  }

  /**
   * Check if this intake is before another
   */
  isBefore(other: IntakeYear): boolean {
    return this.compareTo(other) < 0
  }

  /**
   * Check if this intake is after another
   */
  isAfter(other: IntakeYear): boolean {
    return this.compareTo(other) > 0
  }

  equals(other: IntakeYear): boolean {
    return this._year === other._year && this._semester === other._semester
  }

  toString(): string {
    return `${this.semesterLabel} ${this._year}`
  }

  toJSON(): { year: number; semester: SemesterType } {
    return {
      year: this._year,
      semester: this._semester,
    }
  }
}
