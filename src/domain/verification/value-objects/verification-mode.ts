/**
 * VerificationMode Value Object
 *
 * Represents the mode of verification: requirement-based (compares against IPEDS)
 * or quality-based (just verifies what the user has).
 */

export type VerificationModeType = 'requirement_based' | 'quality_based'

interface ModeConfig {
  name: string
  description: string
  requiresIPEDS: boolean
}

const MODE_CONFIGS: Record<VerificationModeType, ModeConfig> = {
  requirement_based: {
    name: 'Requirement-Based',
    description: 'Compares verified amounts against university requirements (IPEDS)',
    requiresIPEDS: true,
  },
  quality_based: {
    name: 'Quality-Based',
    description: 'Verifies financial documents without comparing to specific requirements',
    requiresIPEDS: false,
  },
}

export class VerificationMode {
  private readonly _type: VerificationModeType
  private readonly _config: ModeConfig

  private constructor(type: VerificationModeType) {
    this._type = type
    this._config = MODE_CONFIGS[type]
  }

  get value(): VerificationModeType {
    return this._type
  }

  get name(): string {
    return this._config.name
  }

  get description(): string {
    return this._config.description
  }

  requiresIPEDS(): boolean {
    return this._config.requiresIPEDS
  }

  // Static instances
  static readonly REQUIREMENT_BASED = new VerificationMode('requirement_based')
  static readonly QUALITY_BASED = new VerificationMode('quality_based')

  static fromString(value: string): VerificationMode {
    if (value === 'requirement_based' || value === 'quality_based') {
      return new VerificationMode(value)
    }
    throw new Error(`Invalid verification mode: ${value}`)
  }

  equals(other: VerificationMode): boolean {
    return this._type === other._type
  }

  toString(): string {
    return this._type
  }

  toJSON(): VerificationModeType {
    return this._type
  }
}

