/**
 * Tesseract OCR Domain Adapter
 *
 * Service layer that wraps the TesseractService to implement
 * the domain IOCRService interface. This protects the domain
 * from infrastructure-specific details.
 */

import { Result } from '@/domain/shared/types'
import * as fs from 'fs/promises'
import type {
  IOCRService,
  IOCRServiceExtended,
  OCRResult as DomainOCRResult,
  OCROptions as DomainOCROptions,
  OCRError as DomainOCRError,
} from '@/domain/document/services'
import { OCRError, OCR_ERROR_CODES } from '@/domain/document/services'
import {
  TesseractService,
  getTesseractService,
  shutdownTesseractService,
} from '@/infrastructure/ai/ocr/tesseract-service'
import type { OCRResult as InfraOCRResult, OCROptions as InfraOCROptions } from '@/infrastructure/ai/ocr/types'
import { OCRError as InfraOCRError, OCRErrorCode as InfraOCRErrorCode } from '@/infrastructure/ai/ocr/types'

/**
 * Tesseract implementation of OCR service
 *
 * Implements the domain-level IOCRService interface to provide
 * dependency inversion - the domain layer defines the interface,
 * and this infrastructure adapter implements it.
 */
export class TesseractOCRService implements IOCRServiceExtended {
  private readonly tesseract: TesseractService

  constructor(options?: { maxWorkers?: number; workerIdleTimeout?: number }) {
    this.tesseract = getTesseractService(options)
  }

  /**
   * Check if the service is properly configured
   */
  isConfigured(): boolean {
    // Tesseract.js doesn't require API keys, it's always "configured"
    return true
  }

  /**
   * Extract text from an image buffer
   */
  async extractText(
    imageBuffer: Buffer,
    options?: DomainOCROptions
  ): Promise<Result<DomainOCRResult, DomainOCRError>> {
    try {
      const infraOptions = this.translateOptions(options)
      const infraResult = await this.tesseract.extractText(imageBuffer, infraOptions)
      const domainResult = this.translateResult(infraResult)
      return Result.ok(domainResult)
    } catch (error) {
      const ocrError = this.translateError(error)
      return Result.fail(ocrError)
    }
  }

  /**
   * Extract text from a document file path
   */
  async extractFromDocument(
    documentPath: string,
    options?: DomainOCROptions
  ): Promise<Result<DomainOCRResult, DomainOCRError>> {
    try {
      const buffer = await fs.readFile(documentPath)
      return this.extractText(buffer, options)
    } catch (error) {
      if (error instanceof Error && error.message.includes('ENOENT')) {
        return Result.fail(
          new OCRError('Document file not found', OCR_ERROR_CODES.UNKNOWN_ERROR, error)
        )
      }
      const ocrError = this.translateError(error)
      return Result.fail(ocrError)
    }
  }

  // ==========================================================================
  // Extended Methods (IOCRServiceExtended)
  // ==========================================================================

  /**
   * Extract text from a PDF document
   */
  async extractFromPDF(
    pdfBuffer: Buffer,
    options?: DomainOCROptions
  ): Promise<Result<DomainOCRResult[], DomainOCRError>> {
    try {
      const infraOptions = this.translateOptions(options)
      const infraResults = await this.tesseract.extractFromPDF(pdfBuffer, infraOptions)
      const domainResults = infraResults.map(r => this.translateResult(r))
      return Result.ok(domainResults)
    } catch (error) {
      const ocrError = this.translateError(error)
      return Result.fail(ocrError)
    }
  }

  /**
   * Get confidence score from OCR result
   */
  getConfidence(result: DomainOCRResult): number {
    return result.confidence
  }

  /**
   * Get processing statistics
   */
  getStats(): {
    totalTasksProcessed: number
    averageProcessingTimeMs: number
    activeWorkers?: number
  } {
    const stats = this.tesseract.getPoolStats()
    return {
      totalTasksProcessed: stats.totalTasksProcessed,
      averageProcessingTimeMs: stats.averageProcessingTimeMs,
      activeWorkers: stats.activeWorkers,
    }
  }

  /**
   * Shutdown the OCR service and release resources
   */
  async shutdown(): Promise<void> {
    await shutdownTesseractService()
  }

  // ==========================================================================
  // Private Translation Methods
  // ==========================================================================

