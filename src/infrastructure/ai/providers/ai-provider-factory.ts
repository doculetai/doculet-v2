/**
 * AI Provider Factory
 *
 * Factory for creating and managing AI providers for document verification.
 * Provides primary (Claude) and fallback (OpenAI) providers with automatic
 * failover support.
 */

import { ClaudeProvider, createClaudeProvider } from './claude-provider'
import { OpenAIProvider, createOpenAIProvider } from './openai-provider'
import type {
  AIProvider,
  AIAnalysisRequest,
  AIAnalysisResponse,
  AITextExtractionRequest,
  AITextExtractionResponse,
  AIFraudDetectionRequest,
  AIFraudDetectionResponse,
} from './types'

/**
 * Factory configuration options
 */
interface AIProviderFactoryConfig {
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
 * AI Provider Factory for document verification
 *
 * Manages AI provider instances and provides fallback mechanisms
 * for reliable document analysis.
 */
export class AIProviderFactory {
  private readonly primaryProvider: ClaudeProvider
  private readonly fallbackProvider: OpenAIProvider
  private readonly enableFallback: boolean

  constructor(config?: AIProviderFactoryConfig) {
    this.primaryProvider = createClaudeProvider({
      apiKey: config?.claudeApiKey,
      model: config?.claudeModel,
    })

    this.fallbackProvider = createOpenAIProvider({
      apiKey: config?.openaiApiKey,
      model: config?.openaiModel,
    })

    this.enableFallback = config?.enableFallback ?? true
  }

  /**
   * Get the primary AI provider (Claude)
   */
  getPrimaryProvider(): AIProvider {
    return this.primaryProvider
  }

  /**
   * Get the fallback AI provider (OpenAI)
   */
  getFallbackProvider(): AIProvider {
    return this.fallbackProvider
  }

  /**
   * Check if primary provider (Claude) is configured
   */
  isPrimaryConfigured(): boolean {
    return this.primaryProvider.isConfigured()
  }

  /**
   * Check if fallback provider (OpenAI) is configured
   */
  isFallbackConfigured(): boolean {
    return this.fallbackProvider.isConfigured()
  }

  /**
   * Check if any provider is configured
   */
  isConfigured(): boolean {
    return this.isPrimaryConfigured() || this.isFallbackConfigured()
  }

  /**
   * Get the best available provider
   * Returns primary if configured, otherwise fallback
   */
  getAvailableProvider(): AIProvider | null {
    if (this.isPrimaryConfigured()) {
      return this.primaryProvider
    }
    if (this.isFallbackConfigured()) {
      return this.fallbackProvider
    }
    return null
  }

  /**
   * Analyze document with automatic fallback
   *
   * Tries primary provider first, falls back to secondary on failure.
   */
  async analyzeWithFallback(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    // Try primary provider if configured
    if (this.isPrimaryConfigured()) {
      const result = await this.primaryProvider.analyze(request)
      if (result.success) {
        return result
      }

      // If fallback is enabled and configured, try it
      if (this.enableFallback && this.isFallbackConfigured()) {
        console.error(
          `[AIProviderFactory] Primary provider (${this.primaryProvider.name}) failed: ${result.error}. Trying fallback.`
        )
        const fallbackResult = await this.fallbackProvider.analyze(request)
        return fallbackResult
      }

      // No fallback available, return primary error
      return result
    }

    // Primary not configured, try fallback
    if (this.isFallbackConfigured()) {
      console.error(
        `[AIProviderFactory] Primary provider not configured. Using fallback (${this.fallbackProvider.name}).`
      )
      return await this.fallbackProvider.analyze(request)
    }

    // Neither configured
    return {
      success: false,
      error: 'No AI provider is configured. Please set ANTHROPIC_API_KEY or OPENAI_API_KEY.',
      provider: 'none',
      processingTimeMs: 0,
    }
  }

