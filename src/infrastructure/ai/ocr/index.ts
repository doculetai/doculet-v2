/**
 * OCR Infrastructure Module
 *
 * Provides OCR capabilities using Tesseract.js for document text extraction.
 * Includes preprocessing, worker pool management, and quality assessment.
 */

// Types
export type {
  WordBoundingBox,
  OCRParagraph,
  OCRBlock,
  OCRResult,
  OCRQualityAssessment,
  OCRQualityIssue,
  OCRLanguage,
  OCRPreprocessingOptions,
  OCROptions,
  WorkerPoolStats,
} from './types';

export {
  OCRError,
  OCRErrorCode,
  PageSegmentationMode,
  OCREngineMode,
} from './types';

// Preprocessor
export { OCRPreprocessor } from './ocr-preprocessor';

// Tesseract Service
export {
  TesseractService,
  getTesseractService,
  shutdownTesseractService,
} from './tesseract-service';
