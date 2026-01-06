/**
 * Low Confidence Handler
 *
 * Handles verification outcomes where overall confidence is below threshold.
 * Determines appropriate action based on confidence source and fraud signals.
 */

import type {
  HandlerContext,
  HandlerResult,
  IVerificationHandler,
  NextStep,
  HandlerConfig,
} from './types'
import { DEFAULT_HANDLER_CONFIG } from './types'

// ============================================================================
// Configuration
// ============================================================================

interface LowConfidenceConfig extends HandlerConfig {
  /** OCR confidence threshold for reupload request */
  ocrConfidenceThreshold: number
  /** AI confidence threshold for retry with different provider */
  aiRetryConfidenceThreshold: number
  /** Maximum retries before escalating to manual review */
  maxRetriesBeforeEscalation: number
}

const LOW_CONFIDENCE_CONFIG: LowConfidenceConfig = {
  ...DEFAULT_HANDLER_CONFIG,
  ocrConfidenceThreshold: 60,
  aiRetryConfidenceThreshold: 50,
  maxRetriesBeforeEscalation: 2,
}

// ============================================================================
// Handler
// ============================================================================

/**
 * LowConfidenceHandler
 *
 * Triggers when overall confidence < 70%.
 *
 * Logic:
 * - If OCR confidence low -> request_reupload with better image guidance
 * - If AI confidence low but OCR good -> retry with different AI provider
 * - If fraud signals present -> escalate to manual_review
 */
export class LowConfidenceHandler implements IVerificationHandler {
  readonly handlerId = 'low-confidence-handler'
  readonly name = 'Low Confidence Handler'
  readonly priority = 50 // Medium priority

  private readonly config: LowConfidenceConfig

  constructor(config: Partial<LowConfidenceConfig> = {}) {
    this.config = { ...LOW_CONFIDENCE_CONFIG, ...config }
  }

  /**
   * Check if handler should process this context.
   * Triggers when overall confidence is below minimum threshold.
   */
  canHandle(context: HandlerContext): boolean {
    const { overallConfidence } = context.pipelineResult
    return overallConfidence < this.config.minConfidenceThreshold
  }

  /**
   * Process low confidence verification and determine action.
   */
  async handle(context: HandlerContext): Promise<HandlerResult> {
    const { pipelineResult, user: _user } = context

    // Check for fraud signals first - escalate immediately if present
    if (this.hasFraudSignals(context)) {
      return this.handleFraudEscalation(context)
    }

    // Check OCR confidence
    const ocrConfidence = pipelineResult.ocrResult?.confidence ?? 0
    if (ocrConfidence < this.config.ocrConfidenceThreshold) {
      return this.handleLowOcrConfidence(context)
    }

    // Check AI confidence with good OCR
    const aiConfidence = pipelineResult.aiResult?.confidence ?? 0
    if (aiConfidence < this.config.aiRetryConfidenceThreshold) {
      return this.handleLowAiConfidence(context)
    }

    // Check retry limits
    if (pipelineResult.retryCount >= this.config.maxRetriesBeforeEscalation) {
      return this.handleMaxRetriesReached(context)
    }

    // Default: retry with current settings
    return this.handleDefaultRetry(context)
  }

  // ─────────────────────────────────────────────────────────────
  // Private Action Handlers
  // ─────────────────────────────────────────────────────────────

  /**
   * Handle case when fraud signals are detected
   */
  private handleFraudEscalation(context: HandlerContext): HandlerResult {
    const { pipelineResult, verification } = context
    const fraudSignals = pipelineResult.fraudSignals

    const nextSteps: NextStep[] = [
      {
        type: 'queue_item',
        payload: {
          queueType: 'manual_review',
          verificationId: verification.id.value,
          documentId: pipelineResult.documentId,
          userId: pipelineResult.userId,
          priority: 'high',
          reason: 'Fraud signals detected with low confidence',
          fraudSignalCount: fraudSignals.length,
          fraudSignalTypes: fraudSignals.map(s => s.type),
        },
        priority: 'high',
      },
      {
        type: 'notification',
        payload: {
          channel: 'in_app',
          template: 'verification_under_review',
          userId: pipelineResult.userId,
          title: 'Verification Under Review',
          body: 'Your document is being reviewed by our team. We will notify you once complete.',
        },
        priority: 'normal',
      },
      {
        type: 'notification',
        payload: {
          channel: 'internal',
          template: 'fraud_review_required',
          recipientType: 'verification_team',
          verificationId: verification.id.value,
          riskLevel: pipelineResult.riskLevel,
          fraudSignals: fraudSignals,
        },
        priority: 'urgent',
      },
    ]

    return {
      action: 'manual_review',
      reason: 'Low confidence with fraud signals detected - requires manual review',
      reasonCode: 'LOW_CONFIDENCE_FRAUD_SIGNALS',
      nextSteps,
      metadata: {
        overallConfidence: pipelineResult.overallConfidence,
        fraudSignalCount: fraudSignals.length,
        fraudSignalTypes: fraudSignals.map(s => s.type),
        riskLevel: pipelineResult.riskLevel,
      },
      handlerConfidence: 90,
    }
  }