  /**
   * Extract text with automatic fallback
   *
   * Tries primary provider first, falls back to secondary on failure.
   */
  async extractTextWithFallback(request: AITextExtractionRequest): Promise<AITextExtractionResponse> {
    // Try primary provider if configured
    if (this.isPrimaryConfigured()) {
      const result = await this.primaryProvider.extractText(request)
      if (result.success) {
        return result
      }

      // If fallback is enabled and configured, try it
      if (this.enableFallback && this.isFallbackConfigured()) {
        console.error(
          `[AIProviderFactory] Primary provider (${this.primaryProvider.name}) failed: ${result.error}. Trying fallback.`
        )
        const fallbackResult = await this.fallbackProvider.extractText(request)
        return fallbackResult
      }

      // No fallback available, return primary error
      return result
    }

    // Primary not configured, try fallback
    if (this.isFallbackConfigured()) {
      console.error(
        `[AIProviderFactory] Primary provider not configured. Using fallback (${this.fallbackProvider.name}).`
      )
      return await this.fallbackProvider.extractText(request)
    }

    // Neither configured
    return {
      success: false,
      error: 'No AI provider is configured. Please set ANTHROPIC_API_KEY or OPENAI_API_KEY.',
      provider: 'none',
      processingTimeMs: 0,
    }
  }

  /**
   * Detect fraud with automatic fallback
   *
   * Tries primary provider first, falls back to secondary on failure.
   */
  async detectFraudWithFallback(request: AIFraudDetectionRequest): Promise<AIFraudDetectionResponse> {
    // Try primary provider if configured
    if (this.isPrimaryConfigured()) {
      const result = await this.primaryProvider.detectFraud(request)
      if (result.success) {
        return result
      }

      // If fallback is enabled and configured, try it
      if (this.enableFallback && this.isFallbackConfigured()) {
        console.error(
          `[AIProviderFactory] Primary provider (${this.primaryProvider.name}) failed: ${result.error}. Trying fallback.`
        )
        const fallbackResult = await this.fallbackProvider.detectFraud(request)
        return fallbackResult
      }

      // No fallback available, return primary error
      return result
    }

    // Primary not configured, try fallback
    if (this.isFallbackConfigured()) {
      console.error(
        `[AIProviderFactory] Primary provider not configured. Using fallback (${this.fallbackProvider.name}).`
      )
      return await this.fallbackProvider.detectFraud(request)
    }

    // Neither configured
    return {
      success: false,
      riskScore: 0,
      riskLevel: 'low',
      signals: [],
      passesVerification: false,
      error: 'No AI provider is configured. Please set ANTHROPIC_API_KEY or OPENAI_API_KEY.',
      provider: 'none',
      processingTimeMs: 0,
    }
  }

  /**
   * Get status information about configured providers
   */
  getProviderStatus(): {
    primary: { name: string; configured: boolean }
    fallback: { name: string; configured: boolean }
    anyConfigured: boolean
  } {
    return {
      primary: {
        name: this.primaryProvider.name,
        configured: this.isPrimaryConfigured(),
      },
      fallback: {
        name: this.fallbackProvider.name,
        configured: this.isFallbackConfigured(),
      },
      anyConfigured: this.isConfigured(),
    }
  }
}

/**
 * Create an AI provider factory instance
 */
export function createAIProviderFactory(config?: AIProviderFactoryConfig): AIProviderFactory {
  return new AIProviderFactory(config)
}

/**
 * Singleton instance of the AI provider factory
 * Use this for most cases to avoid creating multiple instances
 */
let defaultFactory: AIProviderFactory | null = null

/**
 * Get the default AI provider factory instance
 * Creates a singleton instance on first call
 */
export function getAIProviderFactory(): AIProviderFactory {
  if (!defaultFactory) {
    defaultFactory = createAIProviderFactory()
  }
  return defaultFactory
}

/**
 * Reset the default factory instance
 * Useful for testing or reconfiguration
 */
export function resetAIProviderFactory(): void {
  defaultFactory = null
}
