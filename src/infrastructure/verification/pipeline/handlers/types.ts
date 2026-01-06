/**
 * Pipeline Handler Types
 *
 * Type definitions for verification outcome handlers.
 * Handlers process different verification outcomes and determine next actions.
 */

import type { Verification } from '@/domain/verification/aggregates/verification'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import type { FraudSignalType } from '@/domain/verification/entities/fraud-signal'

// ============================================================================
// Handler Actions
// ============================================================================

/**
 * Actions that handlers can return to control verification flow.
 */
export type HandlerAction =
  | 'continue'        // Proceed with verification
  | 'retry'           // Retry with different provider/method
  | 'manual_review'   // Escalate to human reviewer
  | 'reject'          // Reject the verification
  | 'request_reupload' // Request user to reupload document

// ============================================================================
// Pipeline Result Types
// ============================================================================

/**
 * OCR extraction result from document processing
 */
export interface OcrResult {
  confidence: number
  extractedText: string
  documentType: string
  qualityIssues?: DocumentQualityIssue[]
}

/**
 * AI analysis result from document verification
 */
export interface AiAnalysisResult {
  confidence: number
  provider: string
  documentValid: boolean
  extractedData: Record<string, unknown>
  issues?: string[]
}

/**
 * Document quality issues detected during processing
 */
export interface DocumentQualityIssue {
  type: 'blur' | 'low_resolution' | 'poor_lighting' | 'orientation' | 'cropping' | 'glare' | 'other'
  severity: 'low' | 'medium' | 'high'
  description: string
  location?: { x: number; y: number; width: number; height: number }
}

/**
 * Result from the verification pipeline
 */
export interface PipelineResult {
  verificationId: string
  documentId: string
  userId: string
  overallConfidence: number
  ocrResult?: OcrResult
  aiResult?: AiAnalysisResult
  riskLevel: RiskLevelType
  fraudSignals: FraudSignalSummary[]
  trustScore: number
  processingTimeMs: number
  retryCount: number
  maxRetries: number
}

/**
 * Summarized fraud signal for pipeline context
 */
export interface FraudSignalSummary {
  type: FraudSignalType
  severity: RiskLevelType
  description: string
  source: string
}

// ============================================================================
// User Context
// ============================================================================

/**
 * User context for handler decisions
 */
export interface UserContext {
  userId: string
  email: string
  tier: string
  uploadAttempts: number
  maxUploadAttempts: number
  previousVerifications: number
  hasActiveVerification: boolean
  createdAt: Date
}

// ============================================================================
// Handler Context
// ============================================================================

/**
 * Context passed to handlers for decision-making.
 * Contains all information needed to determine the appropriate action.
 */
export interface HandlerContext {
  /** The verification aggregate being processed */
  verification: Verification

  /** Results from the verification pipeline */
  pipelineResult: PipelineResult

  /** User context for the verification */
  user: UserContext

  /** Timestamp when handler was invoked */
  handledAt: Date

  /** Previous handler results if chained */
  previousResults?: HandlerResult[]
}

// ============================================================================
// Handler Result
// ============================================================================

/**
 * Next steps to be taken after handler execution
 */
export interface NextStep {
  type: 'notification' | 'queue_item' | 'schedule_retry' | 'update_status' | 'create_record'
  payload: Record<string, unknown>
  priority: 'low' | 'normal' | 'high' | 'urgent'
}

/**
 * Result returned by handlers after processing
 */
export interface HandlerResult {
  /** The action to take */
  action: HandlerAction

  /** Human-readable reason for the action */
  reason: string

  /** Detailed reason code for programmatic handling */
  reasonCode: string

  /** Steps to execute after this handler */
  nextSteps: NextStep[]

  /** Handler-specific metadata for audit logging */
  metadata: Record<string, unknown>

  /** Whether to allow user appeal (for rejections) */
  allowAppeal?: boolean

  /** Confidence in the handler's decision (0-100) */
  handlerConfidence: number
}

// ============================================================================
// Handler Interface
// ============================================================================

/**
 * Base interface for all verification outcome handlers.
 * Handlers are stateless and should be testable in isolation.
 */
export interface IVerificationHandler {
  /** Unique identifier for the handler */
  readonly handlerId: string

  /** Human-readable name */
  readonly name: string

  /** Handler priority (higher = runs first) */
  readonly priority: number

  /**
   * Check if this handler should process the given context
   */
  canHandle(context: HandlerContext): boolean

  /**
   * Process the verification context and return a result
   */
  handle(context: HandlerContext): Promise<HandlerResult>
}

// ============================================================================
// Handler Configuration
// ============================================================================

/**
 * Configuration for handler thresholds
 */
export interface HandlerConfig {
  /** Minimum confidence threshold (0-100) */
  minConfidenceThreshold: number

  /** Borderline confidence range */
  borderlineConfidenceRange: { min: number; max: number }

  /** Trust score rejection threshold */
  trustScoreRejectionThreshold: number

  /** Maximum reupload attempts allowed */
  maxReuploadAttempts: number

  /** Critical fraud signal types */
  criticalFraudSignals: FraudSignalType[]
}

/**
 * Default handler configuration
 */
export const DEFAULT_HANDLER_CONFIG: HandlerConfig = {
  minConfidenceThreshold: 70,
  borderlineConfidenceRange: { min: 50, max: 70 },
  trustScoreRejectionThreshold: 30,
  maxReuploadAttempts: 3,
  criticalFraudSignals: [
    'document_tampering',
    'identity_mismatch',
    'blacklist_match',
  ],
}

// ============================================================================
// Audit Log Types
// ============================================================================

/**
 * Audit entry for handler execution
 */
export interface HandlerAuditEntry {
  handlerId: string
  handlerName: string
  context: {
    verificationId: string
    documentId: string
    userId: string
    trustScore: number
    riskLevel: RiskLevelType
    overallConfidence: number
  }
  result: {
    action: HandlerAction
    reason: string
    reasonCode: string
    handlerConfidence: number
  }
  executedAt: Date
  durationMs: number
}
