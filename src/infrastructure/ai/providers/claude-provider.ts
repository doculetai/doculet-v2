/**
 * Claude AI Provider
 *
 * Implementation of AIProvider using Anthropic's Claude API for document
 * verification. Provides document analysis, text extraction, and fraud detection.
 *
 * Uses claude-sonnet-4-20250514 for optimal balance of accuracy and speed.
 */

import Anthropic from '@anthropic-ai/sdk'
import type {
  AIProvider,
  AIProviderConfig,
  AIAnalysisRequest,
  AIAnalysisResponse,
  AITextExtractionRequest,
  AITextExtractionResponse,
  AIFraudDetectionRequest,
  AIFraudDetectionResponse,
  DocumentAnalysisResult,
  ExtractedField,
  FraudSignal,
  ProviderError,
  DocumentType,
} from './types'

/** Default model for document analysis */
const DEFAULT_MODEL = 'claude-sonnet-4-20250514'

/** Default max tokens for responses */
const DEFAULT_MAX_TOKENS = 4096

/** Default timeout in milliseconds */
const DEFAULT_TIMEOUT = 60000

/**
 * Claude provider configuration
 */
interface ClaudeProviderConfig extends AIProviderConfig {
  apiKey: string
  model?: string
  maxTokens?: number
  timeout?: number
}

/**
 * Claude AI Provider for document verification
 */
export class ClaudeProvider implements AIProvider {
  readonly name = 'claude'
  private readonly client: Anthropic | null
  private readonly config: Required<Omit<ClaudeProviderConfig, 'temperature'>>

  constructor(config?: Partial<ClaudeProviderConfig>) {
    this.config = {
      apiKey: config?.apiKey || process.env.ANTHROPIC_API_KEY || '',
      model: config?.model || DEFAULT_MODEL,
      maxTokens: config?.maxTokens || DEFAULT_MAX_TOKENS,
      timeout: config?.timeout || DEFAULT_TIMEOUT,
    }

    // Only initialize client if API key is available
    if (this.config.apiKey) {
      this.client = new Anthropic({
        apiKey: this.config.apiKey,
        timeout: this.config.timeout,
      })
    } else {
      this.client = null
    }
  }

  /**
   * Check if the provider is properly configured
   */
  isConfigured(): boolean {
    return Boolean(this.config.apiKey && this.client)
  }

