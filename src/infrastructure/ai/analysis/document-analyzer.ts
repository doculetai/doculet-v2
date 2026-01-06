/**
 * DocumentAnalyzer
 *
 * Main entry point for document verification. Coordinates OCR, AI analysis,
 * data extraction, and fraud detection to produce comprehensive analysis results.
 *
 * Pipeline: Document -> OCR -> AI Analysis -> Field Extraction -> Fraud Detection -> Result
 */

import { createHash } from 'crypto'
import type {
  AnalysisResult,
  AnalysisOptions,
  DocumentType,
  OCRResultData,
  DocumentQuality,
  AnalysisMetadata,
  AIAnalysisResponse,
  ExtractedField,
  FraudSignal,
} from './types'
import { DocumentType as DocType } from './types'
import { DataExtractor } from './data-extractor'
import { FraudDetector } from './fraud-detector'

/**
 * AI Provider interface for document analysis
 */
export interface IAIProvider {
  analyzeDocument(
    text: string,
    mimeType: string,
    options?: { expectedType?: DocumentType }
  ): Promise<AIAnalysisResponse>
  isAvailable(): Promise<boolean>
}

/**
 * OCR Service interface (Tesseract)
 */
export interface IOCRService {
  recognize(buffer: Buffer, options?: { language?: string }): Promise<OCRResultData>
}

/**
 * AI Provider Factory interface
 */
export interface IAIProviderFactory {
  getPrimaryProvider(): IAIProvider
  getFallbackProvider(): IAIProvider | null
}

/**
 * Default OCR result for fallback
 */
const EMPTY_OCR_RESULT: OCRResultData = {
  text: '',
  confidence: 0,
  words: [],
  lines: [],
  processingTimeMs: 0,
  language: 'unknown',
}

/**
 * Default analysis options
 */
const DEFAULT_OPTIONS: Required<AnalysisOptions> = {
  language: 'eng',
  skipFraudDetection: false,
  skipAIAnalysis: false,
  minConfidence: 50,
  fieldsToExtract: [],
  expectedDocumentType: DocType.OTHER,
  enhancedFraudDetection: false,
  timeout: 60000,
  debug: false,
}

/**
 * Pipeline version for tracking
 */
const PIPELINE_VERSION = '1.0.0'

/**
 * DocumentAnalyzer - Coordinates OCR and AI for document verification
 */
export class DocumentAnalyzer {
  private readonly aiProviderFactory: IAIProviderFactory
  private readonly ocrService: IOCRService
  private readonly dataExtractor: DataExtractor
  private readonly fraudDetector: FraudDetector

  constructor(
    aiProviderFactory: IAIProviderFactory,
    ocrService: IOCRService
  ) {
    this.aiProviderFactory = aiProviderFactory
    this.ocrService = ocrService
    this.dataExtractor = new DataExtractor()
    this.fraudDetector = new FraudDetector()
  }

