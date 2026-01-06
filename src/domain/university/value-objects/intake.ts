/**
 * Intake Value Object
 *
 * Represents an academic intake/term period (e.g., "Fall 2025", "Spring 2026").
 * Handles validation, comparison, and deadline calculations.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const INTAKE_SEASONS = ['spring', 'summer', 'fall', 'winter'] as const
export type IntakeSeason = (typeof INTAKE_SEASONS)[number]

// Typical start months for each season (1-indexed)
const SEASON_START_MONTHS: Record<IntakeSeason, number> = {
  spring: 1,  // January
  summer: 5,  // May
  fall: 8,    // August
  winter: 11, // November
}

// Application deadline months before intake (typical lead time)
const DEADLINE_LEAD_MONTHS: Record<IntakeSeason, number> = {
  spring: 4,  // September for January
  summer: 4,  // January for May
  fall: 6,    // February for August
  winter: 4,  // July for November
}

interface CreateIntakeProps {
  season: IntakeSeason
  year: number
}

export class Intake {
  private readonly _season: IntakeSeason
  private readonly _year: number

  private constructor(season: IntakeSeason, year: number) {
    this._season = season
    this._year = year
  }

  get season(): IntakeSeason {
    return this._season
  }

  get year(): number {
    return this._year
  }

  get label(): string {
    return `${this.seasonLabel} ${this._year}`
  }

  get seasonLabel(): string {
    return this._season.charAt(0).toUpperCase() + this._season.slice(1)
  }

  /**
   * Get the approximate start date of this intake.
   */
  get startDate(): Date {
    const month = SEASON_START_MONTHS[this._season]
    return new Date(this._year, month - 1, 1)
  }

  /**
   * Get the typical application deadline for this intake.
   */
  get applicationDeadline(): Date {
    const startDate = this.startDate
    const leadMonths = DEADLINE_LEAD_MONTHS[this._season]
    const deadline = new Date(startDate)
    deadline.setMonth(deadline.getMonth() - leadMonths)
    return deadline
  }

  /**
   * Check if applications are still open (before typical deadline).
   */
  isApplicationOpen(asOf: Date = new Date()): boolean {
    return asOf < this.applicationDeadline
  }

  /**
   * Check if this intake has started.
   */
  hasStarted(asOf: Date = new Date()): boolean {
    return asOf >= this.startDate
  }

  /**
   * Get days until application deadline.
   */
  daysUntilDeadline(asOf: Date = new Date()): number {
    const deadline = this.applicationDeadline
    const diffMs = deadline.getTime() - asOf.getTime()
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  }

  static create(props: CreateIntakeProps): Result<Intake, ValidationError> {
    // Validate season
    if (!INTAKE_SEASONS.includes(props.season)) {
      return Result.fail(
        new ValidationError(
          'Intake',
          `Invalid season: ${props.season}. Must be one of: ${INTAKE_SEASONS.join(', ')}`
        )
      )
    }

    // Validate year (reasonable range)
    const currentYear = new Date().getFullYear()
    if (props.year < currentYear - 1 || props.year > currentYear + 5) {
      return Result.fail(
        new ValidationError(
          'Intake',
          `Year ${props.year} is out of acceptable range (${currentYear - 1} to ${currentYear + 5})`
        )
      )
    }

    return Result.ok(new Intake(props.season, props.year))
  }

  /**
   * Parse from string format (e.g., "fall-2025", "Fall 2025").
   */
  static fromString(value: string): Result<Intake, ValidationError> {
    // Try "season-year" format
    const dashMatch = value.toLowerCase().match(/^(spring|summer|fall|winter)-(\d{4})$/)
    if (dashMatch && dashMatch[1] && dashMatch[2]) {
      return Intake.create({
        season: dashMatch[1] as IntakeSeason,
        year: parseInt(dashMatch[2], 10),
      })
    }

    // Try "Season Year" format
    const spaceMatch = value.match(/^(Spring|Summer|Fall|Winter)\s+(\d{4})$/i)
    if (spaceMatch && spaceMatch[1] && spaceMatch[2]) {
      return Intake.create({
        season: spaceMatch[1].toLowerCase() as IntakeSeason,
        year: parseInt(spaceMatch[2], 10),
      })
    }

    return Result.fail(
      new ValidationError(
        'Intake',
        `Invalid intake format: ${value}. Expected "Season Year" or "season-year"`
      )
    )
  }

  // Factory methods for current/upcoming intakes
  static currentOrNext(): Intake {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() + 1

    // Determine the next applicable intake
    if (currentMonth >= 9) {
      // After September: next is Spring of next year
      return new Intake('spring', currentYear + 1)
    } else if (currentMonth >= 6) {
      // June-August: next is Fall
      return new Intake('fall', currentYear)
    } else if (currentMonth >= 2) {
      // February-May: next is Summer or Fall
      return new Intake('summer', currentYear)
    } else {
      // January: Spring just started
      return new Intake('spring', currentYear)
    }
  }

  static upcomingIntakes(count: number = 4): Intake[] {
    const intakes: Intake[] = []
    let current = Intake.currentOrNext()

    for (let i = 0; i < count; i++) {
      intakes.push(current)
      current = current.next()
    }

    return intakes
  }

  /**
   * Get the next intake after this one.
   */
  next(): Intake {
    const seasonIndex = INTAKE_SEASONS.indexOf(this._season)
    const nextSeasonIndex = (seasonIndex + 1) % INTAKE_SEASONS.length
    const nextYear = nextSeasonIndex === 0 ? this._year + 1 : this._year
    const nextSeason = INTAKE_SEASONS[nextSeasonIndex] ?? 'spring'

    return new Intake(nextSeason, nextYear)
  }

  /**
   * Get the previous intake before this one.
   */
  previous(): Intake {
    const seasonIndex = INTAKE_SEASONS.indexOf(this._season)
    const prevSeasonIndex = seasonIndex === 0 ? INTAKE_SEASONS.length - 1 : seasonIndex - 1
    const prevYear = seasonIndex === 0 ? this._year - 1 : this._year
    const prevSeason = INTAKE_SEASONS[prevSeasonIndex] ?? 'winter'

    return new Intake(prevSeason, prevYear)
  }

  /**
   * Compare two intakes chronologically.
   * Returns negative if this < other, 0 if equal, positive if this > other.
   */
  compareTo(other: Intake): number {
    if (this._year !== other._year) {
      return this._year - other._year
    }
    return INTAKE_SEASONS.indexOf(this._season) - INTAKE_SEASONS.indexOf(other._season)
  }

  isBefore(other: Intake): boolean {
    return this.compareTo(other) < 0
  }

  isAfter(other: Intake): boolean {
    return this.compareTo(other) > 0
  }

  equals(other: Intake): boolean {
    return this._season === other._season && this._year === other._year
  }

  toString(): string {
    return `${this._season}-${this._year}`
  }

  toJSON(): { season: IntakeSeason; year: number; label: string; startDate: string; deadline: string } {
    return {
      season: this._season,
      year: this._year,
      label: this.label,
      startDate: this.startDate.toISOString(),
      deadline: this.applicationDeadline.toISOString(),
    }
  }
}
