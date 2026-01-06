/**
 * Paystack Payment Service Module
 *
 * This module provides integration with the Paystack payment API for:
 * - Transaction initialization and verification
 * - Recurring payments via authorization codes
 * - Subscription management (plans + subscriptions)
 * - Refund processing
 * - Webhook verification
 *
 * Usage:
 * ```typescript
 * import { createPaymentService, IPaymentService } from '@/infrastructure/services/paystack'
 *
 * const paymentService = createPaymentService()
 * if (!paymentService.isConfigured()) {
 *   // Handle missing configuration
 * }
 *
 * const result = await paymentService.initializePayment({
 *   email: 'customer@example.com',
 *   amount: Money.fromAmount(5000, 'NGN'), // 5000 NGN
 * })
 *
 * if (Result.isOk(result)) {
 *   // Redirect user to result.value.authorizationUrl
 * }
 * ```
 *
 * Environment Variables:
 * - PAYSTACK_SECRET_KEY: Your Paystack secret key (required)
 * - PAYSTACK_PUBLIC_KEY: Your Paystack public key (optional, for Inline JS)
 * - PAYSTACK_WEBHOOK_SECRET: Webhook signing secret (optional, for webhook verification)
 * - PAYSTACK_BASE_URL: API base URL (optional, defaults to https://api.paystack.co)
 */

// Types
export * from './types'

// Client (low-level HTTP client)
export { PaystackClient, createPaystackClient } from './paystack-client'

// Adapter (domain service with Result types)
export {
  PaystackPaymentService,
  createPaymentService,
  type IPaymentService,
  type PaymentInitParams,
  type PaymentInitResult,
  type PaymentVerificationResult,
  type RecurringChargeParams,
  type RecurringChargeResult,
  type CreatePlanParams,
  type SubscriptionPlanResult,
  type SubscribeParams,
  type SubscriptionResult,
  type RefundParams,
  type RefundResult,
  type WebhookEvent,
} from './paystack-adapter'
