/**
 * AI Domain Adapter
 *
 * Service layer that wraps the AIProviderFactory to implement
 * the domain IAIService interface. This protects the domain
 * from infrastructure-specific details and provides consistent
 * error handling.
 */

import { Result } from '@/domain/shared/types'
import type {
  IAIService,
  IAIServiceExtended,
  AIAnalysisResult,
  DocumentContent,
  DocumentClassification,
  ExtractedEntities,
  FraudDetectionResult,
  AIApiError as DomainAIApiError,
} from '@/domain/document/services'
import { AIApiError, AI_ERROR_CODES } from '@/domain/document/services'
import {
  AIProviderFactory,
  getAIProviderFactory,
} from '@/infrastructure/ai/providers'
import type {
  AIAnalysisRequest,
  AIAnalysisResponse,
  AIFraudDetectionRequest,
  AIFraudDetectionResponse,
} from '@/infrastructure/ai/providers'

/**
 * AI Service configuration
 */
export interface AIServiceConfig {
  /** Claude API key (defaults to ANTHROPIC_API_KEY env var) */
  claudeApiKey?: string
  /** OpenAI API key (defaults to OPENAI_API_KEY env var) */
  openaiApiKey?: string
  /** Whether to enable fallback behavior */
  enableFallback?: boolean
  /** Custom Claude model */
  claudeModel?: string
  /** Custom OpenAI model */
  openaiModel?: string
}

/**
 * AI implementation of document analysis service
 *
 * Implements the domain-level IAIService interface to provide
 * dependency inversion - the domain layer defines the interface,
 * and this infrastructure adapter implements it.
 */
export class AIDocumentService implements IAIServiceExtended {
  private readonly factory: AIProviderFactory

  constructor(config?: AIServiceConfig) {
    this.factory = config
      ? new AIProviderFactory({
          claudeApiKey: config.claudeApiKey,
          openaiApiKey: config.openaiApiKey,
          enableFallback: config.enableFallback,
          claudeModel: config.claudeModel,
          openaiModel: config.openaiModel,
        })
      : getAIProviderFactory()
  }

  /**
   * Check if the service is properly configured
   */
  isConfigured(): boolean {
    return this.factory.isConfigured()
  }

  /**
   * Analyze a document and extract structured data
   */
  async analyzeDocument(
    document: DocumentContent
  ): Promise<Result<AIAnalysisResult, DomainAIApiError>> {
    const request: AIAnalysisRequest = {
      imageBase64: document.imageBase64,
      mimeType: document.mimeType,
      expectedDocumentType: document.expectedType,
      context: document.context,
    }

    const response = await this.factory.analyzeWithFallback(request)

    if (!response.success || !response.result) {
      return Result.fail(
        new AIApiError(
          response.error || 'Document analysis failed',
          response.provider,
          this.translateProviderError(response.error),
          false
        )
      )
    }

    const result = this.translateAnalysisResult(response)
    return Result.ok(result)
  }

  /**
   * Classify a document image
   */
  async classifyDocument(
    imageBuffer: Buffer
  ): Promise<Result<DocumentClassification, DomainAIApiError>> {
    const base64 = imageBuffer.toString('base64')
    const request: AIAnalysisRequest = {
      imageBase64: base64,
      mimeType: 'image/jpeg', // Default, could be detected
    }

    const response = await this.factory.analyzeWithFallback(request)

    if (!response.success || !response.result) {
      return Result.fail(
        new AIApiError(
          response.error || 'Document classification failed',
          response.provider,
          this.translateProviderError(response.error),
          false
        )
      )
    }

    return Result.ok({
      documentType: response.result.documentType,
      confidence: response.result.documentTypeConfidence,
    })
  }

