/**
 * Process Document Verification Function
 *
 * Main verification pipeline that processes uploaded documents through:
 * 1. Fetch document from storage
 * 2. Run OCR (with retry capability)
 * 3. Run AI analysis (with fallback)
 * 4. Check for fraud signals
 * 5. Calculate trust score
 * 6. Route to appropriate handler
 * 7. Update verification record
 * 8. Send notifications
 *
 * Uses Inngest for durability - each step is retried automatically on failure.
 * Supports cancellation via Inngest's built-in cancellation mechanism.
 */

import { inngest } from '../../client'

// ============================================================================
// Types
// ============================================================================

interface OcrResult {
  text: string
  confidence: number
  language: string
  pageCount: number
  processingTimeMs: number
  blocks: {
    text: string
    confidence: number
    boundingBox: { x: number; y: number; width: number; height: number }
  }[]
}

interface AnalysisResult {
  documentType: string
  extractedData: Record<string, unknown>
  confidence: number
  validationResults: {
    field: string
    isValid: boolean
    confidence: number
    issues?: string[]
  }[]
}

interface FraudCheckResult {
  fraudSignals: {
    type: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    description: string
    confidence: number
  }[]
  overallRiskScore: number
  recommendedAction: 'approve' | 'reject' | 'review' | 'flag'
}

interface TrustScoreResult {
  score: number
  tier: 'basic' | 'standard' | 'enhanced'
  factors: {
    factor: string
    weight: number
    score: number
  }[]
}

// ============================================================================
// Stub Services - Replace with actual implementations
// ============================================================================

/**
 * Fetch document from storage service
 */
async function fetchDocumentFromStorage(
  documentId: string,
  storageUrl: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  console.warn('[Verification] Fetching document from storage', { documentId, storageUrl })
  // Stub - Replace with actual storage service call
  await new Promise((resolve) => setTimeout(resolve, 100))
  return {
    buffer: Buffer.from('document-content'),
    mimeType: 'application/pdf',
  }
}

/**
 * Run OCR on document
 */
async function runOcr(
  _documentBuffer: Buffer,
  _mimeType: string,
  settings?: {
    enhanceContrast?: boolean
    deskew?: boolean
    removeNoise?: boolean
    upscale?: boolean
  }
): Promise<OcrResult> {
  console.warn('[Verification] Running OCR', { settings })
  // Stub - Replace with actual OCR service (e.g., AWS Textract, Google Vision)
  await new Promise((resolve) => setTimeout(resolve, 200))

  // Simulate rate limit occasionally
  if (Math.random() < 0.05) {
    const error = new Error('Rate limit exceeded')
    ;(error as Error & { code: string }).code = 'RATE_LIMIT'
    throw error
  }

  return {
    text: 'Sample extracted text from document',
    confidence: 0.92,
    language: 'en',
    pageCount: 1,
    processingTimeMs: 150,
    blocks: [
      {
        text: 'Sample block',
        confidence: 0.95,
        boundingBox: { x: 0, y: 0, width: 100, height: 20 },
      },
    ],
  }
}

/**
 * Run AI analysis on extracted text
 */
async function runAiAnalysis(
  ocrText: string,
  documentType: string,
  _fallbackProvider?: string
): Promise<AnalysisResult> {
  console.warn('[Verification] Running AI analysis', { documentType, textLength: ocrText.length })
  // Stub - Replace with actual AI service (e.g., OpenAI, Claude)
  await new Promise((resolve) => setTimeout(resolve, 300))

  // Simulate occasional rate limit
  if (Math.random() < 0.03) {
    const error = new Error('AI provider rate limit')
    ;(error as Error & { code: string }).code = 'RATE_LIMIT'
    throw error
  }

  return {
    documentType,
    extractedData: {
      issueDate: '2024-01-15',
      expiryDate: '2025-01-15',
      holderName: 'John Doe',
      documentNumber: 'ABC123456',
    },
    confidence: 0.88,
    validationResults: [
      { field: 'issueDate', isValid: true, confidence: 0.95 },
      { field: 'expiryDate', isValid: true, confidence: 0.92 },
      { field: 'holderName', isValid: true, confidence: 0.85 },
      { field: 'documentNumber', isValid: true, confidence: 0.90 },
    ],
  }
}

/**
 * Check for fraud signals
 */
