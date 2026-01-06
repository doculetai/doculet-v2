/**
 * Analyze Document Function
 *
 * Triggered when a document is uploaded. Performs document analysis including:
 * - Download document from Supabase storage
 * - OCR (Optical Character Recognition) using Tesseract
 * - AI-powered document analysis and classification
 * - Data extraction based on document type
 * - Fraud detection
 * - Update document with analysis results via mediator
 *
 * Uses Inngest for durability - retries automatically on failure.
 */

import { inngest } from '../../client'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { getTesseractService } from '@/infrastructure/ai/ocr'
import {
  createDocumentAnalyzer,
  type IAIProviderFactory,
  type IOCRService,
} from '@/infrastructure/ai/analysis/document-analyzer'
import { getAIProviderFactory } from '@/infrastructure/ai/providers'
import type { AnalysisResult, DocumentType } from '@/infrastructure/ai/analysis/types'
import type { OCRResult } from '@/infrastructure/ai/ocr/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { DocumentSupabaseRepository } from '@/infrastructure/persistence/supabase/document-repository'
import { Result } from '@/domain/shared/types'

/**
 * Storage bucket name for documents
 */
const DOCUMENTS_BUCKET = 'documents'

/**
 * Map mime types to determine if OCR is needed
 */
const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/tiff', 'image/bmp']
const PDF_MIME_TYPE = 'application/pdf'

/**
 * Adapter to convert TesseractService to IOCRService interface expected by DocumentAnalyzer
 */
function createOCRServiceAdapter(): IOCRService {
  const tesseract = getTesseractService()

  return {
    async recognize(buffer: Buffer, options?: { language?: string }) {
      const result: OCRResult = await tesseract.extractText(buffer, {
        language: (options?.language as 'eng' | 'fra' | 'eng+fra' | 'deu' | 'spa' | 'ita') || 'eng',
      })

      // Convert OCRResult to OCRResultData expected by DocumentAnalyzer
      return {
        text: result.text,
        confidence: result.confidence,
        words: result.words.map((w) => ({
          text: w.text,
          confidence: w.confidence,
          boundingBox: {
            x: w.x,
            y: w.y,
            width: w.width,
            height: w.height,
          },
        })),
        lines: result.paragraphs.flatMap((p) =>
          p.lines.map((l) => ({
            text: l.text,
            confidence: 0,
            boundingBox: l.bbox,
            words: l.words.map((w) => ({
              text: w.text,
              confidence: w.confidence,
              boundingBox: {
                x: w.x,
                y: w.y,
                width: w.width,
                height: w.height,
              },
            })),
          }))
        ),
        processingTimeMs: result.metadata.processingTimeMs,
        language: result.metadata.language,
      }
    },
  }
}

/**
 * Adapter to convert AIProviderFactory to IAIProviderFactory interface
 */
function createAIProviderFactoryAdapter(): IAIProviderFactory {
  const factory = getAIProviderFactory()

  const createProviderAdapter = (provider: ReturnType<typeof factory.getAvailableProvider>) => {
    if (!provider) {
      return {
        async analyzeDocument() {
          return {
            classification: {
              type: 'other' as DocumentType,
              confidence: 0,
            },
            entities: [],
            summary: 'No AI provider available',
            findings: [],
            issues: ['No AI provider configured'],
            recommendations: ['Configure ANTHROPIC_API_KEY or OPENAI_API_KEY'],
          }
        },
        async isAvailable() {
          return false
        },
      }
    }

    return {
      async analyzeDocument(
        text: string,
        mimeType: string,
        options?: { expectedType?: DocumentType }
      ) {
        const response = await factory.analyzeWithFallback({
          imageBase64: Buffer.from(text).toString('base64'),
          mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf',
          expectedDocumentType: options?.expectedType
            ? mapDocumentTypeToProvider(options.expectedType)
            : undefined,
        })

        if (!response.success || !response.result) {
          return {
            classification: {
              type: 'other' as DocumentType,
              confidence: 0,
            },
            entities: [],
            summary: response.error || 'Analysis failed',
            findings: [],
            issues: [response.error || 'Unknown error'],
            recommendations: [],
          }
        }

        return {
          classification: {
            type: mapProviderDocumentType(response.result.documentType),
            confidence: response.result.documentTypeConfidence * 100,
          },
          entities: response.result.extractedFields.map((f) => ({
            type: f.fieldName,
            value: f.value,
            confidence: f.confidence * 100,
          })),
          summary: `Document analyzed as ${response.result.documentType}`,
          findings: response.result.quality.issues || [],
          issues: response.result.quality.issues || [],
          recommendations: [],
        }
      },
      async isAvailable() {
        return provider.isConfigured()
      },
    }
  }

  return {
    getPrimaryProvider() {
      return createProviderAdapter(factory.getPrimaryProvider())
    },
    getFallbackProvider() {
      const fallback = factory.getFallbackProvider()
      return fallback ? createProviderAdapter(fallback) : null
    },
  }
}

