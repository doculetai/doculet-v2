/**
 * AcademicLevel Value Object
 *
 * Represents the academic level of study for a student.
 * Used to categorize students by their educational tier.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const ACADEMIC_LEVELS = [
  'secondary',      // High school / Secondary education
  'certificate',    // Certificate programs
  'diploma',        // Diploma programs
  'undergraduate',  // Bachelor's degree programs
  'postgraduate',   // Master's degree programs
  'doctoral',       // PhD / Doctoral programs
  'professional',   // Professional degrees (Law, Medicine, etc.)
  'language',       // Language programs / ESL courses
] as const

export type AcademicLevelType = (typeof ACADEMIC_LEVELS)[number]

interface LevelMetadata {
  readonly label: string
  readonly description: string
  readonly typicalDurationYears: number
  readonly order: number
}

const LEVEL_METADATA: Record<AcademicLevelType, LevelMetadata> = {
  secondary: {
    label: 'Secondary Education',
    description: 'High school or secondary school programs',
    typicalDurationYears: 4,
    order: 1,
  },
  certificate: {
    label: 'Certificate',
    description: 'Certificate programs',
    typicalDurationYears: 1,
    order: 2,
  },
  diploma: {
    label: 'Diploma',
    description: 'Diploma programs',
    typicalDurationYears: 2,
    order: 3,
  },
  undergraduate: {
    label: 'Undergraduate',
    description: "Bachelor's degree programs",
    typicalDurationYears: 4,
    order: 4,
  },
  postgraduate: {
    label: 'Postgraduate',
    description: "Master's degree programs",
    typicalDurationYears: 2,
    order: 5,
  },
  doctoral: {
    label: 'Doctoral',
    description: 'PhD and doctoral programs',
    typicalDurationYears: 5,
    order: 6,
  },
  professional: {
    label: 'Professional',
    description: 'Professional degree programs (Law, Medicine, MBA)',
    typicalDurationYears: 3,
    order: 7,
  },
  language: {
    label: 'Language Program',
    description: 'Language courses and ESL programs',
    typicalDurationYears: 1,
    order: 0,
  },
}

export class AcademicLevel {
  private readonly _value: AcademicLevelType

  private constructor(value: AcademicLevelType) {
    this._value = value
  }

  get value(): AcademicLevelType {
    return this._value
  }

  get metadata(): LevelMetadata {
    return LEVEL_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get typicalDurationYears(): number {
    return this.metadata.typicalDurationYears
  }

  get order(): number {
    return this.metadata.order
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<AcademicLevel, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Academic level is required', 'academicLevel'))
    }

    const normalized = value.toLowerCase().trim() as AcademicLevelType

    if (!ACADEMIC_LEVELS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid academic level: ${value}. Valid: ${ACADEMIC_LEVELS.join(', ')}`,
          'academicLevel'
        )
      )
    }

    return Result.ok(new AcademicLevel(normalized))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(value: AcademicLevelType): AcademicLevel {
    return new AcademicLevel(value)
  }

  /**
   * Factory methods
   */
  static secondary(): AcademicLevel {
    return new AcademicLevel('secondary')
  }

  static certificate(): AcademicLevel {
    return new AcademicLevel('certificate')
  }

  static diploma(): AcademicLevel {
    return new AcademicLevel('diploma')
  }

  static undergraduate(): AcademicLevel {
    return new AcademicLevel('undergraduate')
  }

  static postgraduate(): AcademicLevel {
    return new AcademicLevel('postgraduate')
  }

  static doctoral(): AcademicLevel {
    return new AcademicLevel('doctoral')
  }

  static professional(): AcademicLevel {
    return new AcademicLevel('professional')
  }

  static language(): AcademicLevel {
    return new AcademicLevel('language')
  }

  /**
   * Level predicates
   */
  isSecondary(): boolean {
    return this._value === 'secondary'
  }

  isCertificate(): boolean {
    return this._value === 'certificate'
  }

  isDiploma(): boolean {
    return this._value === 'diploma'
  }

  isUndergraduate(): boolean {
    return this._value === 'undergraduate'
  }

  isPostgraduate(): boolean {
    return this._value === 'postgraduate'
  }

  isDoctoral(): boolean {
    return this._value === 'doctoral'
  }

  isProfessional(): boolean {
    return this._value === 'professional'
  }

  isLanguage(): boolean {
    return this._value === 'language'
  }

  /**
   * Check if this is a higher education level (university)
   */
  isHigherEducation(): boolean {
    return ['undergraduate', 'postgraduate', 'doctoral', 'professional'].includes(this._value)
  }

  /**
   * Check if this is a graduate-level program
   */
  isGraduateLevel(): boolean {
    return ['postgraduate', 'doctoral', 'professional'].includes(this._value)
  }

  /**
   * Check if this level is higher than another
   */
  isHigherThan(other: AcademicLevel): boolean {
    return this.order > other.order
  }

  /**
   * Check if this level is lower than another
   */
  isLowerThan(other: AcademicLevel): boolean {
    return this.order < other.order
  }

  equals(other: AcademicLevel): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