  /**
   * Handle case when OCR confidence is low
   */
  private handleLowOcrConfidence(context: HandlerContext): HandlerResult {
    const { pipelineResult, user } = context
    const qualityIssues = pipelineResult.ocrResult?.qualityIssues ?? []

    // Build guidance based on detected issues
    const guidance = this.buildReuploadGuidance(qualityIssues)

    // Check if user has remaining upload attempts
    const remainingAttempts = user.maxUploadAttempts - user.uploadAttempts
    if (remainingAttempts <= 0) {
      return this.handleNoRemainingAttempts(context)
    }

    const nextSteps: NextStep[] = [
      {
        type: 'notification',
        payload: {
          channel: 'email',
          template: 'document_reupload_required',
          userId: pipelineResult.userId,
          subject: 'Please Reupload Your Document',
          title: 'Document Quality Issue Detected',
          body: `We couldn't clearly read your document. ${guidance.summary}`,
          data: {
            guidance: guidance.tips,
            remainingAttempts,
            qualityIssues: qualityIssues.map(i => i.type),
          },
          actionUrl: `/documents/${pipelineResult.documentId}/reupload`,
          actionLabel: 'Upload New Image',
        },
        priority: 'high',
      },
      {
        type: 'notification',
        payload: {
          channel: 'in_app',
          template: 'document_reupload_required',
          userId: pipelineResult.userId,
          title: 'Please Reupload Document',
          body: guidance.summary,
          actionUrl: `/documents/${pipelineResult.documentId}/reupload`,
          actionLabel: 'Upload New Image',
        },
        priority: 'high',
      },
      {
        type: 'update_status',
        payload: {
          verificationId: context.verification.id.value,
          status: 'awaiting_reupload',
          metadata: {
            reason: 'low_ocr_confidence',
            qualityIssues: qualityIssues.map(i => i.type),
            attemptNumber: user.uploadAttempts + 1,
          },
        },
        priority: 'normal',
      },
    ]

    return {
      action: 'request_reupload',
      reason: `OCR confidence too low (${pipelineResult.ocrResult?.confidence ?? 0}%). ${guidance.summary}`,
      reasonCode: 'LOW_OCR_CONFIDENCE',
      nextSteps,
      metadata: {
        ocrConfidence: pipelineResult.ocrResult?.confidence ?? 0,
        qualityIssues: qualityIssues.map(i => ({ type: i.type, severity: i.severity })),
        guidance,
        remainingAttempts,
        attemptNumber: user.uploadAttempts,
      },
      handlerConfidence: 85,
    }
  }

  /**
   * Handle case when AI confidence is low but OCR is acceptable
   */
  private handleLowAiConfidence(context: HandlerContext): HandlerResult {
    const { pipelineResult } = context

    // Check retry count
    if (pipelineResult.retryCount >= pipelineResult.maxRetries) {
      return this.handleMaxRetriesReached(context)
    }

    const currentProvider = pipelineResult.aiResult?.provider ?? 'unknown'
    const suggestedProvider = this.getSuggestedAlternativeProvider(currentProvider)

    const nextSteps: NextStep[] = [
      {
        type: 'schedule_retry',
        payload: {
          verificationId: context.verification.id.value,
          retryType: 'ai_analysis',
          preferredProvider: suggestedProvider,
          delayMs: 0, // Immediate retry
          metadata: {
            previousProvider: currentProvider,
            previousConfidence: pipelineResult.aiResult?.confidence ?? 0,
            retryCount: pipelineResult.retryCount + 1,
          },
        },
        priority: 'normal',
      },
    ]

    return {
      action: 'retry',
      reason: `AI confidence too low (${pipelineResult.aiResult?.confidence ?? 0}%). Retrying with ${suggestedProvider} provider.`,
      reasonCode: 'LOW_AI_CONFIDENCE_RETRY',
      nextSteps,
      metadata: {
        aiConfidence: pipelineResult.aiResult?.confidence ?? 0,
        ocrConfidence: pipelineResult.ocrResult?.confidence ?? 0,
        currentProvider,
        suggestedProvider,
        retryCount: pipelineResult.retryCount,
      },
      handlerConfidence: 75,
    }
  }

  /**
   * Handle case when max retries have been reached
   */
  private handleMaxRetriesReached(context: HandlerContext): HandlerResult {
    const { pipelineResult, verification } = context

    const nextSteps: NextStep[] = [
      {
        type: 'queue_item',
        payload: {
          queueType: 'manual_review',
          verificationId: verification.id.value,
          documentId: pipelineResult.documentId,
          userId: pipelineResult.userId,
          priority: 'normal',
          reason: 'Maximum automatic retries reached',
          retryCount: pipelineResult.retryCount,
          lastConfidence: pipelineResult.overallConfidence,
        },
        priority: 'normal',
      },
      {
        type: 'notification',
        payload: {
          channel: 'in_app',
          template: 'verification_escalated',
          userId: pipelineResult.userId,
          title: 'Verification Requires Additional Review',
          body: 'Your document is being reviewed by our team. This typically takes 1-2 business days.',
        },
        priority: 'normal',
      },
    ]

    return {
      action: 'manual_review',
      reason: `Maximum retries (${pipelineResult.maxRetries}) reached with confidence at ${pipelineResult.overallConfidence}%`,
      reasonCode: 'MAX_RETRIES_REACHED',
      nextSteps,
      metadata: {
        retryCount: pipelineResult.retryCount,
        maxRetries: pipelineResult.maxRetries,
        finalConfidence: pipelineResult.overallConfidence,
        ocrConfidence: pipelineResult.ocrResult?.confidence ?? 0,
        aiConfidence: pipelineResult.aiResult?.confidence ?? 0,
      },
      handlerConfidence: 80,
    }
  }

