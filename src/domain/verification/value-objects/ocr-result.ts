/**
 * OCRResult Value Object
 *
 * Represents the result of optical character recognition on a document.
 * Contains the extracted text, confidence metrics, and processing metadata.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Minimum confidence threshold for usable OCR results
 */
const USABLE_CONFIDENCE_THRESHOLD = 50
const HIGH_CONFIDENCE_THRESHOLD = 80

interface OCRResultProps {
  rawText: string
  confidence: number
  wordCount: number
  language: string
  processingTimeMs: number
}

interface OCRResultJSON {
  rawText: string
  confidence: number
  wordCount: number
  language: string
  processingTimeMs: number
}

export class OCRResult {
  private readonly _rawText: string
  private readonly _confidence: number
  private readonly _wordCount: number
  private readonly _language: string
  private readonly _processingTimeMs: number

  private constructor(props: OCRResultProps) {
    this._rawText = props.rawText
    this._confidence = props.confidence
    this._wordCount = props.wordCount
    this._language = props.language
    this._processingTimeMs = props.processingTimeMs
  }

  /**
   * Get the raw extracted text
   */
  get rawText(): string {
    return this._rawText
  }

  /**
   * Get the confidence score (0-100)
   */
  get confidence(): number {
    return this._confidence
  }

  /**
   * Get the word count
   */
  get wordCount(): number {
    return this._wordCount
  }

  /**
   * Get the detected language
   */
  get language(): string {
    return this._language
  }

  /**
   * Get the processing time in milliseconds
   */
  get processingTimeMs(): number {
    return this._processingTimeMs
  }

  /**
   * Check if the OCR result has high confidence (>80)
   */
  isHighConfidence(): boolean {
    return this._confidence >= HIGH_CONFIDENCE_THRESHOLD
  }

  /**
   * Check if the OCR result is usable (>50)
   */
  isUsable(): boolean {
    return this._confidence >= USABLE_CONFIDENCE_THRESHOLD
  }

  /**
   * Get the extracted text (alias for rawText)
   */
  getText(): string {
    return this._rawText
  }

  /**
   * Create an OCRResult with validation
   */
  static create(props: OCRResultProps): Result<OCRResult, ValidationError> {
    if (!Number.isFinite(props.confidence)) {
      return Result.fail(
        new ValidationError('Confidence must be a valid number', 'confidence')
      )
    }

    if (props.confidence < 0 || props.confidence > 100) {
      return Result.fail(
        new ValidationError('Confidence must be between 0 and 100', 'confidence')
      )
    }

    if (props.wordCount < 0) {
      return Result.fail(
        new ValidationError('Word count cannot be negative', 'wordCount')
      )
    }

    if (props.processingTimeMs < 0) {
      return Result.fail(
        new ValidationError('Processing time cannot be negative', 'processingTimeMs')
      )
    }

    return Result.ok(
      new OCRResult({
        rawText: props.rawText,
        confidence: Math.round(props.confidence * 100) / 100,
        wordCount: props.wordCount,
        language: props.language || 'en',
        processingTimeMs: props.processingTimeMs,
      })
    )
  }

  /**
   * Reconstitute from JSON (database/API response)
   */
  static fromJSON(json: OCRResultJSON): OCRResult {
    return new OCRResult({
      rawText: json.rawText,
      confidence: json.confidence,
      wordCount: json.wordCount,
      language: json.language,
      processingTimeMs: json.processingTimeMs,
    })
  }

  /**
   * Create an empty/failed OCR result
   */
  static empty(): OCRResult {
    return new OCRResult({
      rawText: '',
      confidence: 0,
      wordCount: 0,
      language: 'unknown',
      processingTimeMs: 0,
    })
  }

  /**
   * Check equality with another OCRResult
   */
  equals(other: OCRResult): boolean {
    return (
      this._rawText === other._rawText &&
      this._confidence === other._confidence &&
      this._wordCount === other._wordCount &&
      this._language === other._language &&
      this._processingTimeMs === other._processingTimeMs
    )
  }

  /**
   * String representation
   */
  toString(): string {
    return `OCRResult(confidence: ${this._confidence}%, words: ${this._wordCount}, lang: ${this._language})`
  }

  /**
   * JSON serialization
   */
  toJSON(): OCRResultJSON {
    return {
      rawText: this._rawText,
      confidence: this._confidence,
      wordCount: this._wordCount,
      language: this._language,
      processingTimeMs: this._processingTimeMs,
    }
  }
}