async function checkForFraud(
  ocrResult: OcrResult,
  analysisResult: AnalysisResult,
  _documentType: string
): Promise<FraudCheckResult> {
  console.warn('[Verification] Checking for fraud signals')
  // Stub - Replace with actual fraud detection service
  await new Promise((resolve) => setTimeout(resolve, 150))

  const signals: FraudCheckResult['fraudSignals'] = []

  // Example fraud checks
  if (ocrResult.confidence < 0.7) {
    signals.push({
      type: 'low_ocr_quality',
      severity: 'medium',
      description: 'Document text extraction had low confidence',
      confidence: 1 - ocrResult.confidence,
    })
  }

  if (analysisResult.confidence < 0.75) {
    signals.push({
      type: 'low_analysis_confidence',
      severity: 'low',
      description: 'AI analysis had low confidence in extracted data',
      confidence: 1 - analysisResult.confidence,
    })
  }

  const overallRiskScore = signals.reduce((sum, s) => {
    const severityWeight = { low: 0.1, medium: 0.3, high: 0.6, critical: 1.0 }
    return sum + severityWeight[s.severity] * s.confidence
  }, 0)

  let recommendedAction: FraudCheckResult['recommendedAction'] = 'approve'
  if (overallRiskScore > 0.7) recommendedAction = 'reject'
  else if (overallRiskScore > 0.4) recommendedAction = 'review'
  else if (overallRiskScore > 0.2) recommendedAction = 'flag'

  return { fraudSignals: signals, overallRiskScore, recommendedAction }
}

/**
 * Calculate trust score
 */
function calculateTrustScore(
  ocrResult: OcrResult,
  analysisResult: AnalysisResult,
  fraudResult: FraudCheckResult
): TrustScoreResult {
  const factors = [
    { factor: 'ocr_confidence', weight: 0.25, score: ocrResult.confidence },
    { factor: 'analysis_confidence', weight: 0.35, score: analysisResult.confidence },
    { factor: 'fraud_risk_inverse', weight: 0.4, score: 1 - fraudResult.overallRiskScore },
  ]

  const score = Math.round(
    factors.reduce((sum, f) => sum + f.weight * f.score * 100, 0)
  )

  let tier: TrustScoreResult['tier'] = 'basic'
  if (score >= 90) tier = 'enhanced'
  else if (score >= 75) tier = 'standard'

  return { score, tier, factors }
}

/**
 * Update verification record in database
 */
async function updateVerificationRecord(
  verificationId: string,
  data: {
    status: string
    trustScore: number
    tier: string
    ocrResult?: OcrResult
    analysisResult?: AnalysisResult
    fraudResult?: FraudCheckResult
  }
): Promise<void> {
  console.warn('[Verification] Updating verification record', {
    verificationId,
    status: data.status,
    trustScore: data.trustScore,
  })
  // Stub - Replace with actual database update
  await new Promise((resolve) => setTimeout(resolve, 50))
}

/**
 * Create verification certificate
 */
async function createCertificate(
  verificationId: string,
  _documentId: string,
  _userId: string,
  _trustScore: number,
  tier: string
): Promise<{ certificateId: string; certificateUrl: string }> {
  console.warn('[Verification] Creating certificate', { verificationId, tier })
  // Stub - Replace with actual certificate generation
  await new Promise((resolve) => setTimeout(resolve, 100))
  const certificateId = `cert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  return {
    certificateId,
    certificateUrl: `https://doculet.com/certificates/${certificateId}`,
  }
}

// ============================================================================
// Inngest Function
// ============================================================================

