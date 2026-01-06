/**
 * Termii SMS Service Module
 *
 * This module provides integration with the Termii SMS API for:
 * - SMS notifications
 * - OTP sending and verification
 * - Phone number validation
 *
 * Usage:
 * ```typescript
 * import { createSMSService, ISMSService } from '@/infrastructure/services/termii'
 *
 * const smsService = createSMSService()
 * if (!smsService.isConfigured()) {
 *   // Handle missing configuration
 * }
 *
 * const result = await smsService.sendOTP('08012345678', '123456')
 * if (Result.isOk(result)) {
 *   const { messageId } = result.value
 *   // OTP sent successfully
 * }
 * ```
 *
 * Environment Variables:
 * - TERMII_API_KEY: Your Termii API key (required)
 * - TERMII_SENDER_ID: Your approved sender ID (optional, defaults to 'Doculet')
 * - TERMII_BASE_URL: API base URL (optional, defaults to https://api.ng.termii.com/api)
 */

// Types
export * from './types'

// Client (low-level HTTP client)
export { TermiiClient, createTermiiClient } from './termii-client'

// Adapter (domain service with Result types)
export {
  TermiiSMSService,
  createSMSService,
  createExtendedSMSService,
  type ILegacySMSService,
} from './termii-adapter'
