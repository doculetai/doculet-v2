/**
 * StudyMode Value Object
 *
 * Represents the mode of study for a student.
 * Indicates how the student attends their educational program.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const STUDY_MODES = [
  'full_time',  // Full-time on-campus study
  'part_time',  // Part-time on-campus study
  'online',     // Fully online/remote study
  'hybrid',     // Combination of online and in-person
] as const

export type StudyModeType = (typeof STUDY_MODES)[number]

interface ModeMetadata {
  readonly label: string
  readonly description: string
  readonly requiresPhysicalPresence: boolean
  readonly typicalCreditsPerSemester: number
}

const MODE_METADATA: Record<StudyModeType, ModeMetadata> = {
  full_time: {
    label: 'Full-Time',
    description: 'Full-time on-campus enrollment',
    requiresPhysicalPresence: true,
    typicalCreditsPerSemester: 15,
  },
  part_time: {
    label: 'Part-Time',
    description: 'Part-time on-campus enrollment',
    requiresPhysicalPresence: true,
    typicalCreditsPerSemester: 9,
  },
  online: {
    label: 'Online',
    description: 'Fully online/distance learning',
    requiresPhysicalPresence: false,
    typicalCreditsPerSemester: 12,
  },
  hybrid: {
    label: 'Hybrid',
    description: 'Combination of online and in-person classes',
    requiresPhysicalPresence: true,
    typicalCreditsPerSemester: 12,
  },
}

export class StudyMode {
  private readonly _value: StudyModeType

  private constructor(value: StudyModeType) {
    this._value = value
  }

  get value(): StudyModeType {
    return this._value
  }

  get metadata(): ModeMetadata {
    return MODE_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get requiresPhysicalPresence(): boolean {
    return this.metadata.requiresPhysicalPresence
  }

  get typicalCreditsPerSemester(): number {
    return this.metadata.typicalCreditsPerSemester
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<StudyMode, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Study mode is required', 'studyMode'))
    }

    const normalized = value.toLowerCase().trim() as StudyModeType

    if (!STUDY_MODES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid study mode: ${value}. Valid: ${STUDY_MODES.join(', ')}`,
          'studyMode'
        )
      )
    }

    return Result.ok(new StudyMode(normalized))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(value: StudyModeType): StudyMode {
    return new StudyMode(value)
  }

  /**
   * Factory methods
   */
  static fullTime(): StudyMode {
    return new StudyMode('full_time')
  }

  static partTime(): StudyMode {
    return new StudyMode('part_time')
  }

  static online(): StudyMode {
    return new StudyMode('online')
  }

  static hybrid(): StudyMode {
    return new StudyMode('hybrid')
  }

  /**
   * Mode predicates
   */
  isFullTime(): boolean {
    return this._value === 'full_time'
  }

  isPartTime(): boolean {
    return this._value === 'part_time'
  }

  isOnline(): boolean {
    return this._value === 'online'
  }

  isHybrid(): boolean {
    return this._value === 'hybrid'
  }

  /**
   * Check if this mode requires a visa for international students
   */
  requiresStudentVisa(): boolean {
    // Only full-time and hybrid typically qualify for student visas
    return ['full_time', 'hybrid'].includes(this._value)
  }

  /**
   * Check if this mode involves any physical attendance
   */
  hasPhysicalComponent(): boolean {
    return this.requiresPhysicalPresence
  }

  /**
   * Check if this mode has any online component
   */
  hasOnlineComponent(): boolean {
    return ['online', 'hybrid'].includes(this._value)
  }

  equals(other: StudyMode): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
