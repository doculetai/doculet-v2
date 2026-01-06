/**
 * Fraud Detection Rule Interface
 *
 * Base interfaces for the rule-based fraud detection system.
 * Rules are executed against document submissions and return fraud signals.
 */

import type { FraudSignalTypeValue } from '@/domain/fraud/value-objects/fraud-signal-type'

/**
 * Context provided to fraud rules for analysis
 */
export interface FraudRuleContext {
  /** Unique identifier for the document being analyzed */
  documentId: string
  /** User who submitted the document */
  userId: string
  /** Type of document (transcript, bank_statement, etc.) */
  documentType: string
  /** Extracted data from the document */
  documentData: Record<string, unknown>
  /** Raw image buffer for image analysis rules */
  imageBuffer?: Buffer
  /** Additional metadata about the document/submission */
  metadata?: DocumentMetadata
  /** User's previous submission history */
  userHistory?: UserSubmissionHistory
  /** Geographic context for location-based rules */
  geoContext?: GeographicContext
  /** OCR results for text analysis rules */
  ocrResults?: OCRResults
}

/**
 * Document metadata for analysis
 */
export interface DocumentMetadata {
  /** File name */
  fileName?: string
  /** MIME type */
  mimeType?: string
  /** File size in bytes */
  fileSize?: number
  /** SHA-256 hash of the document */
  sha256Hash?: string
  /** Perceptual hash for image similarity */
  perceptualHash?: string
  /** Upload timestamp */
  uploadedAt?: Date
  /** EXIF data extracted from image */
  exifData?: ExifData
  /** Image dimensions */
  imageDimensions?: ImageDimensions
}

/**
 * EXIF metadata from images
 */
export interface ExifData {
  /** Camera make */
  make?: string
  /** Camera model */
  model?: string
  /** Software used to process image */
  software?: string
  /** Date/time original */
  dateTimeOriginal?: string
  /** Date/time digitized */
  dateTimeDigitized?: string
  /** GPS latitude */
  gpsLatitude?: number
  /** GPS longitude */
  gpsLongitude?: number
  /** Orientation */
  orientation?: number
  /** Color space */
  colorSpace?: string
  /** Compression type */
  compression?: string
  /** DPI X */
  dpiX?: number
  /** DPI Y */
  dpiY?: number
  /** Raw EXIF data */
  raw?: Record<string, unknown>
}

/**
 * Image dimensions
 */
export interface ImageDimensions {
  width: number
  height: number
  aspectRatio: number
}

/**
 * User's submission history for behavioral analysis
 */
export interface UserSubmissionHistory {
  /** Total submissions all time */
  totalSubmissions: number
  /** Submissions in the last hour */
  submissionsLastHour: number
  /** Submissions in the last 24 hours */
  submissionsLast24Hours: number
  /** Submissions in the last 7 days */
  submissionsLast7Days: number
  /** Previous fraud flags detected */
  previousFlags: PreviousFlag[]
  /** Document hashes from previous submissions */
  previousHashes: string[]
  /** Perceptual hashes from previous submissions */
  previousPerceptualHashes: string[]
  /** First submission date */
  firstSubmissionDate?: Date
  /** Last submission date */
  lastSubmissionDate?: Date
  /** Success rate of previous submissions */
  successRate?: number
  /** Account age in days */
  accountAgeDays?: number
}

/**
 * Previous fraud flag
 */
export interface PreviousFlag {
  signalType: FraudSignalTypeValue
  detectedAt: Date
  severity: 'low' | 'medium' | 'high' | 'critical'
  resolved: boolean
}

/**
 * Geographic context for location analysis
 */
export interface GeographicContext {
  /** IP address of the submission */
  ipAddress?: string
  /** Detected country from IP */
  country?: string
  /** Detected region/state from IP */
  region?: string
  /** Detected city from IP */
  city?: string
  /** Timezone from client */
  timezone?: string
  /** Expected country for the document */
  expectedCountry?: string
  /** Expected timezone */
  expectedTimezone?: string
  /** Whether VPN/proxy is detected */
  isVpnOrProxy?: boolean
  /** Previous IP addresses used */
  previousIpAddresses?: string[]
  /** Previous countries detected */
  previousCountries?: string[]
}

/**
 * OCR results for text analysis
 */
export interface OCRResults {
  /** Full extracted text */
  fullText: string
  /** Overall confidence (0-100) */
  confidence: number
  /** Individual word results */
  words: OCRWord[]
  /** Line-by-line results */
  lines: OCRLine[]
  /** Detected language */
  language?: string
}

