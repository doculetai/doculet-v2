/**
 * DocumentType Value Object
 *
 * Represents the types of financial documents supported by Doculet.
 * Each type has different verification requirements and trust score weights.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Supported document types
 */
export const DOCUMENT_TYPES = [
  'bank_statement',
  'proof_of_funds',
  'sponsorship_letter',
  'identity_document',
  'tax_return',
  'employment_letter',
  'scholarship_letter',
  'loan_approval',
  'property_valuation',
  'investment_portfolio',
  'other',
] as const

export type DocumentTypeValue = (typeof DOCUMENT_TYPES)[number]

/**
 * Document type metadata
 */
interface DocumentTypeMetadata {
  readonly label: string
  readonly description: string
  readonly requiresAmountExtraction: boolean
  readonly trustScoreWeight: number
  readonly acceptedMimeTypes: readonly string[]
  readonly maxFileSizeMB: number
}

const DOCUMENT_TYPE_METADATA: Record<DocumentTypeValue, DocumentTypeMetadata> =
  {
    bank_statement: {
      label: 'Bank Statement',
      description: 'Official bank statement showing account balance and history',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.35,
      acceptedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
      maxFileSizeMB: 10,
    },
    proof_of_funds: {
      label: 'Proof of Funds',
      description: 'Letter or document confirming available funds',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.3,
      acceptedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
      maxFileSizeMB: 10,
    },
    sponsorship_letter: {
      label: 'Sponsorship Letter',
      description: 'Written commitment from a financial sponsor',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.15,
      acceptedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
      maxFileSizeMB: 5,
    },
    identity_document: {
      label: 'Identity Document',
      description: 'Government-issued ID (passport, national ID)',
      requiresAmountExtraction: false,
      trustScoreWeight: 0.1,
      acceptedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
      maxFileSizeMB: 5,
    },
    tax_return: {
      label: 'Tax Return',
      description: 'Official tax return document',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.25,
      acceptedMimeTypes: ['application/pdf'],
      maxFileSizeMB: 10,
    },
    employment_letter: {
      label: 'Employment Letter',
      description: 'Letter confirming employment and salary',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.15,
      acceptedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
      maxFileSizeMB: 5,
    },
    scholarship_letter: {
      label: 'Scholarship Letter',
      description: 'Official scholarship award letter',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.2,
      acceptedMimeTypes: ['application/pdf'],
      maxFileSizeMB: 5,
    },
    loan_approval: {
      label: 'Loan Approval',
      description: 'Approved student loan documentation',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.2,
      acceptedMimeTypes: ['application/pdf'],
      maxFileSizeMB: 10,
    },
    property_valuation: {
      label: 'Property Valuation',
      description: 'Property appraisal or valuation report',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.15,
      acceptedMimeTypes: ['application/pdf'],
      maxFileSizeMB: 10,
    },
    investment_portfolio: {
      label: 'Investment Portfolio',
      description: 'Statement of investment holdings',
      requiresAmountExtraction: true,
      trustScoreWeight: 0.2,
      acceptedMimeTypes: ['application/pdf'],
      maxFileSizeMB: 10,
    },
    other: {
      label: 'Other Document',
      description: 'Other supporting financial document',
      requiresAmountExtraction: false,
      trustScoreWeight: 0.05,
      acceptedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
      maxFileSizeMB: 10,
    },
  }

export class DocumentType {
  private readonly _value: DocumentTypeValue

  private constructor(value: DocumentTypeValue) {
    this._value = value
  }

  get value(): DocumentTypeValue {
    return this._value
  }

  get metadata(): DocumentTypeMetadata {
    return DOCUMENT_TYPE_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get requiresAmountExtraction(): boolean {
    return this.metadata.requiresAmountExtraction
  }

  get trustScoreWeight(): number {
    return this.metadata.trustScoreWeight
  }

  get acceptedMimeTypes(): readonly string[] {
    return this.metadata.acceptedMimeTypes
  }

  get maxFileSizeMB(): number {
    return this.metadata.maxFileSizeMB
  }

  /**
   * Check if a mime type is accepted for this document type
   */
  acceptsMimeType(mimeType: string): boolean {
    return this.metadata.acceptedMimeTypes.includes(mimeType)
  }

  /**
   * Check if file size is within limit
   */
  isFileSizeValid(sizeInBytes: number): boolean {
    const maxBytes = this.metadata.maxFileSizeMB * 1024 * 1024
    return sizeInBytes <= maxBytes
  }

  /**
   * Create a DocumentType from a string value
   */
  static create(value: string): Result<DocumentType, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Document type is required', 'documentType'))
    }

    const normalized = value.toLowerCase().trim() as DocumentTypeValue

    if (!DOCUMENT_TYPES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid document type: ${value}. Valid types: ${DOCUMENT_TYPES.join(', ')}`,
          'documentType'
        )
      )
    }

    return Result.ok(new DocumentType(normalized))
  }

  /**
   * Create from string for trusted/known values (throws on invalid)
   * Use when value is from a trusted source like database
   */
  static fromString(value: string): DocumentType {
    const normalized = value.toLowerCase().trim() as DocumentTypeValue
    if (!DOCUMENT_TYPES.includes(normalized)) {
      throw new Error(`Invalid document type: ${value}`)
    }
    return new DocumentType(normalized)
  }

  /**
   * Factory methods for common types
   */
  static bankStatement(): DocumentType {
    return new DocumentType('bank_statement')
  }

  static proofOfFunds(): DocumentType {
    return new DocumentType('proof_of_funds')
  }

  static sponsorshipLetter(): DocumentType {
    return new DocumentType('sponsorship_letter')
  }

  static identityDocument(): DocumentType {
    return new DocumentType('identity_document')
  }

  /**
   * Check if this is a primary financial document
   */
  isPrimaryFinancial(): boolean {
    return ['bank_statement', 'proof_of_funds', 'tax_return'].includes(
      this._value
    )
  }

  /**
   * Check if this is a supporting document
   */
  isSupporting(): boolean {
    return [
      'sponsorship_letter',
      'employment_letter',
      'scholarship_letter',
    ].includes(this._value)
  }

  equals(other: DocumentType): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
