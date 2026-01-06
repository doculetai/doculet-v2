/**
 * Program Type Value Object
 *
 * Represents the type/level of an academic program.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const PROGRAM_TYPES = [
  'undergraduate',
  'masters',
  'phd',
  'certificate',
  'diploma',
  'professional',
] as const

export type ProgramTypeValue = (typeof PROGRAM_TYPES)[number]

interface ProgramTypeMetadata {
  label: string
  description: string
  typicalDurationYears: number
  requiresDegree: boolean
}

const PROGRAM_TYPE_METADATA: Record<ProgramTypeValue, ProgramTypeMetadata> = {
  undergraduate: {
    label: 'Undergraduate',
    description: "Bachelor's degree program",
    typicalDurationYears: 4,
    requiresDegree: false,
  },
  masters: {
    label: "Master's",
    description: "Master's degree program",
    typicalDurationYears: 2,
    requiresDegree: true,
  },
  phd: {
    label: 'PhD',
    description: 'Doctoral degree program',
    typicalDurationYears: 5,
    requiresDegree: true,
  },
  certificate: {
    label: 'Certificate',
    description: 'Professional certificate program',
    typicalDurationYears: 1,
    requiresDegree: false,
  },
  diploma: {
    label: 'Diploma',
    description: 'Diploma program',
    typicalDurationYears: 2,
    requiresDegree: false,
  },
  professional: {
    label: 'Professional',
    description: 'Professional degree (JD, MD, MBA)',
    typicalDurationYears: 3,
    requiresDegree: true,
  },
}

export class ProgramType {
  private readonly _value: ProgramTypeValue

  private constructor(value: ProgramTypeValue) {
    this._value = value
  }

  get value(): ProgramTypeValue {
    return this._value
  }

  get label(): string {
    return PROGRAM_TYPE_METADATA[this._value].label
  }

  get description(): string {
    return PROGRAM_TYPE_METADATA[this._value].description
  }

  get typicalDurationYears(): number {
    return PROGRAM_TYPE_METADATA[this._value].typicalDurationYears
  }

  get requiresDegree(): boolean {
    return PROGRAM_TYPE_METADATA[this._value].requiresDegree
  }

  static create(value: string): Result<ProgramType, ValidationError> {
    if (!PROGRAM_TYPES.includes(value as ProgramTypeValue)) {
      return Result.fail(
        new ValidationError(
          'ProgramType',
          `Invalid program type: ${value}. Must be one of: ${PROGRAM_TYPES.join(', ')}`
        )
      )
    }
    return Result.ok(new ProgramType(value as ProgramTypeValue))
  }

  // Factory methods
  static undergraduate(): ProgramType {
    return new ProgramType('undergraduate')
  }

  static masters(): ProgramType {
    return new ProgramType('masters')
  }

  static phd(): ProgramType {
    return new ProgramType('phd')
  }

  static certificate(): ProgramType {
    return new ProgramType('certificate')
  }

  static diploma(): ProgramType {
    return new ProgramType('diploma')
  }

  static professional(): ProgramType {
    return new ProgramType('professional')
  }

  // Queries
  isGraduateLevel(): boolean {
    return ['masters', 'phd', 'professional'].includes(this._value)
  }

  isUndergraduateLevel(): boolean {
    return ['undergraduate', 'certificate', 'diploma'].includes(this._value)
  }

  equals(other: ProgramType): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: ProgramTypeValue; label: string; metadata: ProgramTypeMetadata } {
    return {
      value: this._value,
      label: this.label,
      metadata: PROGRAM_TYPE_METADATA[this._value],
    }
  }
}