/**
 * OCR word result
 */
export interface OCRWord {
  text: string
  confidence: number
  boundingBox?: {
    x: number
    y: number
    width: number
    height: number
  }
}

/**
 * OCR line result
 */
export interface OCRLine {
  text: string
  confidence: number
  words: OCRWord[]
}

/**
 * Result from a fraud rule execution
 */
export interface FraudRuleResult {
  /** Whether the rule was triggered (fraud signal detected) */
  triggered: boolean
  /** Type of fraud signal detected */
  signalType: FraudSignalTypeValue
  /** Confidence in the detection (0-100) */
  confidence: number
  /** Additional details about the detection */
  details: FraudRuleDetails
}

/**
 * Details about a fraud rule detection
 */
export interface FraudRuleDetails {
  /** Human-readable description */
  description?: string
  /** What was detected */
  detected?: string
  /** What was expected */
  expected?: string
  /** Specific evidence points */
  evidence?: Record<string, unknown>
  /** Severity recommendation */
  severityRecommendation?: 'low' | 'medium' | 'high' | 'critical'
  /** Whether manual review is recommended */
  recommendManualReview?: boolean
  /** Related document IDs */
  relatedDocuments?: string[]
}

/**
 * Base interface for all fraud detection rules
 */
export interface FraudRule {
  /** Unique name for the rule */
  readonly name: string
  /** Human-readable description */
  readonly description: string
  /** Weight of this rule in overall fraud scoring (0-1) */
  readonly weight: number
  /** Whether the rule is currently enabled */
  enabled: boolean
  /** Category of the rule */
  readonly category: FraudRuleCategory
  /** Required context fields for this rule */
  readonly requiredContext: (keyof FraudRuleContext)[]

  /**
   * Execute the fraud detection rule
   * @param context The context to analyze
   * @returns The result of the rule execution
   */
  execute(context: FraudRuleContext): Promise<FraudRuleResult>

  /**
   * Check if the rule can run with the given context
   * @param context The context to check
   * @returns Whether all required context is available
   */
  canExecute(context: FraudRuleContext): boolean
}

/**
 * Categories of fraud rules
 */
export type FraudRuleCategory =
  | 'document' // Document-level analysis
  | 'cross-document' // Cross-document comparison
  | 'behavioral' // User behavior analysis
  | 'data' // Data consistency analysis
  | 'image' // Image manipulation detection

/**
 * Abstract base class for fraud rules
 */
export abstract class BaseFraudRule implements FraudRule {
  abstract readonly name: string
  abstract readonly description: string
  abstract readonly weight: number
  abstract readonly category: FraudRuleCategory
  abstract readonly requiredContext: (keyof FraudRuleContext)[]

  enabled: boolean = true

  /**
   * Execute the rule - to be implemented by subclasses
   */
  abstract execute(context: FraudRuleContext): Promise<FraudRuleResult>

  /**
   * Check if all required context fields are available
   */
  canExecute(context: FraudRuleContext): boolean {
    for (const field of this.requiredContext) {
      if (context[field] === undefined || context[field] === null) {
        return false
      }
    }
    return true
  }

  /**
   * Create a non-triggered result
   */
  protected createNonTriggeredResult(signalType: FraudSignalTypeValue): FraudRuleResult {
    return {
      triggered: false,
      signalType,
      confidence: 0,
      details: {},
    }
  }

  /**
   * Create a triggered result
   */
  protected createTriggeredResult(
    signalType: FraudSignalTypeValue,
    confidence: number,
    details: FraudRuleDetails
  ): FraudRuleResult {
    return {
      triggered: true,
      signalType,
      confidence: Math.min(100, Math.max(0, confidence)),
      details,
    }
  }
}

/**
 * Rule execution statistics
 */
export interface RuleExecutionStats {
  ruleName: string
  executionTimeMs: number
  triggered: boolean
  error?: string
}

/**
 * Aggregate result from running all rules
 */
export interface FraudRulesExecutionResult {
  /** Individual rule results */
  ruleResults: Array<{
    rule: string
    result: FraudRuleResult
    executionTimeMs: number
  }>
  /** Rules that were skipped (insufficient context) */
  skippedRules: string[]
  /** Rules that failed with errors */
  failedRules: Array<{
    rule: string
    error: string
  }>
  /** Total execution time */
  totalExecutionTimeMs: number
  /** Number of rules triggered */
  triggeredCount: number
  /** Calculated overall risk score (0-100) */
  overallRiskScore: number
}