  /**
   * Analyze a document buffer and return comprehensive results
   */
  async analyze(
    documentBuffer: Buffer,
    mimeType: string,
    options: AnalysisOptions = {}
  ): Promise<AnalysisResult> {
    const startTime = Date.now()
    const opts = { ...DEFAULT_OPTIONS, ...options }

    // Generate document hash for deduplication
    const documentHash = this.generateDocumentHash(documentBuffer)

    try {
      // Step 1: OCR Processing
      const ocrStartTime = Date.now()
      const ocrResult = await this.performOCR(documentBuffer, opts)
      const ocrTimeMs = Date.now() - ocrStartTime

      if (opts.debug) {
        // Debug output - using warn as console.log is disallowed by lint
        console.warn('[DocumentAnalyzer] OCR completed', {
          confidence: ocrResult.confidence,
          wordCount: ocrResult.words.length,
          timeMs: ocrTimeMs,
        })
      }

      // Check OCR quality
      if (ocrResult.confidence < opts.minConfidence && !opts.skipAIAnalysis) {
        console.warn('[DocumentAnalyzer] Low OCR confidence', {
          confidence: ocrResult.confidence,
          threshold: opts.minConfidence,
        })
      }

      // Step 2: AI Analysis (if not skipped)
      let aiAnalysis: AIAnalysisResponse | undefined
      let aiTimeMs = 0

      if (!opts.skipAIAnalysis && ocrResult.text.trim()) {
        const aiStartTime = Date.now()
        aiAnalysis = await this.performAIAnalysis(ocrResult.text, mimeType, opts)
        aiTimeMs = Date.now() - aiStartTime

        if (opts.debug) {
          console.warn('[DocumentAnalyzer] AI analysis completed', {
            documentType: aiAnalysis?.classification.type,
            confidence: aiAnalysis?.classification.confidence,
            timeMs: aiTimeMs,
          })
        }
      }

      // Step 3: Determine document type
      const { documentType, documentTypeConfidence } = this.determineDocumentType(
        ocrResult,
        aiAnalysis,
        opts.expectedDocumentType
      )

      // Step 4: Extract fields based on document type
      const fields = this.extractFields(ocrResult, documentType, aiAnalysis)

      // Step 5: Fraud detection (if not skipped)
      let fraudSignals: FraudSignal[] = []
      let fraudDetectionTimeMs = 0

      if (!opts.skipFraudDetection) {
        const fraudStartTime = Date.now()
        const extractedData = this.getExtractedDataForType(ocrResult.text, ocrResult, documentType)
        fraudSignals = this.fraudDetector.detectFraudSignals(
          ocrResult,
          extractedData,
          documentType
        )
        fraudDetectionTimeMs = Date.now() - fraudStartTime

        if (opts.debug) {
          console.warn('[DocumentAnalyzer] Fraud detection completed', {
            signalsFound: fraudSignals.length,
            timeMs: fraudDetectionTimeMs,
          })
        }
      }

      // Step 6: Assess document quality
      const quality = this.assessDocumentQuality(ocrResult, fraudSignals)

      // Step 7: Calculate overall confidence
      const overallConfidence = this.calculateOverallConfidence(
        ocrResult.confidence,
        documentTypeConfidence,
        fields,
        fraudSignals,
        quality
      )

      const totalTimeMs = Date.now() - startTime

      // Build metadata
      const metadata: AnalysisMetadata = {
        totalTimeMs,
        ocrTimeMs,
        aiTimeMs,
        fraudDetectionTimeMs,
        timestamp: new Date(),
        pipelineVersion: PIPELINE_VERSION,
        documentHash,
        fileSizeBytes: documentBuffer.length,
        mimeType,
      }

      return {
        success: true,
        documentType,
        documentTypeConfidence,
        fields,
        fraudSignals,
        overallConfidence,
        ocrResult,
        quality,
        aiAnalysis,
        metadata,
      }
    } catch (error) {
      const totalTimeMs = Date.now() - startTime
      console.error('[DocumentAnalyzer] Analysis failed', error)

      return {
        success: false,
        documentType: DocType.OTHER,
        documentTypeConfidence: 0,
        fields: [],
        fraudSignals: [],
        overallConfidence: 0,
        ocrResult: EMPTY_OCR_RESULT,
        quality: {
          score: 0,
          resolution: 'low',
          clarity: 'blurry',
          issues: ['Analysis failed'],
        },
        metadata: {
          totalTimeMs,
          ocrTimeMs: 0,
          aiTimeMs: 0,
          fraudDetectionTimeMs: 0,
          timestamp: new Date(),
          pipelineVersion: PIPELINE_VERSION,
          documentHash,
          fileSizeBytes: documentBuffer.length,
          mimeType,
        },
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }
    }
  }

  /**
   * Perform OCR on document buffer
   */
  private async performOCR(
    buffer: Buffer,
    options: Required<AnalysisOptions>
  ): Promise<OCRResultData> {
    try {
      return await this.ocrService.recognize(buffer, {
        language: options.language,
      })
    } catch (error) {
      console.error('[DocumentAnalyzer] OCR failed', error)
      return EMPTY_OCR_RESULT
    }
  }

