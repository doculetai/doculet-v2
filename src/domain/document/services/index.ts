/**
 * Document Services
 *
 * Domain interfaces for document processing services.
 * These interfaces define contracts for:
 * - OCR (Optical Character Recognition)
 * - AI-powered document analysis
 */

// OCR Service Interface
export {
  type IOCRService,
  type IOCRServiceExtended,
  type OCRResult,
  type OCROptions,
  type TextBoundingBox,
  type ExtractedWord,
  type ExtractedParagraph,
  type OCRQualityAssessment,
  OCRError,
  type OCRErrorCode,
  OCR_ERROR_CODES,
} from './ocr-service.interface'

// AI Service Interface
export {
  type IAIService,
  type IAIServiceExtended,
  type AIAnalysisResult,
  type DocumentContent,
  type DocumentClassification,
  type DocumentClassificationType,
  type ExtractedEntities,
  type ExtractedField,
  type FraudDetectionResult,
  type FraudSignal,
  AIApiError,
  type AIErrorCode,
  AI_ERROR_CODES,
} from './ai-service.interface'
