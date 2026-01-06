/**
 * OCR Service Interface
 *
 * Domain-level interface for OCR (Optical Character Recognition) operations.
 * This interface defines the contract for external OCR providers
 * (e.g., Tesseract.js) and can be implemented by different adapters.
 *
 * Following Clean Architecture principles, this interface lives in the domain
 * layer so the application layer can depend on it without coupling to
 * infrastructure details.
 */

import { Result } from '@/domain/shared/types'
import { DomainError } from '@/domain/shared/types/result'
import { ErrorCodes } from '@/domain/shared/errors'

// ============================================================================
// OCR Error Types
// ============================================================================

/**
 * OCR Error codes
 */
export const OCR_ERROR_CODES = {
  UNSUPPORTED_FORMAT: 'OCR_UNSUPPORTED_FORMAT',
  IMAGE_TOO_LARGE: 'OCR_IMAGE_TOO_LARGE',
  IMAGE_TOO_SMALL: 'OCR_IMAGE_TOO_SMALL',
  PROCESSING_TIMEOUT: 'OCR_PROCESSING_TIMEOUT',
  ENGINE_ERROR: 'OCR_ENGINE_ERROR',
  LOW_QUALITY: 'OCR_LOW_QUALITY',
  UNKNOWN_ERROR: 'OCR_UNKNOWN_ERROR',
} as const

export type OCRErrorCode = (typeof OCR_ERROR_CODES)[keyof typeof OCR_ERROR_CODES]

/**
 * OCR Error
 */
export class OCRError extends DomainError {
  readonly code = ErrorCodes.EXTERNAL_SERVICE_ERROR
  readonly ocrErrorCode: OCRErrorCode
  readonly originalError?: unknown

  constructor(message: string, ocrErrorCode: OCRErrorCode = OCR_ERROR_CODES.UNKNOWN_ERROR, originalError?: unknown) {
    super(`OCR Service: ${message}`)
    this.ocrErrorCode = ocrErrorCode
    this.originalError = originalError
  }
}

// ============================================================================
// OCR DTOs - Domain-level data transfer objects
// ============================================================================

/**
 * Bounding box for text elements
 */
export interface TextBoundingBox {
  /** X coordinate (pixels from left) */
  x: number
  /** Y coordinate (pixels from top) */
  y: number
  /** Width in pixels */
  width: number
  /** Height in pixels */
  height: number
}

/**
 * Word with position information
 */
export interface ExtractedWord {
  /** The recognized text */
  text: string
  /** Confidence score (0-100) */
  confidence: number
  /** Bounding box */
  boundingBox: TextBoundingBox
}

/**
 * Paragraph of text
 */
export interface ExtractedParagraph {
  /** Full paragraph text */
  text: string
  /** Confidence score (0-100) */
  confidence: number
  /** Bounding box */
  boundingBox: TextBoundingBox
  /** Words in the paragraph */
  words: ExtractedWord[]
}

/**
 * Quality assessment of the OCR result
 */
export interface OCRQualityAssessment {
  /** Overall quality score (0-100) */
  overallScore: number
  /** Blur level (0 = sharp, 100 = very blurry) */
  blurLevel: number
  /** Contrast quality (0-100) */
  contrastScore: number
  /** Noise level (0 = clean, 100 = very noisy) */
  noiseLevel: number
  /** Quality issues detected */
  issues: string[]
}

/**
 * OCR result from text extraction
 */
export interface OCRResult {
  /** Full extracted text */
  text: string
  /** Overall confidence score (0-100) */
  confidence: number
  /** Words with positions (optional) */
  words?: ExtractedWord[]
  /** Paragraphs (optional) */
  paragraphs?: ExtractedParagraph[]
  /** Image dimensions */
  dimensions: {
    width: number
    height: number
  }
  /** Processing metadata */
  metadata: {
    /** Language used for recognition */
    language: string
    /** Processing time in milliseconds */
    processingTimeMs: number
    /** Whether preprocessing was applied */
    preprocessed: boolean
  }
  /** Quality assessment */
  quality?: OCRQualityAssessment
}

/**
 * OCR options for text extraction
 */
export interface OCROptions {
  /** Language for recognition (e.g., 'eng', 'fra') */
  language?: string
  /** Whether to include word-level positions */
  includeWords?: boolean
  /** Whether to include paragraph information */
  includeParagraphs?: boolean
  /** Timeout in milliseconds */
  timeout?: number
  /** Whether to preprocess the image */
  preprocess?: boolean
}

// ============================================================================
// OCR Service Interface
// ============================================================================

/**
 * OCR Service Interface
 *
 * Defines the contract for OCR operations.
 * Implementations should handle provider-specific details and
 * convert responses to domain types.
 */
export interface IOCRService {
  /**
   * Extract text from an image buffer
   *
   * @param imageBuffer - The image data as a Buffer
   * @param options - Optional OCR configuration
   * @returns Result containing OCR result or error
   */
  extractText(imageBuffer: Buffer, options?: OCROptions): Promise<Result<OCRResult, OCRError>>

  /**
   * Extract text from a document file path
   *
   * @param documentPath - Path to the document file
   * @param options - Optional OCR configuration
   * @returns Result containing OCR result or error
   */
  extractFromDocument(documentPath: string, options?: OCROptions): Promise<Result<OCRResult, OCRError>>

  /**
   * Check if the OCR service is properly configured
   *
   * @returns true if the service is ready to use
   */
  isConfigured(): boolean
}

/**
 * Extended OCR Service Interface
 *
 * Optional extended interface with additional OCR capabilities.
 */
export interface IOCRServiceExtended extends IOCRService {
  /**
   * Extract text from a PDF document
   *
   * Returns one OCRResult per page.
   *
   * @param pdfBuffer - The PDF data as a Buffer
   * @param options - Optional OCR configuration
   * @returns Result containing array of OCR results (one per page) or error
   */
  extractFromPDF(pdfBuffer: Buffer, options?: OCROptions): Promise<Result<OCRResult[], OCRError>>

  /**
   * Get confidence score from OCR result
   *
   * @param result - The OCR result to assess
   * @returns Confidence score (0-100)
   */
  getConfidence(result: OCRResult): number

  /**
   * Get processing statistics
   *
   * @returns Statistics about OCR processing
   */
  getStats(): {
    totalTasksProcessed: number
    averageProcessingTimeMs: number
    activeWorkers?: number
  }

  /**
   * Shutdown the OCR service and release resources
   */
  shutdown(): Promise<void>
}
