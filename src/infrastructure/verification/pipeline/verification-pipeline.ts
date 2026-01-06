/**
 * Verification Pipeline
 *
 * Orchestrates the document verification process by executing a sequence
 * of verification steps. Each step can fail independently, and the pipeline
 * continues on non-critical failures to provide as much verification data
 * as possible.
 *
 * Pipeline steps (in order):
 * 1. upload - Document upload and storage
 * 2. ocr - Optical character recognition
 * 3. ai_analysis - AI-powered document analysis
 * 4. fraud_check - Fraud signal detection
 * 5. trust_score - Trust score calculation
 * 6. certificate - Verification certificate generation
 */

import { TrustScore, type TrustFactor } from '@/domain/shared/value-objects/trust-score'
import { FraudSignal, type FraudSignalType } from '@/domain/verification/entities/fraud-signal'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'

import type {
  PipelineStep,
  PipelineContext,
  PipelineResult,
  StepResult,
  PipelineConfig,
  PipelineLogger,
  PipelineError as _PipelineError,
  PipelineEvent,
  PipelineEventHandler,
} from './types'
import { DEFAULT_PIPELINE_CONFIG } from './types'

/**
 * Interface for document analyzer service
 */
export interface IDocumentAnalyzer {
  analyze(
    buffer: Buffer,
    mimeType: string,
    options?: { documentType?: string }
  ): Promise<{
    success: boolean
    documentType: string
    confidence: number
    extractedData: Record<string, unknown>
    rawText?: string
    error?: string
  }>
}

/**
 * Interface for trust score calculator service
 */
export interface ITrustScoreCalculator {
  calculate(factors: TrustFactor[]): TrustScore
  calculateFromResults(context: PipelineContext): TrustScore
}

/**
 * Default console logger implementation
 */
const defaultLogger: PipelineLogger = {
  info: (message, data) => console.warn(`[Pipeline] INFO: ${message}`, data ?? ''),
  warn: (message, data) => console.warn(`[Pipeline] WARN: ${message}`, data ?? ''),
  error: (message, data) => console.error(`[Pipeline] ERROR: ${message}`, data ?? ''),
  debug: (message, data) => console.warn(`[Pipeline] DEBUG: ${message}`, data ?? ''),
}

/**
 * VerificationPipeline Class
 *
 * Orchestrates the verification process for documents.
 */
export class VerificationPipeline {
  private readonly steps: PipelineStep[] = []
  private readonly config: PipelineConfig
  private readonly logger: PipelineLogger
  private readonly eventHandlers: PipelineEventHandler[] = []

  constructor(
    _documentAnalyzer?: IDocumentAnalyzer,
    trustScoreCalculator?: ITrustScoreCalculator,
    config: Partial<PipelineConfig> = {},
    logger?: PipelineLogger
  ) {
    this.config = { ...DEFAULT_PIPELINE_CONFIG, ...config }
    this.logger = logger ?? defaultLogger
    this.trustScoreCalculator = trustScoreCalculator
  }

  private readonly trustScoreCalculator?: ITrustScoreCalculator

  /**
   * Register a step in the pipeline
   */
  registerStep(step: PipelineStep): this {
    this.steps.push(step)
    return this
  }

  /**
   * Register multiple steps at once
   */
  registerSteps(steps: PipelineStep[]): this {
    steps.forEach((step) => this.registerStep(step))
    return this
  }

  /**
   * Subscribe to pipeline events
   */
  onEvent(handler: PipelineEventHandler): this {
    this.eventHandlers.push(handler)
    return this
  }

  /**
   * Emit a pipeline event
   */
  private async emitEvent(event: PipelineEvent): Promise<void> {
    for (const handler of this.eventHandlers) {
      try {
        await handler(event)
      } catch (error) {
        this.logger.error('Event handler error', {
          event: event.type,
          error: error instanceof Error ? error.message : String(error),
        })
      }
    }
  }