/**
 * Map internal DocumentType to provider DocumentType
 */
function mapDocumentTypeToProvider(
  type: DocumentType
): 'passport' | 'national_id' | 'drivers_license' | 'utility_bill' | 'bank_statement' | 'academic_transcript' | 'admission_letter' | 'proof_of_address' | 'other' {
  const mapping: Record<string, string> = {
    transcript: 'academic_transcript',
    bank_statement: 'bank_statement',
    employment_letter: 'other',
    certificate: 'other',
    payslip: 'other',
    id_document: 'national_id',
    other: 'other',
  }
  return (mapping[type] || 'other') as 'passport' | 'national_id' | 'drivers_license' | 'utility_bill' | 'bank_statement' | 'academic_transcript' | 'admission_letter' | 'proof_of_address' | 'other'
}

/**
 * Map provider DocumentType back to internal DocumentType
 */
function mapProviderDocumentType(type: string): DocumentType {
  const mapping: Record<string, DocumentType> = {
    academic_transcript: 'transcript' as DocumentType,
    bank_statement: 'bank_statement' as DocumentType,
    national_id: 'id_document' as DocumentType,
    passport: 'id_document' as DocumentType,
    drivers_license: 'id_document' as DocumentType,
    utility_bill: 'other' as DocumentType,
    proof_of_address: 'other' as DocumentType,
    admission_letter: 'other' as DocumentType,
    other: 'other' as DocumentType,
  }
  return mapping[type] || ('other' as DocumentType)
}

/**
 * Determine if OCR is needed based on mime type
 */
function needsOCR(mimeType: string): boolean {
  return IMAGE_MIME_TYPES.includes(mimeType) || mimeType === PDF_MIME_TYPE
}

/**
 * Download document from Supabase storage
 */
async function downloadDocument(
  storagePath: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  const supabase = createAdminClient()

  // Download file from storage
  const { data, error } = await supabase.storage.from(DOCUMENTS_BUCKET).download(storagePath)

  if (error) {
    throw new Error(`Failed to download document: ${error.message}`)
  }

  if (!data) {
    throw new Error('No data returned from storage')
  }

  // Convert blob to buffer
  const arrayBuffer = await data.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  // Determine mime type from the blob or path
  const mimeType = data.type || getMimeTypeFromPath(storagePath)

  return { buffer, mimeType }
}

/**
 * Get mime type from file path extension
 */
function getMimeTypeFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase()
  const mimeTypes: Record<string, string> = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    tiff: 'image/tiff',
    tif: 'image/tiff',
    bmp: 'image/bmp',
  }
  return mimeTypes[ext || ''] || 'application/octet-stream'
}

/**
 * Get storage path from document record
 */
async function getDocumentStoragePath(documentId: string): Promise<{
  storagePath: string
  mimeType: string
  documentName: string
}> {
  const supabase = createAdminClient()
  const repository = new DocumentSupabaseRepository(supabase)

  const docIdResult = DocumentId.create(documentId)
  if (!Result.isOk(docIdResult)) {
    throw new Error(`Invalid document ID: ${documentId}`)
  }

  const documentResult = await repository.findById(docIdResult.value)
  if (!Result.isOk(documentResult)) {
    throw new Error(`Document not found: ${documentId}`)
  }

  const document = documentResult.value
  const currentVersion = document.currentVersion

  return {
    storagePath: currentVersion.storageKey,
    mimeType: currentVersion.mimeType,
    documentName: document.name || currentVersion.fileName,
  }
}

/**
 * Update document with analysis results
 */
