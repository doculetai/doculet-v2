/**
 * SponsorRelationship Value Object
 *
 * Defines the relationship type between a sponsor and student.
 * This is important for compliance and verification purposes.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const SPONSOR_RELATIONSHIPS = [
  'parent',
  'grandparent',
  'sibling',
  'uncle_aunt',
  'cousin',
  'spouse',
  'employer',
  'scholarship',
  'government',
  'organization',
  'friend',
  'self',
  'other',
] as const

export type SponsorRelationshipType = (typeof SPONSOR_RELATIONSHIPS)[number]

interface RelationshipMetadata {
  readonly label: string
  readonly description: string
  readonly isFamily: boolean
  readonly requiresProofOfRelation: boolean
  readonly riskWeight: number // 0-1, higher = more scrutiny needed
}

const RELATIONSHIP_METADATA: Record<SponsorRelationshipType, RelationshipMetadata> = {
  parent: {
    label: 'Parent',
    description: 'Mother or father',
    isFamily: true,
    requiresProofOfRelation: false,
    riskWeight: 0.1,
  },
  grandparent: {
    label: 'Grandparent',
    description: 'Grandmother or grandfather',
    isFamily: true,
    requiresProofOfRelation: true,
    riskWeight: 0.2,
  },
  sibling: {
    label: 'Sibling',
    description: 'Brother or sister',
    isFamily: true,
    requiresProofOfRelation: true,
    riskWeight: 0.3,
  },
  uncle_aunt: {
    label: 'Uncle/Aunt',
    description: 'Uncle or aunt',
    isFamily: true,
    requiresProofOfRelation: true,
    riskWeight: 0.3,
  },
  cousin: {
    label: 'Cousin',
    description: 'First or second cousin',
    isFamily: true,
    requiresProofOfRelation: true,
    riskWeight: 0.4,
  },
  spouse: {
    label: 'Spouse',
    description: 'Husband or wife',
    isFamily: true,
    requiresProofOfRelation: true,
    riskWeight: 0.2,
  },
  employer: {
    label: 'Employer',
    description: 'Current or former employer',
    isFamily: false,
    requiresProofOfRelation: true,
    riskWeight: 0.4,
  },
  scholarship: {
    label: 'Scholarship Provider',
    description: 'Scholarship or grant organization',
    isFamily: false,
    requiresProofOfRelation: true,
    riskWeight: 0.2,
  },
  government: {
    label: 'Government Agency',
    description: 'Government sponsorship program',
    isFamily: false,
    requiresProofOfRelation: true,
    riskWeight: 0.1,
  },
  organization: {
    label: 'Organization',
    description: 'NGO, charity, or other organization',
    isFamily: false,
    requiresProofOfRelation: true,
    riskWeight: 0.3,
  },
  friend: {
    label: 'Family Friend',
    description: 'Close family friend',
    isFamily: false,
    requiresProofOfRelation: true,
    riskWeight: 0.7,
  },
  self: {
    label: 'Self',
    description: 'Self-sponsored student',
    isFamily: false,
    requiresProofOfRelation: false,
    riskWeight: 0.5,
  },
  other: {
    label: 'Other',
    description: 'Other relationship type',
    isFamily: false,
    requiresProofOfRelation: true,
    riskWeight: 0.8,
  },
}

export class SponsorRelationship {
  private readonly _value: SponsorRelationshipType

  private constructor(value: SponsorRelationshipType) {
    this._value = value
  }

  get value(): SponsorRelationshipType {
    return this._value
  }

  get metadata(): RelationshipMetadata {
    return RELATIONSHIP_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get isFamily(): boolean {
    return this.metadata.isFamily
  }

  get requiresProofOfRelation(): boolean {
    return this.metadata.requiresProofOfRelation
  }

  get riskWeight(): number {
    return this.metadata.riskWeight
  }

  static create(value: string): Result<SponsorRelationship, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Relationship type is required', 'relationship'))
    }

    const normalized = value.toLowerCase().trim() as SponsorRelationshipType

    if (!SPONSOR_RELATIONSHIPS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid relationship: ${value}. Valid values: ${SPONSOR_RELATIONSHIPS.join(', ')}`,
          'relationship'
        )
      )
    }

    return Result.ok(new SponsorRelationship(normalized))
  }

  // Factory methods
  static parent(): SponsorRelationship {
    return new SponsorRelationship('parent')
  }

  static employer(): SponsorRelationship {
    return new SponsorRelationship('employer')
  }

  static scholarship(): SponsorRelationship {
    return new SponsorRelationship('scholarship')
  }

  static self(): SponsorRelationship {
    return new SponsorRelationship('self')
  }

  equals(other: SponsorRelationship): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
