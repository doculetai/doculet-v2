/**
 * AI Providers for Document Verification
 *
 * Provides AI-powered document analysis, text extraction, and fraud detection
 * using Claude (primary) and OpenAI (fallback) providers.
 *
 * Usage:
 * ```typescript
 * import { getAIProviderFactory } from '@/infrastructure/ai/providers'
 *
 * const factory = getAIProviderFactory()
 * const result = await factory.analyzeWithFallback({
 *   imageBase64: '...',
 *   mimeType: 'image/jpeg',
 * })
 * ```
 */

// Types
export type {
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

// Claude Provider
export { ClaudeProvider, createClaudeProvider } from './claude-provider'

// OpenAI Provider
export { OpenAIProvider, createOpenAIProvider } from './openai-provider'

// Factory
export {
  AIProviderFactory,
  createAIProviderFactory,
  getAIProviderFactory,
  resetAIProviderFactory,
} from './ai-provider-factory'
