/**
 * AI Service Interface
 *
 * Domain-level interface for AI-powered document operations.
 * This interface defines the contract for AI providers
 * (e.g., Claude, OpenAI) and can be implemented by different adapters.
 *
 * Following Clean Architecture principles, this interface lives in the domain
 * layer so the application layer can depend on it without coupling to
 * infrastructure details.
 */

import { Result } from '@/domain/shared/types'
import { DomainError } from '@/domain/shared/types/result'
import { ErrorCodes } from '@/domain/shared/errors'

// ============================================================================
// AI Error Types
// ============================================================================

/**
 * AI Error codes
 */
export const AI_ERROR_CODES = {
  API_ERROR: 'AI_API_ERROR',
  RATE_LIMITED: 'AI_RATE_LIMITED',
  INVALID_INPUT: 'AI_INVALID_INPUT',
  NOT_CONFIGURED: 'AI_NOT_CONFIGURED',
  TIMEOUT: 'AI_TIMEOUT',
  NETWORK_ERROR: 'AI_NETWORK_ERROR',
  INVALID_RESPONSE: 'AI_INVALID_RESPONSE',
  UNKNOWN_ERROR: 'AI_UNKNOWN_ERROR',
} as const

export type AIErrorCode = (typeof AI_ERROR_CODES)[keyof typeof AI_ERROR_CODES]

/**
 * AI API Error
 */
export class AIApiError extends DomainError {
  readonly code = ErrorCodes.EXTERNAL_SERVICE_ERROR
  readonly aiErrorCode: AIErrorCode
  readonly provider: string
  readonly retryable: boolean
  readonly originalError?: unknown

  constructor(
    message: string,
    provider: string,
    aiErrorCode: AIErrorCode = AI_ERROR_CODES.UNKNOWN_ERROR,
    retryable: boolean = false,
    originalError?: unknown
  ) {
    super(`AI Service (${provider}): ${message}`)
    this.provider = provider
    this.aiErrorCode = aiErrorCode
    this.retryable = retryable
    this.originalError = originalError
  }
}

// ============================================================================
// AI DTOs - Domain-level data transfer objects
// ============================================================================

/**
 * Supported document types for classification
 */
export type DocumentClassificationType =
  | 'passport'
  | 'national_id'
  | 'drivers_license'
  | 'utility_bill'
  | 'bank_statement'
  | 'academic_transcript'
  | 'admission_letter'
  | 'proof_of_address'
  | 'other'

/**
 * Document content for analysis
 */
export interface DocumentContent {
  /** Document image as base64 string */
  imageBase64: string
  /** MIME type of the image */
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
  /** Optional hint about expected document type */
  expectedType?: DocumentClassificationType
  /** Optional context for better analysis */
  context?: string
}

/**
 * Extracted field from document
 */
export interface ExtractedField {
  /** Field name (e.g., 'full_name', 'date_of_birth') */
  fieldName: string
  /** Extracted value */
  value: string
  /** Confidence score (0-1) */
  confidence: number
}

/**
 * AI document analysis result
 */
export interface AIAnalysisResult {
  /** Detected document type */
  documentType: DocumentClassificationType
  /** Confidence in document type detection (0-1) */
  documentTypeConfidence: number
  /** Extracted fields from the document */
  extractedFields: ExtractedField[]
  /** Overall extraction confidence (0-1) */
  overallConfidence: number
  /** Raw OCR text if available */
  rawText?: string
  /** Document quality assessment */
  quality: {
    isReadable: boolean
    issues?: string[]
  }
  /** Processing metadata */
  metadata: {
    language?: string
    processingTimeMs: number
    provider: string
  }
}

/**
 * Document classification result
 */
export interface DocumentClassification {
  /** Detected document type */
  documentType: DocumentClassificationType
  /** Confidence score (0-1) */
  confidence: number
  /** Alternative classifications with confidence */
  alternatives?: Array<{
    documentType: DocumentClassificationType
    confidence: number
  }>
}