  /**
   * Extract named entities from text
   */
  async extractEntities(
    text: string
  ): Promise<Result<ExtractedEntities, DomainAIApiError>> {
    // For entity extraction, we need to use the text extraction capability
    // This is a simplified implementation that would need a dedicated prompt
    const provider = this.factory.getAvailableProvider()

    if (!provider) {
      return Result.fail(
        new AIApiError(
          'No AI provider configured',
          'none',
          AI_ERROR_CODES.NOT_CONFIGURED,
          false
        )
      )
    }

    const startTime = Date.now()

    // Extract entities from text using pattern matching
    // In a full implementation, this would use the AI to identify entities
    const entities: ExtractedEntities = {
      entities: {
        persons: this.extractPatterns(text, /[A-Z][a-z]+ [A-Z][a-z]+/g),
        dates: this.extractPatterns(text, /\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/g),
        emails: this.extractPatterns(text, /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g),
        phoneNumbers: this.extractPatterns(text, /\+?[\d\s-]{10,}/g),
        amounts: this.extractPatterns(text, /[$#]?[\d,]+\.?\d*(?:\s*(?:USD|NGN|EUR|GBP))?/g),
      },
      sourceText: text,
      metadata: {
        processingTimeMs: Date.now() - startTime,
        provider: provider.name,
      },
    }

    return Result.ok(entities)
  }

  // ==========================================================================
  // Extended Methods (IAIServiceExtended)
  // ==========================================================================

  /**
   * Detect potential fraud signals in a document
   */
  async detectFraud(
    document: DocumentContent,
    extractedData?: Record<string, string>,
    providedData?: Record<string, string>
  ): Promise<Result<FraudDetectionResult, DomainAIApiError>> {
    const request: AIFraudDetectionRequest = {
      imageBase64: document.imageBase64,
      mimeType: document.mimeType,
      documentType: document.expectedType,
      extractedData,
      providedData,
    }

    const response = await this.factory.detectFraudWithFallback(request)

    if (!response.success) {
      return Result.fail(
        new AIApiError(
          response.error || 'Fraud detection failed',
          response.provider,
          this.translateProviderError(response.error),
          false
        )
      )
    }

    return Result.ok(this.translateFraudResult(response))
  }

  /**
   * Extract raw text from a document image
   */
  async extractText(
    document: DocumentContent
  ): Promise<Result<{ text: string; confidence: number }, DomainAIApiError>> {
    const response = await this.factory.extractTextWithFallback({
      imageBase64: document.imageBase64,
      mimeType: document.mimeType,
    })

    if (!response.success || !response.text) {
      return Result.fail(
        new AIApiError(
          response.error || 'Text extraction failed',
          response.provider,
          this.translateProviderError(response.error),
          false
        )
      )
    }

    return Result.ok({
      text: response.text,
      confidence: response.confidence ?? 0.85,
    })
  }

  /**
   * Get the provider name
   */
  getProviderName(): string {
    const provider = this.factory.getAvailableProvider()
    return provider?.name ?? 'none'
  }

  /**
   * Get provider status information
   */
  getStatus(): { name: string; configured: boolean } {
    const status = this.factory.getProviderStatus()
    if (status.primary.configured) {
      return { name: status.primary.name, configured: true }
    }
    if (status.fallback.configured) {
      return { name: status.fallback.name, configured: true }
    }
    return { name: 'none', configured: false }
  }

  // ==========================================================================
  // Private Translation Methods
  // ==========================================================================

  /**
   * Translate infrastructure analysis response to domain result
   */
  private translateAnalysisResult(response: AIAnalysisResponse): AIAnalysisResult {
    const result = response.result!
    return {
      documentType: result.documentType,
      documentTypeConfidence: result.documentTypeConfidence,
      extractedFields: result.extractedFields.map(f => ({
        fieldName: f.fieldName,
        value: f.value,
        confidence: f.confidence,
      })),
      overallConfidence: result.overallConfidence,
      rawText: result.rawText,
      quality: {
        isReadable: result.quality.isReadable,
        issues: result.quality.issues,
      },
      metadata: {
        language: result.metadata.language,
        processingTimeMs: response.processingTimeMs,
        provider: response.provider,
      },
    }
  }

  /**
   * Translate infrastructure fraud response to domain result
   */
  private translateFraudResult(response: AIFraudDetectionResponse): FraudDetectionResult {
    return {
      riskScore: response.riskScore,
      riskLevel: response.riskLevel,
      signals: response.signals.map(s => ({
        type: s.type,
        description: s.description,
        confidence: s.confidence,
        severity: s.severity,
      })),
      passesVerification: response.passesVerification,
      failureReason: response.failureReason,
      metadata: {
        processingTimeMs: response.processingTimeMs,
        provider: response.provider,
      },
    }
  }

  /**
   * Translate provider error message to domain error code
   */
  private translateProviderError(
    error?: string
  ): typeof AI_ERROR_CODES[keyof typeof AI_ERROR_CODES] {
    if (!error) return AI_ERROR_CODES.UNKNOWN_ERROR

    const lowerError = error.toLowerCase()

    if (lowerError.includes('rate limit') || lowerError.includes('429')) {
      return AI_ERROR_CODES.RATE_LIMITED
    }
    if (lowerError.includes('timeout')) {
      return AI_ERROR_CODES.TIMEOUT
    }
    if (lowerError.includes('network') || lowerError.includes('connection')) {
      return AI_ERROR_CODES.NETWORK_ERROR
    }
    if (lowerError.includes('invalid') || lowerError.includes('bad request')) {
      return AI_ERROR_CODES.INVALID_INPUT
    }
    if (lowerError.includes('not configured') || lowerError.includes('api key')) {
      return AI_ERROR_CODES.NOT_CONFIGURED
    }
    if (lowerError.includes('parse') || lowerError.includes('response')) {
      return AI_ERROR_CODES.INVALID_RESPONSE
    }

    return AI_ERROR_CODES.API_ERROR
  }

  /**
   * Extract patterns from text
   */
  private extractPatterns(text: string, pattern: RegExp): string[] {
    const matches = text.match(pattern)
    return matches ? [...new Set(matches)] : []
  }
}

/**
 * Create an AI document service instance
 *
 * Returns an implementation of the domain IAIService interface.
 */
export function createAIService(config?: AIServiceConfig): IAIService {
  return new AIDocumentService(config)
}

/**
 * Create an AI document service instance with extended capabilities
 *
 * Returns an implementation of the domain IAIServiceExtended interface.
 */
export function createExtendedAIService(config?: AIServiceConfig): IAIServiceExtended {
  return new AIDocumentService(config)
}