  /**
   * Perform AI analysis on extracted text
   */
  private async performAIAnalysis(
    text: string,
    mimeType: string,
    options: Required<AnalysisOptions>
  ): Promise<AIAnalysisResponse | undefined> {
    const primaryProvider = this.aiProviderFactory.getPrimaryProvider()

    try {
      // Try primary provider first
      if (await primaryProvider.isAvailable()) {
        return await primaryProvider.analyzeDocument(text, mimeType, {
          expectedType: options.expectedDocumentType,
        })
      }

      // Fall back to secondary provider
      const fallbackProvider = this.aiProviderFactory.getFallbackProvider()
      if (fallbackProvider && (await fallbackProvider.isAvailable())) {
        console.warn('[DocumentAnalyzer] Using fallback AI provider')
        return await fallbackProvider.analyzeDocument(text, mimeType, {
          expectedType: options.expectedDocumentType,
        })
      }

      console.warn('[DocumentAnalyzer] No AI provider available')
      return undefined
    } catch (error) {
      console.error('[DocumentAnalyzer] AI analysis failed', error)

      // Try fallback on error
      const fallbackProvider = this.aiProviderFactory.getFallbackProvider()
      if (fallbackProvider) {
        try {
          if (await fallbackProvider.isAvailable()) {
            console.warn('[DocumentAnalyzer] Retrying with fallback AI provider')
            return await fallbackProvider.analyzeDocument(text, mimeType, {
              expectedType: options.expectedDocumentType,
            })
          }
        } catch (fallbackError) {
          console.error('[DocumentAnalyzer] Fallback AI provider also failed', fallbackError)
        }
      }

      return undefined
    }
  }

  /**
   * Determine document type from OCR and AI results
   */
  private determineDocumentType(
    ocrResult: OCRResultData,
    aiAnalysis: AIAnalysisResponse | undefined,
    expectedType: DocumentType
  ): { documentType: DocumentType; documentTypeConfidence: number } {
    // If AI analysis provided a type with high confidence, use it
    if (aiAnalysis?.classification && aiAnalysis.classification.confidence >= 80) {
      return {
        documentType: aiAnalysis.classification.type,
        documentTypeConfidence: aiAnalysis.classification.confidence,
      }
    }

    // Try to infer from OCR text patterns
    const inferredType = this.inferDocumentTypeFromText(ocrResult.text)
    if (inferredType.documentTypeConfidence >= 70) {
      return inferredType
    }

    // If AI gave a lower confidence result, prefer it over inference
    if (aiAnalysis?.classification && aiAnalysis.classification.confidence >= 50) {
      return {
        documentType: aiAnalysis.classification.type,
        documentTypeConfidence: aiAnalysis.classification.confidence,
      }
    }

    // Fall back to expected type or OTHER
    if (expectedType !== DocType.OTHER) {
      return {
        documentType: expectedType,
        documentTypeConfidence: 40,
      }
    }

    return inferredType.documentTypeConfidence > 30
      ? inferredType
      : { documentType: DocType.OTHER, documentTypeConfidence: 0 }
  }

  /**
   * Infer document type from OCR text patterns
   */
  private inferDocumentTypeFromText(
    text: string
  ): { documentType: DocumentType; documentTypeConfidence: number } {
    const lowerText = text.toLowerCase()

    // Transcript indicators
    const transcriptPatterns = [
      'transcript',
      'academic record',
      'course',
      'grade',
      'gpa',
      'cgpa',
      'semester',
      'credit',
      'registrar',
      'dean',
      'faculty',
    ]
    const transcriptScore = this.calculatePatternScore(lowerText, transcriptPatterns)

    // Bank statement indicators
    const bankPatterns = [
      'bank statement',
      'account statement',
      'account number',
      'balance',
      'transaction',
      'credit',
      'debit',
      'withdrawal',
      'deposit',
      'opening balance',
      'closing balance',
    ]
    const bankScore = this.calculatePatternScore(lowerText, bankPatterns)

    // Employment letter indicators
    const employmentPatterns = [
      'employment',
      'letter of employment',
      'confirmation of employment',
      'employer',
      'employee',
      'salary',
      'position',
      'job title',
      'date of employment',
      'human resources',
    ]
    const employmentScore = this.calculatePatternScore(lowerText, employmentPatterns)

    // Payslip indicators
    const payslipPatterns = [
      'payslip',
      'pay slip',
      'salary slip',
      'paycheck',
      'gross pay',
      'net pay',
      'basic salary',
      'deductions',
      'allowance',
      'paye',
      'tax',
      'pension',
    ]
    const payslipScore = this.calculatePatternScore(lowerText, payslipPatterns)

    // ID document indicators
    const idPatterns = [
      'passport',
      'national id',
      'identity card',
      'driver',
      'license',
      'date of birth',
      'place of birth',
      'nationality',
      'nin',
      'bvn',
      'voter',
    ]
    const idScore = this.calculatePatternScore(lowerText, idPatterns)

    // Certificate indicators
    const certificatePatterns = [
      'certificate',
      'certify',
      'hereby certify',
      'awarded',
      'conferred',
      'degree',
      'diploma',
      'completion',
      'achievement',
    ]
    const certificateScore = this.calculatePatternScore(lowerText, certificatePatterns)

    // Find the highest scoring type
    const scores: Array<{ type: DocumentType; score: number }> = [
      { type: DocType.TRANSCRIPT, score: transcriptScore },
      { type: DocType.BANK_STATEMENT, score: bankScore },
      { type: DocType.EMPLOYMENT_LETTER, score: employmentScore },
      { type: DocType.PAYSLIP, score: payslipScore },
      { type: DocType.ID_DOCUMENT, score: idScore },
      { type: DocType.CERTIFICATE, score: certificateScore },
    ]

    const sorted = scores.sort((a, b) => b.score - a.score)
    const best = sorted[0]

    if (!best) {
      return { documentType: DocType.OTHER, documentTypeConfidence: 0 }
    }

    // Convert score to confidence (normalize to 0-100)
    const documentTypeConfidence = Math.min(best.score * 10, 100)

    return {
      documentType: best.score > 0 ? best.type : DocType.OTHER,
      documentTypeConfidence,
    }
  }

