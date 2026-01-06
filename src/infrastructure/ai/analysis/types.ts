/**
 * Document Analysis Types
 *
 * Types for the document analysis infrastructure that coordinates
 * OCR and AI for document verification.
 */

/**
 * Supported document types for analysis
 */
export enum DocumentType {
  TRANSCRIPT = 'transcript',
  BANK_STATEMENT = 'bank_statement',
  EMPLOYMENT_LETTER = 'employment_letter',
  CERTIFICATE = 'certificate',
  PAYSLIP = 'payslip',
  ID_DOCUMENT = 'id_document',
  OTHER = 'other',
}

/**
 * Bounding box for field location in document
 */
export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
  page?: number
}

/**
 * Extracted field from document
 */
export interface ExtractedField {
  /** Field name/label */
  name: string
  /** Extracted value */
  value: string
  /** Confidence score (0-100) */
  confidence: number
  /** Location in document */
  location?: BoundingBox
  /** Data type of the field */
  dataType?: 'string' | 'number' | 'date' | 'currency' | 'boolean'
  /** Raw value before normalization */
  rawValue?: string
}

/**
 * Fraud signal severity levels
 */
export type FraudSeverity = 'low' | 'medium' | 'high' | 'critical'

/**
 * Types of fraud signals
 */
export type FraudSignalType =
  | 'font_inconsistency'
  | 'text_alignment_anomaly'
  | 'date_format_inconsistency'
  | 'suspicious_pattern'
  | 'future_date'
  | 'round_number_pattern'
  | 'image_manipulation'
  | 'low_quality_region'
  | 'copy_paste_detection'
  | 'metadata_tampering'
  | 'digital_signature_missing'
  | 'watermark_anomaly'
  | 'ocr_confidence_drop'
  | 'text_overlay_detected'
  | 'inconsistent_spacing'

/**
 * Fraud signal detected during analysis
 */
export interface FraudSignal {
  /** Type of fraud signal */
  type: FraudSignalType
  /** Severity of the signal */
  severity: FraudSeverity
  /** Human-readable description */
  description: string
  /** Evidence supporting the detection */
  evidence: FraudEvidence
  /** Location in document where detected */
  location?: BoundingBox
  /** Detection confidence (0-100) */
  confidence: number
}

/**
 * Evidence for fraud detection
 */
export interface FraudEvidence {
  /** What was detected */
  detected: string
  /** Expected value/pattern if applicable */
  expected?: string
  /** Actual value/pattern found */
  actual?: string
  /** Additional context */
  context?: Record<string, unknown>
}

/**
 * OCR result from Tesseract
 */
export interface OCRResultData {
  /** Full extracted text */
  text: string
  /** Overall confidence (0-100) */
  confidence: number
  /** Individual word results */
  words: OCRWord[]
  /** Line-by-line results */
  lines: OCRLine[]
  /** Processing time in ms */
  processingTimeMs: number
  /** Detected language */
  language: string
}

/**
 * OCR word result
 */
export interface OCRWord {
  text: string
  confidence: number
  boundingBox: BoundingBox
  fontSize?: number
  fontFamily?: string
}

/**
 * OCR line result
 */
export interface OCRLine {
  text: string
  confidence: number
  boundingBox: BoundingBox
  words: OCRWord[]
}

/**
 * Document quality assessment
 */
export interface DocumentQuality {
  /** Overall quality score (0-100) */
  score: number
  /** Resolution assessment */
  resolution: 'low' | 'medium' | 'high'
  /** Clarity assessment */
  clarity: 'blurry' | 'clear' | 'very_clear'
  /** Detected issues */
  issues: string[]
}

/**
 * Analysis result from the document analyzer
 */
export interface AnalysisResult {
  /** Whether analysis succeeded */
  success: boolean
  /** Detected document type */
  documentType: DocumentType
  /** Document type confidence (0-100) */
  documentTypeConfidence: number
  /** Extracted fields */
  fields: ExtractedField[]
  /** Detected fraud signals */
  fraudSignals: FraudSignal[]
  /** Overall confidence score (0-100) */
  overallConfidence: number
  /** OCR result data */
  ocrResult: OCRResultData
  /** Document quality assessment */
  quality: DocumentQuality
  /** Raw AI analysis response */
  aiAnalysis?: AIAnalysisResponse
  /** Processing metadata */
  metadata: AnalysisMetadata
  /** Error message if failed */
  error?: string
}

