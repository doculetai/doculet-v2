/**
 * IdentityVerificationType Value Object
 *
 * Types of identity verification supported via Dojah API.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const IDENTITY_VERIFICATION_TYPES = [
  'bvn',           // Bank Verification Number lookup
  'nin',           // National Identification Number lookup
  'bvn_face',      // BVN with face matching
  'nin_face',      // NIN with face matching
  'liveness',      // Liveness detection only
  'full',          // Complete verification (BVN + NIN + face)
] as const

export type IdentityVerificationTypeValue = (typeof IDENTITY_VERIFICATION_TYPES)[number]

interface TypeMetadata {
  readonly label: string
  readonly description: string
  readonly requiresBVN: boolean
  readonly requiresNIN: boolean
  readonly requiresFace: boolean
  readonly apiEndpoint: string
  readonly estimatedTimeSeconds: number
}

const TYPE_METADATA: Record<IdentityVerificationTypeValue, TypeMetadata> = {
  bvn: {
    label: 'BVN Verification',
    description: 'Verify identity using Bank Verification Number',
    requiresBVN: true,
    requiresNIN: false,
    requiresFace: false,
    apiEndpoint: '/api/v1/kyc/bvn',
    estimatedTimeSeconds: 5,
  },
  nin: {
    label: 'NIN Verification',
    description: 'Verify identity using National Identification Number',
    requiresBVN: false,
    requiresNIN: true,
    requiresFace: false,
    apiEndpoint: '/api/v1/kyc/nin',
    estimatedTimeSeconds: 5,
  },
  bvn_face: {
    label: 'BVN + Face Match',
    description: 'Verify BVN with face comparison',
    requiresBVN: true,
    requiresNIN: false,
    requiresFace: true,
    apiEndpoint: '/api/v1/kyc/bvn/verify',
    estimatedTimeSeconds: 10,
  },
  nin_face: {
    label: 'NIN + Face Match',
    description: 'Verify NIN with face comparison',
    requiresBVN: false,
    requiresNIN: true,
    requiresFace: true,
    apiEndpoint: '/api/v1/kyc/nin/verify',
    estimatedTimeSeconds: 10,
  },
  liveness: {
    label: 'Liveness Check',
    description: 'Verify user is live (not a photo/video)',
    requiresBVN: false,
    requiresNIN: false,
    requiresFace: true,
    apiEndpoint: '/api/v1/kyc/liveness',
    estimatedTimeSeconds: 8,
  },
  full: {
    label: 'Full Verification',
    description: 'Complete identity verification with BVN, NIN, and face match',
    requiresBVN: true,
    requiresNIN: true,
    requiresFace: true,
    apiEndpoint: '/api/v1/kyc/full',
    estimatedTimeSeconds: 20,
  },
}

export class IdentityVerificationType {
  private readonly _value: IdentityVerificationTypeValue

  private constructor(value: IdentityVerificationTypeValue) {
    this._value = value
  }

  get value(): IdentityVerificationTypeValue {
    return this._value
  }

  get metadata(): TypeMetadata {
    return TYPE_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get requiresBVN(): boolean {
    return this.metadata.requiresBVN
  }

  get requiresNIN(): boolean {
    return this.metadata.requiresNIN
  }

  get requiresFace(): boolean {
    return this.metadata.requiresFace
  }

  get apiEndpoint(): string {
    return this.metadata.apiEndpoint
  }

  get estimatedTimeSeconds(): number {
    return this.metadata.estimatedTimeSeconds
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<IdentityVerificationType, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Verification type is required', 'verificationType'))
    }

    const normalized = value.toLowerCase().trim() as IdentityVerificationTypeValue

    if (!IDENTITY_VERIFICATION_TYPES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid verification type: ${value}. Valid: ${IDENTITY_VERIFICATION_TYPES.join(', ')}`,
          'verificationType'
        )
      )
    }

    return Result.ok(new IdentityVerificationType(normalized))
  }

  /**
   * Factory methods
   */
  static bvn(): IdentityVerificationType {
    return new IdentityVerificationType('bvn')
  }

  static nin(): IdentityVerificationType {
    return new IdentityVerificationType('nin')
  }

  static bvnFace(): IdentityVerificationType {
    return new IdentityVerificationType('bvn_face')
  }

  static ninFace(): IdentityVerificationType {
    return new IdentityVerificationType('nin_face')
  }

  static liveness(): IdentityVerificationType {
    return new IdentityVerificationType('liveness')
  }

  static full(): IdentityVerificationType {
    return new IdentityVerificationType('full')
  }

  /**
   * Type predicates
   */
  isBvn(): boolean {
    return this._value === 'bvn'
  }

  isNin(): boolean {
    return this._value === 'nin'
  }

  isBvnFace(): boolean {
    return this._value === 'bvn_face'
  }

  isNinFace(): boolean {
    return this._value === 'nin_face'
  }

  isLiveness(): boolean {
    return this._value === 'liveness'
  }

  isFull(): boolean {
    return this._value === 'full'
  }

  /**
   * Check if this is an ID-only verification (no face)
   */
  isIdOnly(): boolean {
    return ['bvn', 'nin'].includes(this._value)
  }

  /**
   * Check if this includes face verification
   */
  includesFace(): boolean {
    return this.requiresFace
  }

  equals(other: IdentityVerificationType): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