  /**
   * Translate domain options to infrastructure options
   */
  private translateOptions(options?: DomainOCROptions): InfraOCROptions | undefined {
    if (!options) return undefined

    return {
      language: options.language as InfraOCROptions['language'],
      timeout: options.timeout,
      includeWordBoxes: options.includeWords,
      includeParagraphs: options.includeParagraphs,
      preprocessing: options.preprocess
        ? {
            enhanceContrast: true,
            removeNoise: true,
            sharpen: true,
          }
        : undefined,
    }
  }

  /**
   * Translate infrastructure result to domain result
   */
  private translateResult(infraResult: InfraOCRResult): DomainOCRResult {
    return {
      text: infraResult.text,
      confidence: infraResult.confidence,
      words: infraResult.words?.map(w => ({
        text: w.text,
        confidence: w.confidence,
        boundingBox: {
          x: w.x,
          y: w.y,
          width: w.width,
          height: w.height,
        },
      })),
      paragraphs: infraResult.paragraphs?.map(p => ({
        text: p.text,
        confidence: p.confidence,
        boundingBox: p.bbox,
        words: p.words.map(w => ({
          text: w.text,
          confidence: w.confidence,
          boundingBox: {
            x: w.x,
            y: w.y,
            width: w.width,
            height: w.height,
          },
        })),
      })),
      dimensions: infraResult.dimensions,
      metadata: {
        language: infraResult.metadata.language,
        processingTimeMs: infraResult.metadata.processingTimeMs,
        preprocessed: infraResult.metadata.preprocessed,
      },
      quality: infraResult.quality
        ? {
            overallScore: infraResult.quality.overallScore,
            blurLevel: infraResult.quality.blurLevel,
            contrastScore: infraResult.quality.contrastScore,
            noiseLevel: infraResult.quality.noiseLevel,
            issues: infraResult.quality.issues.map(i => i.description),
          }
        : undefined,
    }
  }

  /**
   * Translate infrastructure error to domain error
   */
  private translateError(error: unknown): OCRError {
    if (error instanceof InfraOCRError) {
      const domainCode = this.translateErrorCode(error.code)
      return new OCRError(error.message, domainCode, error)
    }

    if (error instanceof Error) {
      return new OCRError(error.message, OCR_ERROR_CODES.UNKNOWN_ERROR, error)
    }

    return new OCRError('Unknown OCR error', OCR_ERROR_CODES.UNKNOWN_ERROR, error)
  }

  /**
   * Translate infrastructure error code to domain error code
   */
  private translateErrorCode(infraCode: InfraOCRErrorCode): typeof OCR_ERROR_CODES[keyof typeof OCR_ERROR_CODES] {
    const mapping: Record<string, typeof OCR_ERROR_CODES[keyof typeof OCR_ERROR_CODES]> = {
      UNSUPPORTED_FORMAT: OCR_ERROR_CODES.UNSUPPORTED_FORMAT,
      IMAGE_TOO_LARGE: OCR_ERROR_CODES.IMAGE_TOO_LARGE,
      IMAGE_TOO_SMALL: OCR_ERROR_CODES.IMAGE_TOO_SMALL,
      TIMEOUT: OCR_ERROR_CODES.PROCESSING_TIMEOUT,
      ENGINE_ERROR: OCR_ERROR_CODES.ENGINE_ERROR,
      WORKER_INIT_FAILED: OCR_ERROR_CODES.ENGINE_ERROR,
      PREPROCESSING_FAILED: OCR_ERROR_CODES.ENGINE_ERROR,
      PDF_PARSE_ERROR: OCR_ERROR_CODES.ENGINE_ERROR,
      MEMORY_ERROR: OCR_ERROR_CODES.ENGINE_ERROR,
      LANGUAGE_NOT_AVAILABLE: OCR_ERROR_CODES.UNKNOWN_ERROR,
    }

    return mapping[infraCode] || OCR_ERROR_CODES.UNKNOWN_ERROR
  }
}

/**
 * Create a Tesseract OCR service instance
 *
 * Returns an implementation of the domain IOCRService interface.
 */
export function createOCRService(options?: {
  maxWorkers?: number
  workerIdleTimeout?: number
}): IOCRService {
  return new TesseractOCRService(options)
}

/**
 * Create a Tesseract OCR service instance with extended capabilities
 *
 * Returns an implementation of the domain IOCRServiceExtended interface.
 */
export function createExtendedOCRService(options?: {
  maxWorkers?: number
  workerIdleTimeout?: number
}): IOCRServiceExtended {
  return new TesseractOCRService(options)
}
