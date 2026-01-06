/**
 * ResourceType Value Object
 *
 * Represents the type of resource being audited.
 * Maps to aggregate types in the domain model.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const RESOURCE_TYPES = [
  'User',
  'Document',
  'Verification',
  'Identity',
  'Sponsorship',
  'BankingAccount',
  'Payment',
  'Notification',
  'SystemConfig',
  'ShareLink',
] as const

export type ResourceTypeValue = (typeof RESOURCE_TYPES)[number]

interface ResourceTypeMetadata {
  readonly label: string
  readonly description: string
  readonly sensitiveFields: string[]
}

const RESOURCE_TYPE_METADATA: Record<ResourceTypeValue, ResourceTypeMetadata> = {
  User: {
    label: 'User',
    description: 'User account',
    sensitiveFields: ['password', 'passwordHash', 'twoFactorSecret'],
  },
  Document: {
    label: 'Document',
    description: 'Uploaded document',
    sensitiveFields: ['fileContent', 'rawOcrText'],
  },
  Verification: {
    label: 'Verification',
    description: 'Identity verification record',
    sensitiveFields: ['bvn', 'nin', 'fullAccountNumber'],
  },
  Identity: {
    label: 'Identity',
    description: 'Identity information',
    sensitiveFields: ['bvn', 'nin', 'dateOfBirth', 'fullName'],
  },
  Sponsorship: {
    label: 'Sponsorship',
    description: 'Student-sponsor relationship',
    sensitiveFields: [],
  },
  BankingAccount: {
    label: 'Banking Account',
    description: 'Linked bank account',
    sensitiveFields: ['accountNumber', 'accessToken', 'refreshToken'],
  },
  Payment: {
    label: 'Payment',
    description: 'Payment transaction',
    sensitiveFields: ['cardNumber', 'cvv', 'cardToken'],
  },
  Notification: {
    label: 'Notification',
    description: 'Notification record',
    sensitiveFields: [],
  },
  SystemConfig: {
    label: 'System Config',
    description: 'System configuration',
    sensitiveFields: ['apiKeys', 'secrets', 'credentials'],
  },
  ShareLink: {
    label: 'Share Link',
    description: 'Document share link',
    sensitiveFields: ['passwordHash', 'token'],
  },
}

export class ResourceType {
  private readonly _value: ResourceTypeValue

  private constructor(value: ResourceTypeValue) {
    this._value = value
  }

  get value(): ResourceTypeValue {
    return this._value
  }

  get metadata(): ResourceTypeMetadata {
    return RESOURCE_TYPE_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get sensitiveFields(): string[] {
    return this.metadata.sensitiveFields
  }

  /**
   * Check if a field should be redacted for this resource type
   */
  shouldRedactField(fieldName: string): boolean {
    return this.sensitiveFields.includes(fieldName)
  }

  static create(value: string): Result<ResourceType, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Resource type is required', 'resourceType'))
    }

    // Try to match case-insensitively
    const normalized = RESOURCE_TYPES.find(
      (rt) => rt.toLowerCase() === value.toLowerCase()
    )

    if (!normalized) {
      return Result.fail(
        new ValidationError(
          `Invalid resource type: ${value}. Valid types: ${RESOURCE_TYPES.join(', ')}`,
          'resourceType'
        )
      )
    }

    return Result.ok(new ResourceType(normalized))
  }

  static fromString(value: string): ResourceType {
    const normalized = RESOURCE_TYPES.find(
      (rt) => rt.toLowerCase() === value.toLowerCase()
    )
    if (!normalized) {
      throw new Error(`Invalid resource type: ${value}`)
    }
    return new ResourceType(normalized)
  }

  // Factory methods
  static user(): ResourceType {
    return new ResourceType('User')
  }

  static document(): ResourceType {
    return new ResourceType('Document')
  }

  static verification(): ResourceType {
    return new ResourceType('Verification')
  }

  static identity(): ResourceType {
    return new ResourceType('Identity')
  }

  static sponsorship(): ResourceType {
    return new ResourceType('Sponsorship')
  }

  static bankingAccount(): ResourceType {
    return new ResourceType('BankingAccount')
  }

  static payment(): ResourceType {
    return new ResourceType('Payment')
  }

  static notification(): ResourceType {
    return new ResourceType('Notification')
  }

  static systemConfig(): ResourceType {
    return new ResourceType('SystemConfig')
  }

  static shareLink(): ResourceType {
    return new ResourceType('ShareLink')
  }

  equals(other: ResourceType): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
