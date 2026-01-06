/**
 * Mono Banking Service Module
 *
 * This module provides integration with the Mono banking API for:
 * - Bank account linking via Connect widget
 * - Balance retrieval
 * - Transaction history (statements)
 * - Re-authorization handling
 *
 * Usage:
 * ```typescript
 * import { createBankingService, IBankingService } from '@/infrastructure/services/mono'
 *
 * const bankingService = createBankingService()
 * if (!bankingService.isConfigured()) {
 *   // Handle missing configuration
 * }
 *
 * const result = await bankingService.exchangeToken(code)
 * if (Result.isOk(result)) {
 *   const { accountId } = result.value
 *   // Use accountId for subsequent operations
 * }
 * ```
 *
 * Environment Variables:
 * - MONO_SECRET_KEY: Your Mono secret key (required)
 * - MONO_PUBLIC_KEY: Your Mono public key (optional, for Connect widget)
 * - MONO_BASE_URL: API base URL (optional, defaults to https://api.withmono.com)
 */

// Types
export * from './types'

// Client (low-level HTTP client)
export { MonoClient, createMonoClient } from './mono-client'

// Adapter (domain service with Result types)
export {
  MonoBankingService,
  createBankingService,
  type IBankingService,
  type BankAccountDetails,
  type StatementRequest,
  type StatementTransaction,
  type StatementResponse,
  type ReauthStatus,
} from './mono-adapter'