  /**
   * Analyze a document image and extract structured data
   */
  async analyze(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    const startTime = Date.now()

    if (!this.isConfigured()) {
      console.error('[Claude] Provider not configured - missing API key')
      return {
        success: false,
        error: 'Claude provider is not configured. Please set ANTHROPIC_API_KEY.',
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    }

    try {
      if (!this.client) {
        throw new Error('Client not initialized')
      }
      const prompt = this.buildAnalysisPrompt(request)
      const response = await this.client.messages.create({
        model: this.config.model,
        max_tokens: this.config.maxTokens,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: request.mimeType as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif',
                  data: request.imageBase64,
                },
              },
              {
                type: 'text',
                text: prompt,
              },
            ],
          },
        ],
      })

      const textContent = response.content.find((c: { type: string }) => c.type === 'text')
      if (!textContent || textContent.type !== 'text' || !textContent.text) {
        throw new Error('No text response from Claude')
      }

      const result = this.parseAnalysisResponse(textContent.text)

      return {
        success: true,
        result,
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    } catch (error) {
      const providerError = this.handleError(error)
      console.error('[Claude] Analysis failed:', providerError.message)

      return {
        success: false,
        error: providerError.message,
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    }
  }

  /**
   * Extract raw text from a document image
   */
  async extractText(request: AITextExtractionRequest): Promise<AITextExtractionResponse> {
    const startTime = Date.now()

    if (!this.isConfigured()) {
      console.error('[Claude] Provider not configured - missing API key')
      return {
        success: false,
        error: 'Claude provider is not configured. Please set ANTHROPIC_API_KEY.',
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    }

    try {
      if (!this.client) {
        throw new Error('Client not initialized')
      }
      const languageHint = request.languageHint ? ` The document is likely in ${request.languageHint}.` : ''
      const prompt = `Extract all visible text from this document image. Return the text exactly as it appears, preserving the layout as much as possible.${languageHint}

Return ONLY the extracted text, nothing else.`

      const response = await this.client.messages.create({
        model: this.config.model,
        max_tokens: this.config.maxTokens,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: request.mimeType as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif',
                  data: request.imageBase64,
                },
              },
              {
                type: 'text',
                text: prompt,
              },
            ],
          },
        ],
      })

      const textContent = response.content.find((c: { type: string }) => c.type === 'text')
      if (!textContent || textContent.type !== 'text' || !textContent.text) {
        throw new Error('No text response from Claude')
      }

      return {
        success: true,
        text: textContent.text.trim(),
        confidence: 0.9, // Claude generally provides high-quality OCR
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    } catch (error) {
      const providerError = this.handleError(error)
      console.error('[Claude] Text extraction failed:', providerError.message)

      return {
        success: false,
        error: providerError.message,
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    }
  }

  /**
   * Detect potential fraud signals in a document
   */
  async detectFraud(request: AIFraudDetectionRequest): Promise<AIFraudDetectionResponse> {
    const startTime = Date.now()

    if (!this.isConfigured()) {
      console.error('[Claude] Provider not configured - missing API key')
      return {
        success: false,
        riskScore: 0,
        riskLevel: 'low',
        signals: [],
        passesVerification: false,
        error: 'Claude provider is not configured. Please set ANTHROPIC_API_KEY.',
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    }

    try {
      if (!this.client) {
        throw new Error('Client not initialized')
      }
      const prompt = this.buildFraudDetectionPrompt(request)
      const response = await this.client.messages.create({
        model: this.config.model,
        max_tokens: this.config.maxTokens,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: request.mimeType as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif',
                  data: request.imageBase64,
                },
              },
              {
                type: 'text',
                text: prompt,
              },
            ],
          },
        ],
      })

      const textContent = response.content.find((c: { type: string }) => c.type === 'text')
      if (!textContent || textContent.type !== 'text' || !textContent.text) {
        throw new Error('No text response from Claude')
      }

      const result = this.parseFraudDetectionResponse(textContent.text)

      return {
        success: true,
        ...result,
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    } catch (error) {
      const providerError = this.handleError(error)
      console.error('[Claude] Fraud detection failed:', providerError.message)

      return {
        success: false,
        riskScore: 0,
        riskLevel: 'low',
        signals: [],
        passesVerification: false,
        error: providerError.message,
        provider: this.name,
        processingTimeMs: Date.now() - startTime,
      }
    }
  }

  /**
   * Build the analysis prompt for document analysis
   */
  private buildAnalysisPrompt(request: AIAnalysisRequest): string {
    const documentTypeHint = request.expectedDocumentType
      ? `Expected document type: ${request.expectedDocumentType}.`
      : ''

    const fieldsHint = request.fieldsToExtract?.length
      ? `Focus on extracting these fields: ${request.fieldsToExtract.join(', ')}.`
      : ''

    const contextHint = request.context ? `Additional context: ${request.context}` : ''

    return `Analyze this document image and extract structured data.

${documentTypeHint}
${fieldsHint}
${contextHint}

Respond with a JSON object in this exact format:
{
  "documentType": "passport|national_id|drivers_license|utility_bill|bank_statement|academic_transcript|admission_letter|proof_of_address|other",
  "documentTypeConfidence": 0.0-1.0,
  "extractedFields": [
    {
      "fieldName": "field_name",
      "value": "extracted_value",
      "confidence": 0.0-1.0
    }
  ],
  "overallConfidence": 0.0-1.0,
  "rawText": "full text if readable",
  "quality": {
    "isReadable": true|false,
    "issues": ["list of quality issues if any"]
  },
  "metadata": {
    "pageCount": 1,
    "language": "en"
  }
}

Extract all relevant fields including but not limited to:
- full_name, first_name, last_name, middle_name
- date_of_birth, gender, nationality
- document_number, issue_date, expiry_date
- address, city, state, country, postal_code
- phone_number, email
- Any other relevant fields visible in the document

Return ONLY the JSON object, no additional text.`
  }

  /**
   * Build the fraud detection prompt
   */
  private buildFraudDetectionPrompt(request: AIFraudDetectionRequest): string {
    const extractedDataInfo = request.extractedData
      ? `\nExtracted data from document: ${JSON.stringify(request.extractedData)}`
      : ''

    const providedDataInfo = request.providedData
      ? `\nUser-provided data to compare: ${JSON.stringify(request.providedData)}`
      : ''

    const documentTypeInfo = request.documentType ? `\nDocument type: ${request.documentType}` : ''

    return `Analyze this document image for potential fraud or tampering.${documentTypeInfo}${extractedDataInfo}${providedDataInfo}

Check for:
1. Signs of digital manipulation or tampering
2. Inconsistent fonts, alignment, or text quality
3. Suspicious patterns or artifacts
4. Modified or altered areas
5. Signs of a synthetic/generated document
6. Data inconsistencies (if provided data is available)
7. Expired or invalid dates
8. Missing security features expected for this document type

Respond with a JSON object in this exact format:
{
  "riskScore": 0.0-1.0,
  "riskLevel": "low|medium|high|critical",
  "signals": [
    {
      "type": "tampered_text|inconsistent_fonts|modified_image|synthetic_document|duplicate_document|mismatched_data|expired_document|suspicious_pattern|other",
      "description": "Description of the issue",
      "confidence": 0.0-1.0,
      "location": "where in document if applicable",
      "severity": "low|medium|high|critical"
    }
  ],
  "passesVerification": true|false,
  "failureReason": "reason if fails verification"
}

Return ONLY the JSON object, no additional text.`
  }

  /**
   * Parse the analysis response from Claude
   */
  private parseAnalysisResponse(responseText: string): DocumentAnalysisResult {
    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])

      // Validate and transform the response
      const documentType = this.validateDocumentType(parsed.documentType)
      const extractedFields: ExtractedField[] = (parsed.extractedFields || []).map(
        (field: { fieldName: string; value: string; confidence?: number; boundingBox?: ExtractedField['boundingBox'] }) => ({
          fieldName: field.fieldName || 'unknown',
          value: String(field.value || ''),
          confidence: Number(field.confidence) || 0.5,
          boundingBox: field.boundingBox,
        })
      )

      return {
        documentType,
        documentTypeConfidence: Number(parsed.documentTypeConfidence) || 0.5,
        extractedFields,
        overallConfidence: Number(parsed.overallConfidence) || 0.5,
        rawText: parsed.rawText,
        quality: {
          isReadable: parsed.quality?.isReadable ?? true,
          blurScore: parsed.quality?.blurScore,
          brightnessScore: parsed.quality?.brightnessScore,
          issues: parsed.quality?.issues || [],
        },
        metadata: {
          pageCount: parsed.metadata?.pageCount,
          language: parsed.metadata?.language,
        },
      }
    } catch (error) {
      console.error('[Claude] Failed to parse analysis response:', error)
      // Return a minimal result on parse failure
      return {
        documentType: 'other',
        documentTypeConfidence: 0,
        extractedFields: [],
        overallConfidence: 0,
        quality: {
          isReadable: false,
          issues: ['Failed to parse document analysis response'],
        },
        metadata: {},
      }
    }
  }

  /**
   * Parse the fraud detection response from Claude
   */
  private parseFraudDetectionResponse(responseText: string): Omit<AIFraudDetectionResponse, 'success' | 'provider' | 'processingTimeMs' | 'error'> {
    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])

      const signals: FraudSignal[] = (parsed.signals || []).map(
        (signal: { type: string; description: string; confidence?: number; location?: string; severity?: string }) => ({
          type: this.validateFraudSignalType(signal.type),
          description: signal.description || 'Unknown issue',
          confidence: Number(signal.confidence) || 0.5,
          location: signal.location,
          severity: this.validateSeverity(signal.severity),
        })
      )

      return {
        riskScore: Math.min(1, Math.max(0, Number(parsed.riskScore) || 0)),
        riskLevel: this.validateRiskLevel(parsed.riskLevel),
        signals,
        passesVerification: parsed.passesVerification ?? true,
        failureReason: parsed.failureReason,
      }
    } catch (error) {
      console.error('[Claude] Failed to parse fraud detection response:', error)
      // Return a safe default on parse failure
      return {
        riskScore: 0.5,
        riskLevel: 'medium',
        signals: [
          {
            type: 'other',
            description: 'Failed to parse fraud detection response',
            confidence: 0,
            severity: 'low',
          },
        ],
        passesVerification: false,
        failureReason: 'Unable to complete fraud analysis',
      }
    }
  }

  /**
   * Validate document type string
   */
  private validateDocumentType(type: string): DocumentType {
    const validTypes: DocumentType[] = [
      'passport',
      'national_id',
      'drivers_license',
      'utility_bill',
      'bank_statement',
      'academic_transcript',
      'admission_letter',
      'proof_of_address',
      'other',
    ]
    return validTypes.includes(type as DocumentType) ? (type as DocumentType) : 'other'
  }

  /**
   * Validate fraud signal type string
   */
  private validateFraudSignalType(type: string): FraudSignal['type'] {
    const validTypes: FraudSignal['type'][] = [
      'tampered_text',
      'inconsistent_fonts',
      'modified_image',
      'synthetic_document',
      'duplicate_document',
      'mismatched_data',
      'expired_document',
      'suspicious_pattern',
      'other',
    ]
    return validTypes.includes(type as FraudSignal['type']) ? (type as FraudSignal['type']) : 'other'
  }

  /**
   * Validate severity level
   */
  private validateSeverity(severity: string | undefined): FraudSignal['severity'] {
    const validLevels: FraudSignal['severity'][] = ['low', 'medium', 'high', 'critical']
    return validLevels.includes(severity as FraudSignal['severity'])
      ? (severity as FraudSignal['severity'])
      : 'medium'
  }

  /**
   * Validate risk level
   */
  private validateRiskLevel(level: string | undefined): AIFraudDetectionResponse['riskLevel'] {
    const validLevels: AIFraudDetectionResponse['riskLevel'][] = ['low', 'medium', 'high', 'critical']
    return validLevels.includes(level as AIFraudDetectionResponse['riskLevel'])
      ? (level as AIFraudDetectionResponse['riskLevel'])
      : 'medium'
  }

  /**
   * Handle errors and convert to ProviderError
   */
  private handleError(error: unknown): ProviderError {
    if (error instanceof Anthropic.APIError) {
      if (error.status === 429) {
        return {
          code: 'RATE_LIMITED',
          message: 'Rate limit exceeded. Please try again later.',
          provider: this.name,
          retryable: true,
          originalError: error,
        }
      }
      if (error.status === 401 || error.status === 403) {
        return {
          code: 'API_ERROR',
          message: 'Authentication failed. Please check your API key.',
          provider: this.name,
          retryable: false,
          originalError: error,
        }
      }
      if (error.status === 400) {
        return {
          code: 'INVALID_INPUT',
          message: error.message || 'Invalid request parameters.',
          provider: this.name,
          retryable: false,
          originalError: error,
        }
      }
      return {
        code: 'API_ERROR',
        message: error.message || 'API request failed.',
        provider: this.name,
        retryable: error.status >= 500,
        originalError: error,
      }
    }

    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        return {
          code: 'TIMEOUT',
          message: 'Request timed out.',
          provider: this.name,
          retryable: true,
          originalError: error,
        }
      }
      if (error.message.includes('network') || error.message.includes('ECONNREFUSED')) {
        return {
          code: 'NETWORK_ERROR',
          message: 'Network error occurred.',
          provider: this.name,
          retryable: true,
          originalError: error,
        }
      }
      return {
        code: 'UNKNOWN',
        message: error.message,
        provider: this.name,
        retryable: false,
        originalError: error,
      }
    }

    return {
      code: 'UNKNOWN',
      message: 'An unknown error occurred.',
      provider: this.name,
      retryable: false,
      originalError: error,
    }
  }
}

/**
 * Create a Claude provider instance with default configuration
 */
export function createClaudeProvider(config?: Partial<ClaudeProviderConfig>): ClaudeProvider {
  return new ClaudeProvider(config)
}