  /**
   * Handle case when user has no remaining upload attempts
   */
  private handleNoRemainingAttempts(context: HandlerContext): HandlerResult {
    const { pipelineResult, verification, user } = context

    const nextSteps: NextStep[] = [
      {
        type: 'queue_item',
        payload: {
          queueType: 'manual_review',
          verificationId: verification.id.value,
          documentId: pipelineResult.documentId,
          userId: pipelineResult.userId,
          priority: 'normal',
          reason: 'Maximum upload attempts reached',
          uploadAttempts: user.uploadAttempts,
        },
        priority: 'normal',
      },
      {
        type: 'notification',
        payload: {
          channel: 'email',
          template: 'upload_limit_reached',
          userId: pipelineResult.userId,
          subject: 'Document Upload Limit Reached',
          title: 'Upload Limit Reached',
          body: 'You have reached the maximum number of document upload attempts. Our team will review your submissions.',
        },
        priority: 'high',
      },
    ]

    return {
      action: 'manual_review',
      reason: `Maximum upload attempts (${user.maxUploadAttempts}) reached`,
      reasonCode: 'MAX_UPLOADS_REACHED',
      nextSteps,
      metadata: {
        uploadAttempts: user.uploadAttempts,
        maxUploadAttempts: user.maxUploadAttempts,
        lastConfidence: pipelineResult.overallConfidence,
      },
      handlerConfidence: 85,
    }
  }

  /**
   * Handle default retry scenario
   */
  private handleDefaultRetry(context: HandlerContext): HandlerResult {
    const { pipelineResult, verification } = context

    const nextSteps: NextStep[] = [
      {
        type: 'schedule_retry',
        payload: {
          verificationId: verification.id.value,
          retryType: 'full_pipeline',
          delayMs: 5000, // 5 second delay
          metadata: {
            previousConfidence: pipelineResult.overallConfidence,
            retryCount: pipelineResult.retryCount + 1,
          },
        },
        priority: 'normal',
      },
    ]

    return {
      action: 'retry',
      reason: `Overall confidence (${pipelineResult.overallConfidence}%) below threshold. Scheduling retry.`,
      reasonCode: 'LOW_CONFIDENCE_RETRY',
      nextSteps,
      metadata: {
        overallConfidence: pipelineResult.overallConfidence,
        retryCount: pipelineResult.retryCount,
      },
      handlerConfidence: 70,
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Helper Methods
  // ─────────────────────────────────────────────────────────────

  /**
   * Check if fraud signals are present
   */
  private hasFraudSignals(context: HandlerContext): boolean {
    return context.pipelineResult.fraudSignals.length > 0
  }

  /**
   * Build reupload guidance based on quality issues
   */
  private buildReuploadGuidance(
    issues: { type: string; severity: string; description: string }[]
  ): { summary: string; tips: string[] } {
    const tips: string[] = []
    const issueTypes = new Set(issues.map(i => i.type))

    if (issueTypes.has('blur') || issues.length === 0) {
      tips.push('Ensure the document is in focus and the camera is steady')
    }
    if (issueTypes.has('low_resolution')) {
      tips.push('Use a higher resolution camera or scanner')
    }
    if (issueTypes.has('poor_lighting')) {
      tips.push('Take the photo in a well-lit area without shadows')
    }
    if (issueTypes.has('orientation')) {
      tips.push('Make sure the document is properly aligned and not rotated')
    }
    if (issueTypes.has('cropping')) {
      tips.push('Include all edges of the document in the image')
    }
    if (issueTypes.has('glare')) {
      tips.push('Avoid reflections and glare on the document surface')
    }

    // Add generic tips if no specific issues detected
    if (tips.length === 0) {
      tips.push('Ensure the entire document is visible and readable')
      tips.push('Use good lighting without glare')
      tips.push('Keep the camera steady when taking the photo')
    }

    const summary = issues.length > 0
      ? `We detected the following issues: ${issues.map(i => i.description).join(', ')}.`
      : 'We had trouble reading your document clearly.'

    return { summary, tips }
  }

  /**
   * Get suggested alternative AI provider based on current provider
   */
  private getSuggestedAlternativeProvider(currentProvider: string): string {
    const providerRotation: Record<string, string> = {
      'openai': 'anthropic',
      'anthropic': 'google',
      'google': 'openai',
      'unknown': 'anthropic',
    }
    return providerRotation[currentProvider.toLowerCase()] ?? 'anthropic'
  }
}