/**
 * AI analysis response structure
 */
export interface AIAnalysisResponse {
  /** Document classification */
  classification: {
    type: DocumentType
    confidence: number
    alternativeTypes?: Array<{ type: DocumentType; confidence: number }>
  }
  /** Extracted entities */
  entities: Array<{
    type: string
    value: string
    confidence: number
    context?: string
  }>
  /** Document summary */
  summary: string
  /** Key findings */
  findings: string[]
  /** Potential issues detected */
  issues: string[]
  /** Verification recommendations */
  recommendations: string[]
}

/**
 * Analysis processing metadata
 */
export interface AnalysisMetadata {
  /** Total processing time in ms */
  totalTimeMs: number
  /** OCR processing time in ms */
  ocrTimeMs: number
  /** AI processing time in ms */
  aiTimeMs: number
  /** Fraud detection time in ms */
  fraudDetectionTimeMs: number
  /** Timestamp of analysis */
  timestamp: Date
  /** Version of analysis pipeline */
  pipelineVersion: string
  /** Document hash for deduplication */
  documentHash: string
  /** File size in bytes */
  fileSizeBytes: number
  /** MIME type of document */
  mimeType: string
}

/**
 * Options for document analysis
 */
export interface AnalysisOptions {
  /** Language hint for OCR */
  language?: string
  /** Skip fraud detection */
  skipFraudDetection?: boolean
  /** Skip AI analysis */
  skipAIAnalysis?: boolean
  /** Minimum confidence threshold */
  minConfidence?: number
  /** Extract specific fields only */
  fieldsToExtract?: string[]
  /** Document type hint */
  expectedDocumentType?: DocumentType
  /** Enable enhanced fraud detection */
  enhancedFraudDetection?: boolean
  /** Maximum processing time in ms */
  timeout?: number
  /** Enable debug logging */
  debug?: boolean
}

/**
 * Transcript-specific extracted data
 */
export interface TranscriptData {
  studentName?: string
  studentId?: string
  institutionName?: string
  program?: string
  degree?: string
  graduationDate?: string
  gpa?: number
  cgpa?: number
  courses: Array<{
    code?: string
    name: string
    credits?: number
    grade?: string
    score?: number
    semester?: string
    year?: string
  }>
  totalCredits?: number
  classification?: string
  issueDate?: string
  registrarSignature?: boolean
}

/**
 * Bank statement-specific extracted data
 */
export interface BankStatementData {
  accountName?: string
  accountNumber?: string
  bankName?: string
  branchName?: string
  sortCode?: string
  statementPeriod?: {
    from?: string
    to?: string
  }
  openingBalance?: {
    amount: number
    currency: string
  }
  closingBalance?: {
    amount: number
    currency: string
  }
  transactions: Array<{
    date: string
    description: string
    type: 'credit' | 'debit'
    amount: number
    balance?: number
    reference?: string
  }>
  totalCredits?: number
  totalDebits?: number
  averageBalance?: number
}

/**
 * Payslip-specific extracted data
 */
export interface PayslipData {
  employeeName?: string
  employeeId?: string
  employerName?: string
  employerAddress?: string
  payPeriod?: {
    from?: string
    to?: string
  }
  payDate?: string
  basicSalary?: {
    amount: number
    currency: string
  }
  grossPay?: {
    amount: number
    currency: string
  }
  netPay?: {
    amount: number
    currency: string
  }
  deductions: Array<{
    name: string
    amount: number
  }>
  allowances: Array<{
    name: string
    amount: number
  }>
  taxDetails?: {
    taxableIncome?: number
    taxPaid?: number
    taxCode?: string
  }
  bankDetails?: {
    accountNumber?: string
    bankName?: string
    sortCode?: string
  }
}

/**
 * ID document-specific extracted data
 */
export interface IDDocumentData {
  documentType?: 'passport' | 'national_id' | 'drivers_license' | 'voter_card' | 'nin_slip'
  documentNumber?: string
  firstName?: string
  lastName?: string
  middleName?: string
  fullName?: string
  dateOfBirth?: string
  gender?: string
  nationality?: string
  placeOfBirth?: string
  issueDate?: string
  expiryDate?: string
  issuingAuthority?: string
  address?: string
  nin?: string
  bvn?: string
  photoPresent?: boolean
  signaturePresent?: boolean
  mrzData?: {
    line1?: string
    line2?: string
    line3?: string
  }
}