export const processVerificationDocument = inngest.createFunction(
  {
    id: 'process-verification-document',
    name: 'Process Document Verification',
    retries: 3,
    // Support cancellation when verification is cancelled
    cancelOn: [
      {
        event: 'verification/rejected',
        match: 'data.verificationId',
      },
    ],
    onFailure: async ({ error, event }) => {
      const { verificationId, documentId, userId } = event.data.event.data
      console.error('[Verification] Pipeline failed permanently', {
        verificationId,
        documentId,
        userId,
        error: error.message,
      })

      // Update verification status to failed
      await updateVerificationRecord(verificationId, {
        status: 'failed',
        trustScore: 0,
        tier: 'none',
      })
    },
  },
  { event: 'verification/document.uploaded' },
  async ({ event, step }) => {
    const {
      verificationId,
      documentId,
      userId,
      documentType,
      fileName,
      storageUrl,
      fileSizeBytes,
    } = event.data

    const startTime = Date.now()

    console.warn('[Verification] Starting verification pipeline', {
      verificationId,
      documentId,
      userId,
      documentType,
      fileName,
    })

    // =========================================================================
    // Step 1: Fetch document from storage
    // =========================================================================
    const document = await step.run('fetch-document', async () => {
      console.warn('[Verification] Step 1: Fetching document from storage', {
        documentId,
        storageUrl,
      })

      const result = await fetchDocumentFromStorage(documentId, storageUrl)

      return {
        buffer: result.buffer.toString('base64'), // Serialize for step storage
        mimeType: result.mimeType,
        fileName,
        fileSizeBytes,
      }
    })

    // =========================================================================
    // Step 2: Run OCR with retry capability
    // =========================================================================
    const ocrResult = await step.run('run-ocr', async () => {
      console.warn('[Verification] Step 2: Running OCR', { documentId })

      const documentBuffer = Buffer.from(document.buffer, 'base64')

      try {
        return await runOcr(documentBuffer, document.mimeType)
      } catch (error) {
        const err = error as Error & { code?: string }
        if (err.code === 'RATE_LIMIT') {
          console.warn('[Verification] OCR rate limited, will retry', { documentId })
          throw error // Let Inngest retry
        }
        throw error
      }
    })

    // Check if OCR confidence is too low - trigger retry with preprocessing
    if (ocrResult.confidence < 0.6) {
      console.warn('[Verification] Low OCR confidence, sending for retry', {
        verificationId,
        confidence: ocrResult.confidence,
      })

      // Send event for OCR retry with preprocessing
      await step.sendEvent('trigger-ocr-retry', {
        name: 'verification/ocr.retry',
        data: {
          eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          verificationId,
          documentId,
          userId,
          attemptNumber: 1,
          previousConfidence: ocrResult.confidence,
          preprocessingSettings: {
            enhanceContrast: true,
            deskew: true,
            removeNoise: true,
            upscale: false,
          },
          occurredAt: new Date().toISOString(),
        },
      })

      // Wait for retry result or timeout
      await step.sleep('wait-for-ocr-retry', '30s')
    }

    // Emit OCR completed event
    await step.sendEvent('emit-ocr-completed', {
      name: 'verification/ocr.completed',
      data: {
        eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        verificationId,
        documentId,
        userId,
        ocrText: ocrResult.text,
        confidence: ocrResult.confidence,
        language: ocrResult.language,
        pageCount: ocrResult.pageCount,
        processingTimeMs: ocrResult.processingTimeMs,
        occurredAt: new Date().toISOString(),
      },
    })

    // =========================================================================
    // Step 3: Run AI analysis with fallback provider
    // =========================================================================
    const analysisResult = await step.run('run-ai-analysis', async () => {
      console.warn('[Verification] Step 3: Running AI analysis', {
        documentId,
        documentType,
      })

      try {
        return await runAiAnalysis(ocrResult.text, documentType)
      } catch (error) {
        const err = error as Error & { code?: string }
        if (err.code === 'RATE_LIMIT') {
          console.warn('[Verification] Primary AI rate limited, trying fallback', { documentId })
          // Try fallback provider
          await step.sleep('ai-rate-limit-backoff', '5s')
          return await runAiAnalysis(ocrResult.text, documentType, 'fallback')
        }
        throw error
      }
    })

    // Emit analysis completed event
    await step.sendEvent('emit-analysis-completed', {
      name: 'verification/analysis.completed',
      data: {
        eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        verificationId,
        documentId,
        userId,
        documentType: analysisResult.documentType,
        extractedData: analysisResult.extractedData,
        analysisConfidence: analysisResult.confidence,
        validationResults: analysisResult.validationResults,
        occurredAt: new Date().toISOString(),
      },
    })

    // =========================================================================
    // Step 4: Check for fraud
    // =========================================================================
    const fraudResult = await step.run('check-for-fraud', async () => {
      console.warn('[Verification] Step 4: Checking for fraud', { verificationId })

      return await checkForFraud(ocrResult, analysisResult, documentType)
    })

    // Emit fraud detected event if signals found
    if (fraudResult.fraudSignals.length > 0) {
      await step.sendEvent('emit-fraud-detected', {
        name: 'verification/fraud.detected',
        data: {
          eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          verificationId,
          documentId,
          userId,
          fraudSignals: fraudResult.fraudSignals,
          overallRiskScore: fraudResult.overallRiskScore,
          recommendedAction: fraudResult.recommendedAction === 'approve' ? 'flag' : fraudResult.recommendedAction,
          occurredAt: new Date().toISOString(),
        },
      })
    }

    // =========================================================================
    // Step 5: Calculate trust score
    // =========================================================================
    const trustScoreResult = await step.run('calculate-trust-score', async () => {
      console.warn('[Verification] Step 5: Calculating trust score', { verificationId })

      return calculateTrustScore(ocrResult, analysisResult, fraudResult)
    })

    // =========================================================================
    // Step 6: Route to handler based on fraud result
    // =========================================================================
    const routingDecision = await step.run('route-verification', async () => {
      console.warn('[Verification] Step 6: Routing verification', {
        verificationId,
        recommendedAction: fraudResult.recommendedAction,
        trustScore: trustScoreResult.score,
      })

      if (fraudResult.recommendedAction === 'reject') {
        return { action: 'reject', reason: 'High fraud risk detected' }
      }

      if (fraudResult.recommendedAction === 'review') {
        return { action: 'review', reason: 'Manual review required due to risk signals' }
      }

      if (trustScoreResult.score < 60) {
        return { action: 'review', reason: 'Low trust score requires manual review' }
      }

      return { action: 'approve', reason: 'Verification passed all checks' }
    })

    // Handle routing decisions
    if (routingDecision.action === 'reject') {
      // Update record and emit rejection event
      await step.run('handle-rejection', async () => {
        await updateVerificationRecord(verificationId, {
          status: 'rejected',
          trustScore: trustScoreResult.score,
          tier: trustScoreResult.tier,
          ocrResult,
          analysisResult,
          fraudResult,
        })
      })

      await step.sendEvent('emit-verification-rejected', {
        name: 'verification/rejected',
        data: {
          eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          verificationId,
          documentId,
          userId,
          documentType,
          rejectionReason: routingDecision.reason,
          rejectionCode: 'FRAUD_DETECTED',
          canResubmit: true,
          recommendedActions: [
            'Ensure document is clear and legible',
            'Submit an original document, not a copy',
            'Contact support if you believe this is an error',
          ],
          occurredAt: new Date().toISOString(),
        },
      })

      return {
        success: false,
        verificationId,
        documentId,
        status: 'rejected',
        reason: routingDecision.reason,
        processingTimeMs: Date.now() - startTime,
      }
    }

    if (routingDecision.action === 'review') {
      // Queue for manual review
      await step.sendEvent('request-manual-review', {
        name: 'verification/review.required',
        data: {
          eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          verificationId,
          documentId,
          userId,
          reason: routingDecision.reason,
          priority: fraudResult.overallRiskScore > 0.5 ? 'high' : 'normal',
          reviewType: fraudResult.fraudSignals.length > 0 ? 'fraud_check' : 'low_confidence',
          contextData: {
            ocrConfidence: ocrResult.confidence,
            analysisConfidence: analysisResult.confidence,
            trustScore: trustScoreResult.score,
            fraudSignals: fraudResult.fraudSignals,
          },
          slaDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
          occurredAt: new Date().toISOString(),
        },
      })

      await step.run('update-record-pending-review', async () => {
        await updateVerificationRecord(verificationId, {
          status: 'pending_review',
          trustScore: trustScoreResult.score,
          tier: trustScoreResult.tier,
          ocrResult,
          analysisResult,
          fraudResult,
        })
      })

      return {
        success: true,
        verificationId,
        documentId,
        status: 'pending_review',
        reason: routingDecision.reason,
        processingTimeMs: Date.now() - startTime,
      }
    }

    // =========================================================================
    // Step 7: Update verification record (approved)
    // =========================================================================
    await step.run('update-verification-record', async () => {
      console.warn('[Verification] Step 7: Updating verification record', {
        verificationId,
        status: 'verified',
        trustScore: trustScoreResult.score,
      })

      await updateVerificationRecord(verificationId, {
        status: 'verified',
        trustScore: trustScoreResult.score,
        tier: trustScoreResult.tier,
        ocrResult,
        analysisResult,
        fraudResult,
      })
    })

    // Create certificate
    const certificate = await step.run('create-certificate', async () => {
      console.warn('[Verification] Creating verification certificate', { verificationId })

      return await createCertificate(
        verificationId,
        documentId,
        userId,
        trustScoreResult.score,
        trustScoreResult.tier
      )
    })

    // =========================================================================
    // Step 8: Send notifications
    // =========================================================================
    await step.sendEvent('emit-verification-completed', {
      name: 'verification/completed',
      data: {
        eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        verificationId,
        documentId,
        userId,
        documentType,
        trustScore: trustScoreResult.score,
        tier: trustScoreResult.tier,
        certificateId: certificate.certificateId,
        certificateUrl: certificate.certificateUrl,
        verifiedFields: analysisResult.validationResults
          .filter((v) => v.isValid)
          .map((v) => v.field),
        processingTimeMs: Date.now() - startTime,
        occurredAt: new Date().toISOString(),
      },
    })

    console.warn('[Verification] Pipeline completed successfully', {
      verificationId,
      documentId,
      trustScore: trustScoreResult.score,
      tier: trustScoreResult.tier,
      processingTimeMs: Date.now() - startTime,
    })

    return {
      success: true,
      verificationId,
      documentId,
      userId,
      status: 'verified',
      trustScore: trustScoreResult.score,
      tier: trustScoreResult.tier,
      certificateId: certificate.certificateId,
      certificateUrl: certificate.certificateUrl,
      verifiedFields: analysisResult.validationResults
        .filter((v) => v.isValid)
        .map((v) => v.field),
      processingTimeMs: Date.now() - startTime,
    }
  }
)
