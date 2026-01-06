/**
 * AIAnalysisResult Value Object
 *
 * Represents the result of AI-powered document analysis.
 * Contains extracted fields, document type classification, and confidence metrics.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Confidence level thresholds for AI analysis
 */
const CONFIDENCE_THRESHOLDS = {
  HIGH: 80,
  MEDIUM: 50,
  LOW: 0,
} as const

/**
 * Type for confidence level labels
 */
export type ConfidenceLevel = 'high' | 'medium' | 'low'

/**
 * Represents a single extracted field from the document
 */
export interface ExtractedField {
  name: string
  value: string | number | boolean | null
  confidence: number
  source: string
}

interface AIAnalysisResultProps {
  documentType: string
  extractedFields: Map<string, ExtractedField>
  overallConfidence: number
  analysisId: string
  model: string
}

interface AIAnalysisResultJSON {
  documentType: string
  extractedFields: Record<string, ExtractedField>
  overallConfidence: number
  analysisId: string
  model: string
}

export class AIAnalysisResult {
  private readonly _documentType: string
  private readonly _extractedFields: Map<string, ExtractedField>
  private readonly _overallConfidence: number
  private readonly _analysisId: string
  private readonly _model: string

  private constructor(props: AIAnalysisResultProps) {
    this._documentType = props.documentType
    this._extractedFields = new Map(props.extractedFields)
    this._overallConfidence = props.overallConfidence
    this._analysisId = props.analysisId
    this._model = props.model
  }

  /**
   * Get the detected document type
   */
  get documentType(): string {
    return this._documentType
  }

  /**
   * Get all extracted fields as a readonly map
   */
  get extractedFields(): ReadonlyMap<string, ExtractedField> {
    return this._extractedFields
  }

  /**
   * Get the overall confidence score (0-100)
   */
  get overallConfidence(): number {
    return this._overallConfidence
  }

  /**
   * Get the unique analysis identifier
   */
  get analysisId(): string {
    return this._analysisId
  }

  /**
   * Get the AI model used for analysis
   */
  get model(): string {
    return this._model
  }

  /**
   * Get a specific extracted field by name
   */
  getField(name: string): ExtractedField | undefined {
    return this._extractedFields.get(name)
  }

  /**
   * Check if a field exists in the extracted data
   */
  hasField(name: string): boolean {
    return this._extractedFields.has(name)
  }

  /**
   * Get the confidence level as a label
   */
  getConfidenceLevel(): ConfidenceLevel {
    if (this._overallConfidence >= CONFIDENCE_THRESHOLDS.HIGH) {
      return 'high'
    }
    if (this._overallConfidence >= CONFIDENCE_THRESHOLDS.MEDIUM) {
      return 'medium'
    }
    return 'low'
  }

  /**
   * Get all field names
   */
  getFieldNames(): string[] {
    return Array.from(this._extractedFields.keys())
  }

  /**
   * Get field value directly
   */
  getFieldValue(name: string): string | number | boolean | null | undefined {
    const field = this._extractedFields.get(name)
    return field?.value
  }

  /**
   * Get fields filtered by minimum confidence
   */
  getFieldsWithMinConfidence(minConfidence: number): ExtractedField[] {
    return Array.from(this._extractedFields.values()).filter(
      (field) => field.confidence >= minConfidence
    )
  }

  /**
   * Create an AIAnalysisResult with validation
   */
  static create(props: {
    documentType: string
    extractedFields: Map<string, ExtractedField> | Record<string, ExtractedField>
    overallConfidence: number
    analysisId: string
    model: string
  }): Result<AIAnalysisResult, ValidationError> {
    if (!props.documentType || props.documentType.trim() === '') {
      return Result.fail(
        new ValidationError('Document type is required', 'documentType')
      )
    }

    if (!Number.isFinite(props.overallConfidence)) {
      return Result.fail(
        new ValidationError('Overall confidence must be a valid number', 'overallConfidence')
      )
    }

    if (props.overallConfidence < 0 || props.overallConfidence > 100) {
      return Result.fail(
        new ValidationError('Overall confidence must be between 0 and 100', 'overallConfidence')
      )
    }

    if (!props.analysisId || props.analysisId.trim() === '') {
      return Result.fail(
        new ValidationError('Analysis ID is required', 'analysisId')
      )
    }

    if (!props.model || props.model.trim() === '') {
      return Result.fail(
        new ValidationError('Model is required', 'model')
      )
    }

    // Convert Record to Map if necessary
    const fieldsMap =
      props.extractedFields instanceof Map
        ? props.extractedFields
        : new Map(Object.entries(props.extractedFields))

    // Validate extracted fields
    for (const [fieldName, field] of fieldsMap) {
      if (field.confidence < 0 || field.confidence > 100) {
        return Result.fail(
          new ValidationError(
            `Field "${fieldName}" confidence must be between 0 and 100`,
            'extractedFields'
          )
        )
      }
    }

    return Result.ok(
      new AIAnalysisResult({
        documentType: props.documentType.trim(),
        extractedFields: fieldsMap,
        overallConfidence: Math.round(props.overallConfidence * 100) / 100,
        analysisId: props.analysisId.trim(),
        model: props.model.trim(),
      })
    )
  }

  /**
   * Reconstitute from JSON (database/API response)
   */
  static fromJSON(json: AIAnalysisResultJSON): AIAnalysisResult {
    return new AIAnalysisResult({
      documentType: json.documentType,
      extractedFields: new Map(Object.entries(json.extractedFields)),
      overallConfidence: json.overallConfidence,
      analysisId: json.analysisId,
      model: json.model,
    })
  }

  /**
   * Create an empty/failed analysis result
   */
  static empty(analysisId: string, model: string): AIAnalysisResult {
    return new AIAnalysisResult({
      documentType: 'unknown',
      extractedFields: new Map(),
      overallConfidence: 0,
      analysisId,
      model,
    })
  }

  /**
   * Check equality with another AIAnalysisResult
   */
  equals(other: AIAnalysisResult): boolean {
    if (this._analysisId !== other._analysisId) {
      return false
    }
    if (this._documentType !== other._documentType) {
      return false
    }
    if (this._overallConfidence !== other._overallConfidence) {
      return false
    }
    if (this._model !== other._model) {
      return false
    }
    if (this._extractedFields.size !== other._extractedFields.size) {
      return false
    }
    for (const [key, value] of this._extractedFields) {
      const otherValue = other._extractedFields.get(key)
      if (!otherValue || JSON.stringify(value) !== JSON.stringify(otherValue)) {
        return false
      }
    }
    return true
  }

  /**
   * String representation
   */
  toString(): string {
    return `AIAnalysisResult(type: ${this._documentType}, confidence: ${this._overallConfidence}%, fields: ${this._extractedFields.size})`
  }

  /**
   * JSON serialization
   */
  toJSON(): AIAnalysisResultJSON {
    return {
      documentType: this._documentType,
      extractedFields: Object.fromEntries(this._extractedFields),
      overallConfidence: this._overallConfidence,
      analysisId: this._analysisId,
      model: this._model,
    }
  }
}
