/**
 * Verification Pipeline Types
 *
 * Type definitions for the document verification pipeline infrastructure.
 * The pipeline orchestrates multiple verification steps in sequence,
 * handling failures and aggregating results.
 */

import type { FraudSignal } from '@/domain/verification/entities/fraud-signal'
import type { TrustScore } from '@/domain/shared/value-objects/trust-score'
import type { OCRResult } from '@/infrastructure/ai/ocr/types'
import type {
  DocumentAnalysisResult,
  AIFraudDetectionResponse,
} from '@/infrastructure/ai/providers/types'

/**
 * Result of a single pipeline step execution
 */
export interface StepResult<T = unknown> {
  /** Name of the step that was executed */
  stepName: string
  /** Whether the step completed successfully */
  success: boolean
  /** Result data if successful */
  data?: T
  /** Error message if failed */
  error?: string
  /** Execution duration in milliseconds */
  duration: number
  /** Whether this step was skipped */
  skipped?: boolean
  /** Reason for skipping if applicable */
  skipReason?: string
  /** Number of retry attempts made */
  retryCount?: number
}

/**
 * Context passed through the pipeline, accumulating results from each step
 */
export interface PipelineContext {
  /** ID of the document being verified */
  documentId: string
  /** ID of the user who owns the document */
  userId: string
  /** Document file buffer for processing */
  documentBuffer: Buffer
  /** MIME type of the document */
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
  /** Original filename */
  fileName?: string
  /** Expected document type (optional hint) */
  expectedDocumentType?: string
  /** Storage URL if document is already stored */
  storageUrl?: string

  /**
   * Results accumulated from pipeline steps.
   * Each step can add its results here for subsequent steps to consume.
   */
  results: {
    /** OCR extraction result */
    ocr?: OCRResult
    /** AI document analysis result */
    aiAnalysis?: DocumentAnalysisResult
    /** Fraud detection response */
    fraudDetection?: AIFraudDetectionResponse
    /** Calculated trust score */
    trustScore?: TrustScore
    /** Certificate ID if generated */
    certificateId?: string
    /** Raw extracted text */
    rawText?: string
    /** Additional step-specific data */
    [key: string]: unknown
  }

  /**
   * Errors encountered during pipeline execution.
   * Non-critical errors are collected here while pipeline continues.
   */
  errors: PipelineError[]

  /**
   * Metadata about the pipeline execution
   */
  metadata: {
    /** When the pipeline started */
    startedAt: Date
    /** Correlation ID for tracing */
    correlationId?: string
    /** Request source (api, background, retry) */
    source?: string
    /** Additional context */
    [key: string]: unknown
  }
}

/**
 * Error that occurred during pipeline execution
 */
export interface PipelineError {
  /** Step where the error occurred */
  step: string
  /** Error code for programmatic handling */
  code: string
  /** Human-readable error message */
  message: string
  /** Whether this error is recoverable */
  recoverable: boolean
  /** Whether the pipeline can continue after this error */
  continuable: boolean
  /** When the error occurred */
  timestamp: Date
  /** Stack trace if available */
  stack?: string
}

/**
 * Final result of the verification pipeline
 */
export interface PipelineResult {
  /** Whether the entire pipeline completed successfully */
  success: boolean
  /** Results from each step that was executed */
  steps: StepResult[]
  /** Final calculated trust score */
  trustScore: TrustScore | null
  /** Detected fraud signals */
  fraudSignals: FraudSignal[]
  /** Aggregated errors from all steps */
  errors: PipelineError[]
  /** Total pipeline execution duration in milliseconds */
  totalDuration: number
  /** Whether manual review is required */
  requiresManualReview: boolean
  /** Summary of the verification */
  summary: {
    /** Total steps executed */
    stepsExecuted: number
    /** Steps that succeeded */
    stepsSucceeded: number
    /** Steps that failed */
    stepsFailed: number
    /** Steps that were skipped */
    stepsSkipped: number
  }
  /** When the pipeline completed */
  completedAt: Date
}

/**
 * Interface for a single verification step in the pipeline
 */
export interface PipelineStep<TResult = unknown> {
  /** Unique name identifying this step */
  readonly name: string

  /**
   * Execute the step with the current pipeline context
   * @param context - The pipeline context with accumulated results
   * @returns Promise resolving to the step result
   */
  execute(context: PipelineContext): Promise<StepResult<TResult>>

  /**
   * Determine if this step can be skipped given the current context
   * @param context - The pipeline context to evaluate
   * @returns true if the step should be skipped, optionally with a reason
   */
  canSkip(context: PipelineContext): { skip: boolean; reason?: string }

  /**
   * Maximum time in milliseconds this step is allowed to run
   * After this timeout, the step will be aborted
   */
  readonly timeout: number

  /**
   * Whether this step is critical (pipeline should stop on failure)
   * Non-critical steps allow the pipeline to continue on failure
   */
  readonly critical: boolean

  /**
   * Number of retry attempts for transient failures
   */
  readonly maxRetries: number

  /**
   * Delay between retries in milliseconds
   */
  readonly retryDelayMs: number
}

/**
 * Configuration for the verification pipeline
 */
export interface PipelineConfig {
  /** Whether to stop on first critical failure */
  stopOnCriticalFailure: boolean
  /** Global timeout for the entire pipeline in milliseconds */
  globalTimeout: number
  /** Whether to run non-dependent steps in parallel */
  parallelExecution: boolean
  /** Maximum concurrent steps when parallel execution is enabled */
  maxConcurrentSteps: number
  /** Minimum trust score threshold for passing */
  minTrustScoreThreshold: number
  /** Enable detailed logging */
  verboseLogging: boolean
}

/**
 * Default pipeline configuration
 */
export const DEFAULT_PIPELINE_CONFIG: PipelineConfig = {
  stopOnCriticalFailure: true,
  globalTimeout: 300_000, // 5 minutes
  parallelExecution: false,
  maxConcurrentSteps: 3,
  minTrustScoreThreshold: 50,
  verboseLogging: false,
}

/**
 * Logger interface for pipeline operations
 */
export interface PipelineLogger {
  info(message: string, data?: Record<string, unknown>): void
  warn(message: string, data?: Record<string, unknown>): void
  error(message: string, data?: Record<string, unknown>): void
  debug(message: string, data?: Record<string, unknown>): void
}

/**
 * Events emitted during pipeline execution
 */
export type PipelineEventType =
  | 'pipeline:started'
  | 'pipeline:completed'
  | 'pipeline:failed'
  | 'step:started'
  | 'step:completed'
  | 'step:failed'
  | 'step:skipped'
  | 'step:retrying'

/**
 * Pipeline event data
 */
export interface PipelineEvent {
  type: PipelineEventType
  timestamp: Date
  documentId: string
  userId: string
  stepName?: string
  data?: Record<string, unknown>
  error?: string
}

/**
 * Pipeline event handler
 */
export type PipelineEventHandler = (event: PipelineEvent) => void | Promise<void>
