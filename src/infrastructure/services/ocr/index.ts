/**
 * OCR Service Module
 *
 * This module provides integration with Tesseract.js for:
 * - Text extraction from images
 * - Text extraction from PDF documents
 * - Quality assessment of OCR results
 *
 * Usage:
 * ```typescript
 * import { createOCRService, IOCRService } from '@/infrastructure/services/ocr'
 *
 * const ocrService = createOCRService()
 * const result = await ocrService.extractText(imageBuffer)
 * if (Result.isOk(result)) {
 *   const { text, confidence } = result.value
 *   // Use extracted text
 * }
 * ```
 *
 * Configuration:
 * - maxWorkers: Maximum number of Tesseract workers (default: 4)
 * - workerIdleTimeout: Timeout in ms before idle workers are terminated (default: 60000)
 */

// Adapter (domain service with Result types)
export {
  TesseractOCRService,
  createOCRService,
  createExtendedOCRService,
} from './tesseract-adapter'