/**
 * Extracted entities from text
 */
export interface ExtractedEntities {
  /** Named entities by type */
  entities: {
    /** Person names */
    persons?: string[]
    /** Organization names */
    organizations?: string[]
    /** Locations/addresses */
    locations?: string[]
    /** Dates */
    dates?: string[]
    /** ID numbers (passport, license, etc.) */
    idNumbers?: string[]
    /** Monetary amounts */
    amounts?: string[]
    /** Phone numbers */
    phoneNumbers?: string[]
    /** Email addresses */
    emails?: string[]
  }
  /** Raw text that was analyzed */
  sourceText: string
  /** Processing metadata */
  metadata: {
    processingTimeMs: number
    provider: string
  }
}

/**
 * Fraud signal detected in document
 */
export interface FraudSignal {
  /** Type of fraud signal */
  type:
    | 'tampered_text'
    | 'inconsistent_fonts'
    | 'modified_image'
    | 'synthetic_document'
    | 'duplicate_document'
    | 'mismatched_data'
    | 'expired_document'
    | 'suspicious_pattern'
    | 'other'
  /** Description of the detected issue */
  description: string
  /** Confidence in this detection (0-1) */
  confidence: number
  /** Severity level */
  severity: 'low' | 'medium' | 'high' | 'critical'
}

/**
 * Fraud detection result
 */
export interface FraudDetectionResult {
  /** Overall fraud risk score (0-1, higher = more suspicious) */
  riskScore: number
  /** Risk level classification */
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  /** Detected fraud signals */
  signals: FraudSignal[]
  /** Whether document passes verification */
  passesVerification: boolean
  /** Reason for failure if applicable */
  failureReason?: string
  /** Processing metadata */
  metadata: {
    processingTimeMs: number
    provider: string
  }
}

// ============================================================================
// AI Service Interface
// ============================================================================

/**
 * AI Service Interface
 *
 * Defines the contract for AI-powered document operations.
 * Implementations should handle provider-specific details and
 * convert responses to domain types.
 */
export interface IAIService {
  /**
   * Analyze a document and extract structured data
   *
   * @param document - Document content for analysis
   * @returns Result containing analysis result or error
   */
  analyzeDocument(document: DocumentContent): Promise<Result<AIAnalysisResult, AIApiError>>

  /**
   * Classify a document image
   *
   * @param imageBuffer - The document image as a Buffer
   * @returns Result containing classification or error
   */
  classifyDocument(imageBuffer: Buffer): Promise<Result<DocumentClassification, AIApiError>>

  /**
   * Extract named entities from text
   *
   * @param text - The text to analyze
   * @returns Result containing extracted entities or error
   */
  extractEntities(text: string): Promise<Result<ExtractedEntities, AIApiError>>

  /**
   * Check if the AI service is properly configured
   *
   * @returns true if all required credentials are present
   */
  isConfigured(): boolean
}

/**
 * Extended AI Service Interface
 *
 * Optional extended interface with additional AI capabilities.
 */
export interface IAIServiceExtended extends IAIService {
  /**
   * Detect potential fraud signals in a document
   *
   * @param document - Document content to analyze
   * @param extractedData - Optional extracted data to validate
   * @param providedData - Optional user-provided data to compare
   * @returns Result containing fraud detection result or error
   */
  detectFraud(
    document: DocumentContent,
    extractedData?: Record<string, string>,
    providedData?: Record<string, string>
  ): Promise<Result<FraudDetectionResult, AIApiError>>

  /**
   * Extract raw text from a document image
   *
   * Uses AI vision capabilities for OCR.
   *
   * @param document - Document content
   * @returns Result containing extracted text or error
   */
  extractText(document: DocumentContent): Promise<Result<{ text: string; confidence: number }, AIApiError>>

  /**
   * Get the provider name
   */
  getProviderName(): string

  /**
   * Get provider status information
   */
  getStatus(): {
    name: string
    configured: boolean
  }
}
