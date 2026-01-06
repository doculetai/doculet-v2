/**
 * AI Document Service Module
 *
 * This module provides integration with AI providers for:
 * - Document analysis and field extraction
 * - Document classification
 * - Entity extraction from text
 * - Fraud detection
 *
 * The service uses Claude (primary) and OpenAI (fallback) providers
 * with automatic failover support.
 *
 * Usage:
 * ```typescript
 * import { createAIService, IAIService } from '@/infrastructure/services/ai'
 *
 * const aiService = createAIService()
 * if (!aiService.isConfigured()) {
 *   // Handle missing configuration
 * }
 *
 * const result = await aiService.analyzeDocument({
 *   imageBase64: '...',
 *   mimeType: 'image/jpeg',
 * })
 * if (Result.isOk(result)) {
 *   const { documentType, extractedFields } = result.value
 *   // Use analysis result
 * }
 * ```
 *
 * Environment Variables:
 * - ANTHROPIC_API_KEY: Your Anthropic API key for Claude (primary)
 * - OPENAI_API_KEY: Your OpenAI API key (fallback)
 */

// Adapter (domain service with Result types)
export {
  AIDocumentService,
  createAIService,
  createExtendedAIService,
  type AIServiceConfig,
} from './ai-adapter'