async function updateDocumentWithAnalysis(
  documentId: string,
  analysisResult: AnalysisResult
): Promise<void> {
  const supabase = createAdminClient()

  // Prepare extracted data for storage
  const extractedData = {
    documentType: analysisResult.documentType,
    confidence: analysisResult.overallConfidence,
    extractedAt: new Date().toISOString(),
    aiModel: analysisResult.metadata.pipelineVersion,
    rawText: analysisResult.ocrResult.text,
    fields: analysisResult.fields.map((f) => ({
      name: f.name,
      value: f.value,
      confidence: f.confidence,
      dataType: f.dataType,
    })),
    fraudSignals: analysisResult.fraudSignals.map((s) => ({
      type: s.type,
      severity: s.severity,
      description: s.description,
      confidence: s.confidence,
    })),
    quality: {
      score: analysisResult.quality.score,
      resolution: analysisResult.quality.resolution,
      clarity: analysisResult.quality.clarity,
      issues: analysisResult.quality.issues,
    },
    metadata: {
      processingTimeMs: analysisResult.metadata.totalTimeMs,
      ocrTimeMs: analysisResult.metadata.ocrTimeMs,
      aiTimeMs: analysisResult.metadata.aiTimeMs,
      documentHash: analysisResult.metadata.documentHash,
    },
  }

  // Determine new status based on analysis results
  let newStatus = 'analyzed'
  if (!analysisResult.success) {
    newStatus = 'uploaded' // Keep as uploaded if analysis failed
  } else if (analysisResult.fraudSignals.some((s) => s.severity === 'critical')) {
    newStatus = 'rejected'
  } else if (analysisResult.overallConfidence < 50) {
    newStatus = 'uploaded' // Needs manual review
  }

  // Update document in database
  const { error } = await supabase
    .from('documents')
    .update({
      status: newStatus,
      extracted_data: extractedData,
      updated_at: new Date().toISOString(),
    })
    .eq('id', documentId)

  if (error) {
    throw new Error(`Failed to update document: ${error.message}`)
  }
}

