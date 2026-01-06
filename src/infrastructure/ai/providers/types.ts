/**
 * AI Provider Types
 *
 * Type definitions for AI-powered document verification services.
 * These types define the interface for document analysis, text extraction,
 * and fraud detection capabilities.
 */

/**
 * AI provider configuration
 */
export interface AIProviderConfig {
  apiKey: string
  model?: string
  maxTokens?: number
  temperature?: number
  timeout?: number
}

/**
 * Supported document types for analysis
 */
export type DocumentType =
  | 'passport'
  | 'national_id'
  | 'drivers_license'
  | 'utility_bill'
  | 'bank_statement'
  | 'academic_transcript'
  | 'admission_letter'
  | 'proof_of_address'
  | 'other'

/**
 * Extracted field from document with confidence score
 */
export interface ExtractedField {
  /** Field name (e.g., 'full_name', 'date_of_birth') */
  fieldName: string
  /** Extracted value */
  value: string
  /** Confidence score (0-1) */
  confidence: number
  /** Bounding box coordinates if available */
  boundingBox?: {
    x: number
    y: number
    width: number
    height: number
  }
}

/**
 * Document analysis result containing extracted fields and metadata
 */
export interface DocumentAnalysisResult {
  /** Detected document type */
  documentType: DocumentType
  /** Confidence in document type detection (0-1) */
  documentTypeConfidence: number
  /** Extracted fields from the document */
  extractedFields: ExtractedField[]
  /** Overall extraction confidence (0-1) */
  overallConfidence: number
  /** Raw OCR text if available */
  rawText?: string
  /** Document quality assessment */
  quality: {
    isReadable: boolean
    blurScore?: number
    brightnessScore?: number
    issues?: string[]
  }
  /** Additional metadata */
  metadata: {
    pageCount?: number
    language?: string
    processingTimeMs?: number
  }
}

/**
 * Fraud signal detected in document
 */
export interface FraudSignal {
  /** Type of fraud signal */
  type:
    | 'tampered_text'
    | 'inconsistent_fonts'
    | 'modified_image'
    | 'synthetic_document'
    | 'duplicate_document'
    | 'mismatched_data'
    | 'expired_document'
    | 'suspicious_pattern'
    | 'other'
  /** Description of the detected issue */
  description: string
  /** Confidence in this detection (0-1) */
  confidence: number
  /** Location in document if applicable */
  location?: string
  /** Severity level */
  severity: 'low' | 'medium' | 'high' | 'critical'
}

/**
 * Request for document analysis
 */
export interface AIAnalysisRequest {
  /** Document image as base64 string */
  imageBase64: string
  /** MIME type of the image */
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
  /** Expected document type (optional hint) */
  expectedDocumentType?: DocumentType
  /** Fields to specifically look for */
  fieldsToExtract?: string[]
  /** Additional context for analysis */
  context?: string
}

/**
 * Response from document analysis
 */
export interface AIAnalysisResponse {
  /** Whether analysis was successful */
  success: boolean
  /** Analysis result if successful */
  result?: DocumentAnalysisResult
  /** Error message if failed */
  error?: string
  /** Provider used for analysis */
  provider: string
  /** Processing time in milliseconds */
  processingTimeMs: number
}

/**
 * Request for fraud detection
 */
export interface AIFraudDetectionRequest {
  /** Document image as base64 string */
  imageBase64: string
  /** MIME type of the image */
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
  /** Extracted data to validate against */
  extractedData?: Record<string, string>
  /** User-provided data to compare */
  providedData?: Record<string, string>
  /** Document type for type-specific checks */
  documentType?: DocumentType
}

/**
 * Response from fraud detection
 */
export interface AIFraudDetectionResponse {
  /** Whether detection was successful */
  success: boolean
  /** Overall fraud risk score (0-1, higher = more suspicious) */
  riskScore: number
  /** Risk level classification */
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  /** Detected fraud signals */
  signals: FraudSignal[]
  /** Whether document passes verification */
  passesVerification: boolean
  /** Reason for failure if applicable */
  failureReason?: string
  /** Provider used for detection */
  provider: string
  /** Processing time in milliseconds */
  processingTimeMs: number
  /** Error message if failed */
  error?: string
}

/**
 * Text extraction request
 */
export interface AITextExtractionRequest {
  /** Document image as base64 string */
  imageBase64: string
  /** MIME type of the image */
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
  /** Language hint for better extraction */
  languageHint?: string
}

/**
 * Text extraction response
 */
export interface AITextExtractionResponse {
  /** Whether extraction was successful */
  success: boolean
  /** Extracted text */
  text?: string
  /** Confidence in extraction (0-1) */
  confidence?: number
  /** Provider used */
  provider: string
  /** Processing time in milliseconds */
  processingTimeMs: number
  /** Error message if failed */
  error?: string
}

/**
 * AI Provider error with details
 */
export interface ProviderError {
  /** Error code */
  code:
    | 'API_ERROR'
    | 'RATE_LIMITED'
    | 'INVALID_INPUT'
    | 'NOT_CONFIGURED'
    | 'TIMEOUT'
    | 'NETWORK_ERROR'
    | 'INVALID_RESPONSE'
    | 'UNKNOWN'
  /** Error message */
  message: string
  /** Provider that produced the error */
  provider: string
  /** Whether error is retryable */
  retryable: boolean
  /** Original error if available */
  originalError?: unknown
}

/**
 * AI Provider interface for document verification
 */
export interface AIProvider {
  /** Provider name identifier */
  readonly name: string

  /**
   * Check if the provider is properly configured
   */
  isConfigured(): boolean

  /**
   * Analyze a document image and extract structured data
   * @param request - Analysis request containing image and options
   * @returns Analysis response with extracted fields
   */
  analyze(request: AIAnalysisRequest): Promise<AIAnalysisResponse>

  /**
   * Extract raw text from a document image
   * @param request - Text extraction request
   * @returns Extracted text response
   */
  extractText(request: AITextExtractionRequest): Promise<AITextExtractionResponse>

  /**
   * Detect potential fraud signals in a document
   * @param request - Fraud detection request
   * @returns Fraud detection response with risk assessment
   */
  detectFraud(request: AIFraudDetectionRequest): Promise<AIFraudDetectionResponse>
}