  /**
   * Calculate pattern matching score
   */
  private calculatePatternScore(text: string, patterns: string[]): number {
    let score = 0
    for (const pattern of patterns) {
      const regex = new RegExp(pattern, 'gi')
      const matches = text.match(regex)
      if (matches) {
        score += matches.length
      }
    }
    return score
  }

  /**
   * Extract fields based on document type
   */
  private extractFields(
    ocrResult: OCRResultData,
    documentType: DocumentType,
    aiAnalysis?: AIAnalysisResponse
  ): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract fields from AI analysis
    if (aiAnalysis?.entities) {
      for (const entity of aiAnalysis.entities) {
        fields.push({
          name: entity.type,
          value: entity.value,
          confidence: entity.confidence,
          dataType: this.inferDataType(entity.value),
        })
      }
    }

    // Extract type-specific fields
    const extractedData = this.getExtractedDataForType(ocrResult.text, ocrResult, documentType)

    // Convert extracted data to fields
    this.addFieldsFromExtractedData(fields, extractedData, documentType)

    // Deduplicate fields (prefer higher confidence)
    return this.deduplicateFields(fields)
  }

  /**
   * Get extracted data based on document type
   */
  private getExtractedDataForType(
    text: string,
    ocrResult: OCRResultData,
    documentType: DocumentType
  ): unknown {
    switch (documentType) {
      case DocType.TRANSCRIPT:
        return this.dataExtractor.extractFromTranscript(text, ocrResult)
      case DocType.BANK_STATEMENT:
        return this.dataExtractor.extractFromBankStatement(text)
      case DocType.PAYSLIP:
        return this.dataExtractor.extractFromPayslip(text)
      case DocType.ID_DOCUMENT:
        return this.dataExtractor.extractFromIDDocument(text)
      default:
        return {}
    }
  }

  /**
   * Add fields from extracted data
   */
  private addFieldsFromExtractedData(
    fields: ExtractedField[],
    data: unknown,
    _documentType: DocumentType
  ): void {
    if (!data || typeof data !== 'object') return

    const record = data as Record<string, unknown>

    for (const [key, value] of Object.entries(record)) {
      if (value === undefined || value === null) continue
      if (Array.isArray(value)) continue // Skip arrays for now

      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value)

      // Check if field already exists with higher confidence
      const existing = fields.find((f) => f.name === key)
      if (existing && existing.confidence >= 70) continue

      fields.push({
        name: key,
        value: stringValue,
        confidence: 75, // Default confidence for pattern-extracted fields
        dataType: this.inferDataType(stringValue),
      })
    }
  }

  /**
   * Infer data type from value
   */
  private inferDataType(value: string): ExtractedField['dataType'] {
    // Check for date patterns
    if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(value)) return 'date'
    if (/^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/.test(value)) return 'date'

    // Check for currency
    if (/^[NGN$#\u20A6]?\s*[\d,]+\.?\d*$/.test(value)) return 'currency'

    // Check for number
    if (/^[\d,]+\.?\d*$/.test(value)) return 'number'

    // Check for boolean
    if (/^(true|false|yes|no)$/i.test(value)) return 'boolean'

    return 'string'
  }

  /**
   * Deduplicate fields, keeping higher confidence values
   */
  private deduplicateFields(fields: ExtractedField[]): ExtractedField[] {
    const fieldMap = new Map<string, ExtractedField>()

    for (const field of fields) {
      const existing = fieldMap.get(field.name)
      if (!existing || field.confidence > existing.confidence) {
        fieldMap.set(field.name, field)
      }
    }

    return Array.from(fieldMap.values())
  }

  /**
   * Assess document quality
   */
  private assessDocumentQuality(
    ocrResult: OCRResultData,
    fraudSignals: FraudSignal[]
  ): DocumentQuality {
    const issues: string[] = []

    // Assess based on OCR confidence
    let score = ocrResult.confidence

    // Reduce score for fraud signals
    for (const signal of fraudSignals) {
      switch (signal.severity) {
        case 'critical':
          score -= 20
          break
        case 'high':
          score -= 10
          break
        case 'medium':
          score -= 5
          break
        case 'low':
          score -= 2
          break
      }
    }

    // Check for low confidence words (indicates poor quality regions)
    const lowConfidenceWords = ocrResult.words.filter((w) => w.confidence < 60).length
    const totalWords = ocrResult.words.length
    const lowConfidenceRatio = totalWords > 0 ? lowConfidenceWords / totalWords : 0

    if (lowConfidenceRatio > 0.3) {
      score -= 15
      issues.push('Many words with low OCR confidence')
    }

    // Determine resolution (based on word count and confidence)
    let resolution: DocumentQuality['resolution'] = 'medium'
    if (ocrResult.confidence >= 90 && totalWords > 100) {
      resolution = 'high'
    } else if (ocrResult.confidence < 60 || totalWords < 20) {
      resolution = 'low'
      issues.push('Low resolution or insufficient text')
    }

    // Determine clarity
    let clarity: DocumentQuality['clarity'] = 'clear'
    if (ocrResult.confidence >= 85) {
      clarity = 'very_clear'
    } else if (ocrResult.confidence < 60) {
      clarity = 'blurry'
      issues.push('Document appears blurry or unclear')
    }

    // Add issues from fraud signals
    for (const signal of fraudSignals) {
      if (signal.severity === 'critical' || signal.severity === 'high') {
        issues.push(signal.description)
      }
    }

    return {
      score: Math.max(0, Math.min(100, score)),
      resolution,
      clarity,
      issues,
    }
  }

  /**
   * Calculate overall confidence score
   */
  private calculateOverallConfidence(
    ocrConfidence: number,
    documentTypeConfidence: number,
    fields: ExtractedField[],
    fraudSignals: FraudSignal[],
    quality: DocumentQuality
  ): number {
    // Base confidence from OCR
    let confidence = ocrConfidence * 0.3

    // Add document type confidence
    confidence += documentTypeConfidence * 0.2

    // Add field extraction confidence
    if (fields.length > 0) {
      const avgFieldConfidence =
        fields.reduce((sum, f) => sum + f.confidence, 0) / fields.length
      confidence += avgFieldConfidence * 0.25
    }

    // Add quality score
    confidence += quality.score * 0.15

    // Penalty for fraud signals
    let fraudPenalty = 0
    for (const signal of fraudSignals) {
      switch (signal.severity) {
        case 'critical':
          fraudPenalty += 25
          break
        case 'high':
          fraudPenalty += 15
          break
        case 'medium':
          fraudPenalty += 8
          break
        case 'low':
          fraudPenalty += 3
          break
      }
    }

    confidence -= Math.min(fraudPenalty, 50) // Cap penalty at 50%

    // Bonus for having key fields extracted
    if (fields.length >= 5) {
      confidence += 5
    }
    if (fields.length >= 10) {
      confidence += 5
    }

    return Math.max(0, Math.min(100, Math.round(confidence)))
  }

  /**
   * Generate hash for document deduplication
   */
  private generateDocumentHash(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex').slice(0, 32)
  }
}

/**
 * Factory function to create DocumentAnalyzer
 */
export function createDocumentAnalyzer(
  aiProviderFactory: IAIProviderFactory,
  ocrService: IOCRService
): DocumentAnalyzer {
  return new DocumentAnalyzer(aiProviderFactory, ocrService)
}
