/**
 * ExtractedData Entity
 *
 * Represents data extracted from a document via AI analysis.
 * This includes financial amounts, dates, account details, and metadata.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Money, Currency } from '@/domain/shared/value-objects/money'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Confidence level for extracted data
 */
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'very_low'

function getConfidenceLevel(score: number): ConfidenceLevel {
  if (score >= 0.9) return 'high'
  if (score >= 0.7) return 'medium'
  if (score >= 0.5) return 'low'
  return 'very_low'
}

/**
 * Extracted financial data from bank statements
 */
export interface ExtractedFinancialData {
  readonly accountNumber?: string // Masked (last 4 digits)
  readonly bankName?: string
  readonly accountHolderName?: string
  readonly statementPeriodStart?: Date
  readonly statementPeriodEnd?: Date
  readonly openingBalance?: Money
  readonly closingBalance?: Money
  readonly totalCredits?: Money
  readonly totalDebits?: Money
  readonly averageBalance?: Money
  readonly currency: Currency
}

/**
 * Extracted identity data
 */
export interface ExtractedIdentityData {
  readonly fullName?: string
  readonly dateOfBirth?: Date
  readonly documentNumber?: string // Masked
  readonly expiryDate?: Date
  readonly nationality?: string
  readonly gender?: string
}

/**
 * AI-detected issues or anomalies
 */
export interface DetectedIssue {
  readonly type:
    | 'format_inconsistency'
    | 'date_mismatch'
    | 'name_mismatch'
    | 'suspicious_pattern'
    | 'missing_required_field'
    | 'potential_tampering'
    | 'unusual_transaction'
  readonly description: string
  readonly severity: 'low' | 'medium' | 'high'
  readonly field?: string
}

interface ExtractedDataProps {
  id?: EntityId
  documentId: string
  extractedAt: Date
  aiModel: string
  confidence: number
  rawText?: string
  financialData?: ExtractedFinancialData
  identityData?: ExtractedIdentityData
  detectedIssues: DetectedIssue[]
  metadata: Record<string, unknown>
}

export class ExtractedData extends Entity<EntityId> {
  private readonly _documentId: string
  private readonly _extractedAt: Date
  private readonly _aiModel: string
  private readonly _confidence: number
  private readonly _rawText: string | null
  private readonly _financialData: ExtractedFinancialData | null
  private readonly _identityData: ExtractedIdentityData | null
  private readonly _detectedIssues: DetectedIssue[]
  private readonly _metadata: Record<string, unknown>

  private constructor(props: ExtractedDataProps) {
    super(props.id ?? EntityId.generate())
    this._documentId = props.documentId
    this._extractedAt = props.extractedAt
    this._aiModel = props.aiModel
    this._confidence = props.confidence
    this._rawText = props.rawText ?? null
    this._financialData = props.financialData ?? null
    this._identityData = props.identityData ?? null
    this._detectedIssues = [...props.detectedIssues]
    this._metadata = { ...props.metadata }
  }

  // Getters
  get documentId(): string {
    return this._documentId
  }

  get extractedAt(): Date {
    return new Date(this._extractedAt)
  }

  get aiModel(): string {
    return this._aiModel
  }

  get confidence(): number {
    return this._confidence
  }

  get confidenceLevel(): ConfidenceLevel {
    return getConfidenceLevel(this._confidence)
  }

  get rawText(): string | null {
    return this._rawText
  }

  get financialData(): ExtractedFinancialData | null {
    return this._financialData ? { ...this._financialData } : null
  }

  get identityData(): ExtractedIdentityData | null {
    return this._identityData ? { ...this._identityData } : null
  }

  get detectedIssues(): readonly DetectedIssue[] {
    return this._detectedIssues
  }

  get metadata(): Record<string, unknown> {
    return { ...this._metadata }
  }

  /**
   * Factory method to create extracted data
   */
  static create(props: Omit<ExtractedDataProps, 'id'>): Result<ExtractedData, ValidationError> {
    if (!props.documentId) {
      return Result.fail(new ValidationError('Document ID is required', 'documentId'))
    }

    if (props.confidence < 0 || props.confidence > 1) {
      return Result.fail(
        new ValidationError('Confidence must be between 0 and 1', 'confidence')
      )
    }

    if (!props.aiModel) {
      return Result.fail(new ValidationError('AI model identifier is required', 'aiModel'))
    }

    return Result.ok(
      new ExtractedData({
        ...props,
        id: EntityId.generate(),
        extractedAt: props.extractedAt ?? new Date(),
        detectedIssues: props.detectedIssues ?? [],
        metadata: props.metadata ?? {},
      })
    )
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: Omit<ExtractedDataProps, 'id'> & { id: string }): ExtractedData {
    return new ExtractedData({
      ...props,
      id: EntityId.fromString(props.id),
    })
  }

  /**
   * Check if extraction has high confidence
   */
  isHighConfidence(): boolean {
    return this._confidence >= 0.9
  }

  /**
   * Check if there are any high-severity issues
   */
  hasHighSeverityIssues(): boolean {
    return this._detectedIssues.some((issue) => issue.severity === 'high')
  }

  /**
   * Get issues by severity
   */
  getIssuesBySeverity(severity: DetectedIssue['severity']): DetectedIssue[] {
    return this._detectedIssues.filter((issue) => issue.severity === severity)
  }

  /**
   * Get the primary amount (closing balance for statements, or amount for other docs)
   */
  getPrimaryAmount(): Money | null {
    if (this._financialData?.closingBalance) {
      return this._financialData.closingBalance
    }
    if (this._financialData?.openingBalance) {
      return this._financialData.openingBalance
    }
    return null
  }

  /**
   * Get account holder name from either financial or identity data
   */
  getHolderName(): string | null {
    return (
      this._financialData?.accountHolderName ??
      this._identityData?.fullName ??
      null
    )
  }

  /**
   * Check if names match between financial and identity data
   */
  hasNameMismatch(): boolean {
    const financialName = this._financialData?.accountHolderName?.toLowerCase()
    const identityName = this._identityData?.fullName?.toLowerCase()

    if (!financialName || !identityName) return false

    // Simple check - in reality would use fuzzy matching
    return !financialName.includes(identityName) && !identityName.includes(financialName)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      documentId: this._documentId,
      extractedAt: this._extractedAt.toISOString(),
      aiModel: this._aiModel,
      confidence: this._confidence,
      confidenceLevel: this.confidenceLevel,
      rawText: this._rawText,
      financialData: this._financialData,
      identityData: this._identityData,
      detectedIssues: this._detectedIssues,
      metadata: this._metadata,
    }
  }
}