export const analyzeDocument = inngest.createFunction(
  {
    id: 'analyze-document',
    name: 'Analyze Uploaded Document',
    retries: 3,
    onFailure: async ({ error, event }) => {
      const documentId = (event.data as { documentId?: string }).documentId
      console.error('[Inngest] Document analysis failed permanently', {
        documentId,
        error: error.message,
      })

      // Update document status to indicate analysis failure
      if (documentId) {
        try {
          const supabase = createAdminClient()
          await supabase
            .from('documents')
            .update({
              status: 'uploaded', // Reset to uploaded so it can be retried
              updated_at: new Date().toISOString(),
            })
            .eq('id', documentId)
        } catch (updateError) {
          console.error('[Inngest] Failed to update document status on failure', {
            documentId,
            error: updateError,
          })
        }
      }
    },
  },
  { event: 'doculet/document.uploaded' },
  async ({ event, step }) => {
    const { documentId, userId, documentType, fileName, fileSizeBytes: _fileSizeBytes } = event.data

    console.warn('[Inngest] Starting document analysis', {
      documentId,
      userId,
      documentType,
      fileName,
    })

    const startTime = Date.now()

    // =========================================================================
    // Step 1: Fetch document info and download from storage
    // =========================================================================
    const documentInfo = await step.run('fetch-document-info', async () => {
      console.warn('[Inngest] Fetching document info', { documentId })

      const info = await getDocumentStoragePath(documentId)

      console.warn('[Inngest] Document info retrieved', {
        documentId,
        storagePath: info.storagePath,
        mimeType: info.mimeType,
      })

      return info
    })

    // =========================================================================
    // Step 2: Download document from Supabase storage
    // =========================================================================
    const documentBuffer = await step.run('download-document', async () => {
      console.warn('[Inngest] Downloading document from storage', {
        documentId,
        storagePath: documentInfo.storagePath,
      })

      const { buffer, mimeType } = await downloadDocument(documentInfo.storagePath)

      console.warn('[Inngest] Document downloaded', {
        documentId,
        bufferSize: buffer.length,
        mimeType,
      })

      // Return as base64 for step serialization
      return {
        base64: buffer.toString('base64'),
        mimeType: mimeType || documentInfo.mimeType,
        size: buffer.length,
      }
    })

    // =========================================================================
    // Step 3: Run document analysis (OCR + AI)
    // =========================================================================
    const analysisResult = await step.run('analyze-document-content', async () => {
      console.warn('[Inngest] Analyzing document content', {
        documentId,
        mimeType: documentBuffer.mimeType,
        size: documentBuffer.size,
      })

      // Convert base64 back to buffer
      const buffer = Buffer.from(documentBuffer.base64, 'base64')

      // Create services
      const ocrService = createOCRServiceAdapter()
      const aiProviderFactory = createAIProviderFactoryAdapter()

      // Create document analyzer
      const analyzer = createDocumentAnalyzer(aiProviderFactory, ocrService)

      // Determine if OCR is needed (used internally by analyzer)
      void needsOCR(documentBuffer.mimeType)

      // Run analysis
      const result = await analyzer.analyze(buffer, documentBuffer.mimeType, {
        skipAIAnalysis: false,
        skipFraudDetection: false,
        debug: process.env.NODE_ENV === 'development',
        expectedDocumentType: documentType as DocumentType,
      })

      console.warn('[Inngest] Document analysis completed', {
        documentId,
        success: result.success,
        documentType: result.documentType,
        confidence: result.overallConfidence,
        fraudSignalsCount: result.fraudSignals.length,
        fieldsExtracted: result.fields.length,
        processingTimeMs: result.metadata.totalTimeMs,
      })

      // Serialize the result for step storage (remove Buffer-based data)
      return {
        success: result.success,
        documentType: result.documentType,
        documentTypeConfidence: result.documentTypeConfidence,
        fields: result.fields,
        fraudSignals: result.fraudSignals.map((s) => ({
          type: s.type,
          severity: s.severity,
          description: s.description,
          confidence: s.confidence,
        })),
        overallConfidence: result.overallConfidence,
        ocrResult: {
          text: result.ocrResult.text,
          confidence: result.ocrResult.confidence,
          processingTimeMs: result.ocrResult.processingTimeMs,
          language: result.ocrResult.language,
        },
        quality: result.quality,
        metadata: {
          totalTimeMs: result.metadata.totalTimeMs,
          ocrTimeMs: result.metadata.ocrTimeMs,
          aiTimeMs: result.metadata.aiTimeMs,
          fraudDetectionTimeMs: result.metadata.fraudDetectionTimeMs,
          pipelineVersion: result.metadata.pipelineVersion,
          documentHash: result.metadata.documentHash,
          fileSizeBytes: result.metadata.fileSizeBytes,
          mimeType: result.metadata.mimeType,
        },
        error: result.error,
      }
    })

    // =========================================================================
    // Step 4: Update document with analysis results
    // =========================================================================
    await step.run('update-document-with-analysis', async () => {
      console.warn('[Inngest] Updating document with analysis results', {
        documentId,
        confidence: analysisResult.overallConfidence,
        documentType: analysisResult.documentType,
      })

      // Reconstruct the AnalysisResult with the serialized data
      const fullResult = {
        ...analysisResult,
        ocrResult: {
          ...analysisResult.ocrResult,
          words: [],
          lines: [],
        },
        aiAnalysis: undefined,
        metadata: {
          ...analysisResult.metadata,
          timestamp: new Date(),
        },
      } as unknown as AnalysisResult

      await updateDocumentWithAnalysis(documentId, fullResult)

      console.warn('[Inngest] Document analysis saved', {
        documentId,
        status: analysisResult.overallConfidence >= 50 ? 'analyzed' : 'needs_review',
      })

      return {
        updated: true,
        newStatus: analysisResult.overallConfidence >= 50 ? 'analyzed' : 'needs_review',
      }
    })

    // =========================================================================
    // Step 5: Emit completion or fraud events if needed
    // =========================================================================
    if (analysisResult.fraudSignals.length > 0) {
      await step.sendEvent('emit-fraud-signals', {
        name: 'verification/fraud.detected',
        data: {
          eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          verificationId: documentId, // Use documentId as placeholder
          documentId,
          userId,
          fraudSignals: analysisResult.fraudSignals,
          overallRiskScore:
            analysisResult.fraudSignals.reduce((sum, s) => {
              const weights = { low: 0.1, medium: 0.3, high: 0.6, critical: 1.0 }
              return sum + weights[s.severity] * (s.confidence / 100)
            }, 0) / analysisResult.fraudSignals.length,
          recommendedAction: analysisResult.fraudSignals.some((s) => s.severity === 'critical')
            ? 'reject'
            : analysisResult.fraudSignals.some((s) => s.severity === 'high')
              ? 'review'
              : 'flag',
          occurredAt: new Date().toISOString(),
        },
      })
    }

    const totalProcessingTime = Date.now() - startTime

    console.warn('[Inngest] Document analysis pipeline completed', {
      documentId,
      userId,
      success: analysisResult.success,
      documentType: analysisResult.documentType,
      confidence: analysisResult.overallConfidence,
      fraudSignalsCount: analysisResult.fraudSignals.length,
      totalProcessingTimeMs: totalProcessingTime,
    })

    return {
      success: analysisResult.success,
      documentId,
      userId,
      analysisResult: {
        documentType: analysisResult.documentType,
        confidence: analysisResult.overallConfidence,
        extractedFields: analysisResult.fields.length,
        quality: analysisResult.quality.resolution,
        fraudSignals: analysisResult.fraudSignals.length,
        ocrConfidence: analysisResult.ocrResult.confidence,
      },
      processingTimeMs: totalProcessingTime,
      analyzedAt: new Date().toISOString(),
    }
  }
)
