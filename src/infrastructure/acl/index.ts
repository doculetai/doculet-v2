/**
 * Anti-Corruption Layer (ACL) Module
 *
 * Provides translation between external service APIs and domain models.
 * ACLs protect the domain from external API changes by:
 *
 * 1. Defining external types that mirror raw API responses
 * 2. Providing translators that normalize and convert to domain models
 * 3. Handling edge cases, data format differences, and error mapping
 *
 * Each external service has its own ACL:
 * - Dojah: Nigerian identity verification (BVN, NIN, liveness)
 * - Mono: Nigerian bank account linking and statements
 * - Paystack: Payment processing and subscriptions
 *
 * Usage:
 * ```typescript
 * import { DojahTranslator } from '@/infrastructure/acl/dojah'
 * import { MonoTranslator } from '@/infrastructure/acl/mono'
 * import { PaystackTranslator } from '@/infrastructure/acl/paystack'
 *
 * // Translate Dojah BVN response to domain model
 * const bvnResult = DojahTranslator.translateBVN(rawApiResponse, providedName)
 *
 * // Translate Mono account to domain DTO
 * const accountResult = MonoTranslator.translateAccount(rawAccountResponse)
 *
 * // Translate Paystack transaction to domain DTO
 * const txResult = PaystackTranslator.translateTransaction(rawTransactionResponse)
 * ```
 */

// Dojah ACL
export * from './dojah'

// Mono ACL
export * from './mono'

// Paystack ACL
export * from './paystack'