  /**
   * Execute the verification pipeline
   */
  async execute(context: PipelineContext): Promise<PipelineResult> {
    const startTime = Date.now()
    const stepResults: StepResult[] = []
    const fraudSignals: FraudSignal[] = []

    this.logger.info('Pipeline started', {
      documentId: context.documentId,
      userId: context.userId,
      stepsCount: this.steps.length,
    })

    await this.emitEvent({
      type: 'pipeline:started',
      timestamp: new Date(),
      documentId: context.documentId,
      userId: context.userId,
      data: { stepsCount: this.steps.length },
    })

    let pipelineFailed = false

    // Execute each step in sequence
    for (const step of this.steps) {
      // Check if pipeline should stop
      if (pipelineFailed && this.config.stopOnCriticalFailure) {
        this.logger.info(`Skipping step "${step.name}" due to critical failure`, {
          documentId: context.documentId,
        })

        stepResults.push({
          stepName: step.name,
          success: false,
          skipped: true,
          skipReason: 'Pipeline stopped due to critical failure',
          duration: 0,
        })

        continue
      }

      // Check if step can be skipped
      const skipCheck = step.canSkip(context)
      if (skipCheck.skip) {
        this.logger.info(`Skipping step "${step.name}": ${skipCheck.reason}`, {
          documentId: context.documentId,
        })

        await this.emitEvent({
          type: 'step:skipped',
          timestamp: new Date(),
          documentId: context.documentId,
          userId: context.userId,
          stepName: step.name,
          data: { reason: skipCheck.reason },
        })

        stepResults.push({
          stepName: step.name,
          success: true,
          skipped: true,
          skipReason: skipCheck.reason,
          duration: 0,
        })

        continue
      }

      // Execute step with retries
      const result = await this.executeStepWithRetry(step, context)
      stepResults.push(result)

      // Handle step failure
      if (!result.success) {
        if (step.critical) {
          pipelineFailed = true
          this.logger.error(`Critical step "${step.name}" failed`, {
            documentId: context.documentId,
            error: result.error,
          })
        } else {
          this.logger.warn(`Non-critical step "${step.name}" failed, continuing`, {
            documentId: context.documentId,
            error: result.error,
          })
        }
      }
    }

    // Collect fraud signals from context
    if (context.results.fraudDetection?.signals) {
      for (const signal of context.results.fraudDetection.signals) {
        fraudSignals.push(
          FraudSignal.create({
            signalType: this.mapFraudSignalType(signal.type),
            severity: RiskLevel.fromString(signal.severity),
            description: signal.description,
            evidence: { location: signal.location, confidence: signal.confidence },
            source: 'ai_fraud_detection',
          })
        )
      }
    }

    // Calculate final trust score
    let trustScore: TrustScore | null = null
    if (context.results.trustScore) {
      trustScore = context.results.trustScore
    } else if (this.trustScoreCalculator) {
      trustScore = this.trustScoreCalculator.calculateFromResults(context)
    } else {
      trustScore = this.calculateDefaultTrustScore(context, stepResults, fraudSignals)
    }

    const totalDuration = Date.now() - startTime
    const success = !pipelineFailed && stepResults.some((r) => r.success && !r.skipped)

    // Build summary
    const summary = {
      stepsExecuted: stepResults.length,
      stepsSucceeded: stepResults.filter((r) => r.success && !r.skipped).length,
      stepsFailed: stepResults.filter((r) => !r.success && !r.skipped).length,
      stepsSkipped: stepResults.filter((r) => r.skipped).length,
    }

    // Determine if manual review is required
    const requiresManualReview =
      fraudSignals.some((s) => s.requiresManualReview()) ||
      (trustScore !== null && trustScore.value < this.config.minTrustScoreThreshold)

    const result: PipelineResult = {
      success,
      steps: stepResults,
      trustScore,
      fraudSignals,
      errors: context.errors,
      totalDuration,
      requiresManualReview,
      summary,
      completedAt: new Date(),
    }

    this.logger.info('Pipeline completed', {
      documentId: context.documentId,
      success,
      trustScore: trustScore?.value,
      totalDuration,
      summary,
    })

    await this.emitEvent({
      type: success ? 'pipeline:completed' : 'pipeline:failed',
      timestamp: new Date(),
      documentId: context.documentId,
      userId: context.userId,
      data: {
        trustScore: trustScore?.value,
        totalDuration,
        summary,
      },
    })

    return result
  }

  /**
   * Execute a step with retry logic
   */
  private async executeStepWithRetry(
    step: PipelineStep,
    context: PipelineContext
  ): Promise<StepResult> {
    let lastError: string | undefined
    let retryCount = 0

    for (let attempt = 0; attempt <= step.maxRetries; attempt++) {
      if (attempt > 0) {
        retryCount = attempt
        this.logger.info(`Retrying step "${step.name}" (attempt ${attempt + 1}/${step.maxRetries + 1})`, {
          documentId: context.documentId,
        })

        await this.emitEvent({
          type: 'step:retrying',
          timestamp: new Date(),
          documentId: context.documentId,
          userId: context.userId,
          stepName: step.name,
          data: { attempt: attempt + 1, maxRetries: step.maxRetries },
        })

        // Wait before retry
        await this.sleep(step.retryDelayMs * attempt)
      }

      const stepStartTime = Date.now()

      await this.emitEvent({
        type: 'step:started',
        timestamp: new Date(),
        documentId: context.documentId,
        userId: context.userId,
        stepName: step.name,
      })

      try {
        // Execute with timeout
        const result = await this.executeWithTimeout(
          () => step.execute(context),
          step.timeout,
          step.name
        )

        result.retryCount = retryCount

        if (result.success) {
          await this.emitEvent({
            type: 'step:completed',
            timestamp: new Date(),
            documentId: context.documentId,
            userId: context.userId,
            stepName: step.name,
            data: { duration: result.duration },
          })

          return result
        }

        lastError = result.error

        // Check if error is retryable
        if (!this.isRetryableError(result.error)) {
          await this.emitEvent({
            type: 'step:failed',
            timestamp: new Date(),
            documentId: context.documentId,
            userId: context.userId,
            stepName: step.name,
            error: result.error,
          })

          return result
        }
      } catch (error) {
        const duration = Date.now() - stepStartTime
        lastError = error instanceof Error ? error.message : String(error)

        // Record error in context
        context.errors.push({
          step: step.name,
          code: 'STEP_EXECUTION_ERROR',
          message: lastError,
          recoverable: this.isRetryableError(lastError),
          continuable: !step.critical,
          timestamp: new Date(),
          stack: error instanceof Error ? error.stack : undefined,
        })

        if (!this.isRetryableError(lastError)) {
          await this.emitEvent({
            type: 'step:failed',
            timestamp: new Date(),
            documentId: context.documentId,
            userId: context.userId,
            stepName: step.name,
            error: lastError,
          })

          return {
            stepName: step.name,
            success: false,
            error: lastError,
            duration,
            retryCount,
          }
        }
      }
    }

    // All retries exhausted
    await this.emitEvent({
      type: 'step:failed',
      timestamp: new Date(),
      documentId: context.documentId,
      userId: context.userId,
      stepName: step.name,
      error: lastError ?? 'Unknown error after retries',
    })

    return {
      stepName: step.name,
      success: false,
      error: lastError ?? 'Step failed after all retry attempts',
      duration: 0,
      retryCount,
    }
  }

  /**
   * Execute a function with a timeout
   */
  private async executeWithTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number,
    stepName: string
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Step "${stepName}" timed out after ${timeoutMs}ms`))
      }, timeoutMs)

      fn()
        .then((result) => {
          clearTimeout(timeout)
          resolve(result)
        })
        .catch((error) => {
          clearTimeout(timeout)
          reject(error)
        })
    })
  }

  /**
   * Check if an error is retryable
   */
  private isRetryableError(error: string | undefined): boolean {
    if (!error) return false

    const retryablePatterns = [
      'timeout',
      'network',
      'connection',
      'ECONNRESET',
      'ETIMEDOUT',
      'rate limit',
      'temporarily unavailable',
      '503',
      '502',
      '504',
    ]

    const lowerError = error.toLowerCase()
    return retryablePatterns.some((pattern) => lowerError.includes(pattern.toLowerCase()))
  }

  /**
   * Sleep for a specified duration
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * Map AI fraud signal types to domain fraud signal types
   */
  private mapFraudSignalType(type: string): FraudSignalType {
    const mapping: Record<string, FraudSignalType> = {
      tampered_text: 'document_tampering',
      inconsistent_fonts: 'document_tampering',
      modified_image: 'document_tampering',
      synthetic_document: 'document_tampering',
      duplicate_document: 'duplicate_submission',
      mismatched_data: 'data_inconsistency',
      expired_document: 'other',
      suspicious_pattern: 'behavioral_anomaly',
    }

    return mapping[type] ?? 'other'
  }

  /**
   * Calculate a default trust score when no calculator is provided
   */
  private calculateDefaultTrustScore(
    context: PipelineContext,
    stepResults: StepResult[],
    fraudSignals: FraudSignal[]
  ): TrustScore {
    const factors: TrustFactor[] = []

    // OCR quality factor
    if (context.results.ocr) {
      factors.push({
        name: 'OCR Quality',
        weight: 0.15,
        score: context.results.ocr.confidence,
        maxScore: 100,
      })
    }

    // AI Analysis factor
    if (context.results.aiAnalysis) {
      factors.push({
        name: 'AI Analysis',
        weight: 0.4,
        score: context.results.aiAnalysis.overallConfidence * 100,
        maxScore: 100,
      })
    }

    // Fraud detection factor
    if (context.results.fraudDetection) {
      const riskScore = context.results.fraudDetection.riskScore
      factors.push({
        name: 'Fraud Risk',
        weight: 0.3,
        score: (1 - riskScore) * 100, // Invert: lower risk = higher score
        maxScore: 100,
      })
    }

    // Step completion factor
    const successfulSteps = stepResults.filter((r) => r.success && !r.skipped).length
    const totalSteps = stepResults.filter((r) => !r.skipped).length
    if (totalSteps > 0) {
      factors.push({
        name: 'Process Completion',
        weight: 0.15,
        score: (successfulSteps / totalSteps) * 100,
        maxScore: 100,
      })
    }

    // Apply fraud penalty
    if (fraudSignals.length > 0) {
      const severityPenalty = fraudSignals.reduce((sum, signal) => {
        return sum + signal.severity.severity * 0.1
      }, 0)

      factors.push({
        name: 'Fraud Penalty',
        weight: Math.min(severityPenalty, 0.5),
        score: 0,
        maxScore: 100,
      })
    }

    return TrustScore.calculate(factors)
  }

  /**
   * Create a new pipeline context
   */
  static createContext(params: {
    documentId: string
    userId: string
    documentBuffer: Buffer
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
    fileName?: string
    expectedDocumentType?: string
    storageUrl?: string
    correlationId?: string
    source?: string
  }): PipelineContext {
    return {
      documentId: params.documentId,
      userId: params.userId,
      documentBuffer: params.documentBuffer,
      mimeType: params.mimeType,
      fileName: params.fileName,
      expectedDocumentType: params.expectedDocumentType,
      storageUrl: params.storageUrl,
      results: {},
      errors: [],
      metadata: {
        startedAt: new Date(),
        correlationId: params.correlationId,
        source: params.source,
      },
    }
  }
}
