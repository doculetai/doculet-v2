/**
 * Payment Service Interface
 *
 * Domain-level interface for payment processing operations.
 * This interface defines the contract for external payment providers
 * (e.g., Paystack) and can be implemented by different adapters.
 *
 * Following Clean Architecture principles, this interface lives in the domain
 * layer so the application layer can depend on it without coupling to
 * infrastructure details.
 */

import { Result } from '@/domain/shared/types'
import { PaymentApiError } from '@/domain/shared/errors'
import { PaymentReference, SubscriptionPlan, BillingCycle } from '../value-objects'
import { Money } from '@/domain/shared/value-objects/money'

// ============================================================================
// Payment DTOs - Domain-level data transfer objects
// ============================================================================

/**
 * Supported payment channels
 */
export const PAYMENT_CHANNELS = [
  'card',
  'bank',
  'ussd',
  'qr',
  'mobile_money',
  'bank_transfer',
] as const
export type PaymentChannel = (typeof PAYMENT_CHANNELS)[number]

/**
 * Gateway transaction status values (from payment provider)
 * Note: These differ from domain TransactionStatus which tracks internal state
 */
export const GATEWAY_TRANSACTION_STATUSES = [
  'pending',
  'success',
  'failed',
  'abandoned',
  'reversed',
] as const
export type GatewayTransactionStatus = (typeof GATEWAY_TRANSACTION_STATUSES)[number]

/**
 * Gateway subscription status values (from payment provider)
 * Note: These differ from domain SubscriptionStatus which tracks internal state
 */
export const GATEWAY_SUBSCRIPTION_STATUSES = [
  'active',
  'non-renewing',
  'attention',
  'completed',
  'cancelled',
] as const
export type GatewaySubscriptionStatus = (typeof GATEWAY_SUBSCRIPTION_STATUSES)[number]

/**
 * Refund status values
 */
export const REFUND_STATUSES = ['pending', 'processed', 'failed'] as const
export type RefundStatus = (typeof REFUND_STATUSES)[number]

/**
 * Plan billing interval values
 */
export const PLAN_INTERVALS = [
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'biannually',
  'annually',
] as const
export type PlanInterval = (typeof PLAN_INTERVALS)[number]

/**
 * Webhook event types
 */
export const WEBHOOK_EVENT_TYPES = [
  'charge.success',
  'charge.failed',
  'subscription.create',
  'subscription.disable',
  'subscription.expiring_cards',
  'subscription.not_renew',
  'invoice.create',
  'invoice.payment_failed',
  'invoice.update',
  'transfer.success',
  'transfer.failed',
  'transfer.reversed',
  'refund.pending',
  'refund.failed',
  'refund.processed',
] as const
export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number]

// ============================================================================
// Request/Response Types
// ============================================================================

/**
 * Payment initialization parameters
 */
export interface PaymentInitParams {
  /** Customer email address */
  email: string
  /** Amount to charge */
  amount: Money
  /** Optional custom reference (generated if not provided) */
  reference?: PaymentReference
  /** URL to redirect to after payment */
  callbackUrl?: string
  /** Additional metadata to attach to the transaction */
  metadata?: Record<string, unknown>
  /** Allowed payment channels */
  channels?: PaymentChannel[]
}

/**
 * Payment initialization result
 */
export interface PaymentInitResult {
  /** Unique transaction reference */
  reference: PaymentReference
  /** URL to redirect customer for payment */
  authorizationUrl: string
  /** Access code for inline payment */
  accessCode: string
}

/**
 * Payment verification result
 */
export interface PaymentVerificationResult {
  /** Whether the payment was successful */
  verified: boolean
  /** Transaction status from payment gateway */
  status: GatewayTransactionStatus
  /** Transaction reference */
  reference: PaymentReference
  /** Amount paid */
  amount: Money
  /** When payment was completed */
  paidAt?: Date
  /** Payment channel used */
  channel?: string
  /** Authorization code for recurring charges */
  authorizationCode?: string
  /** Customer email */
  customerEmail: string
  /** Transaction metadata */
  metadata?: Record<string, unknown>
  /** Response message from payment gateway */
  gatewayResponse: string
}

/**
 * Recurring charge parameters
 */
export interface RecurringChargeParams {
  /** Customer email address */
  email: string
  /** Amount to charge */
  amount: Money
  /** Authorization code from previous transaction */
  authorizationCode: string
  /** Optional custom reference */
  reference?: PaymentReference
  /** Additional metadata */
  metadata?: Record<string, unknown>
}

/**
 * Recurring charge result
 */
export interface RecurringChargeResult {
  /** Transaction reference */
  reference: PaymentReference
  /** Transaction status from payment gateway */
  status: GatewayTransactionStatus
  /** Amount charged */
  amount: Money
  /** Response message from payment gateway */
  gatewayResponse: string
}

/**
 * Subscription plan creation parameters
 */
export interface CreatePlanParams {
  /** Plan display name */
  name: string
  /** Subscription plan type */
  plan: SubscriptionPlan
  /** Billing cycle */
  cycle: BillingCycle
  /** Plan amount */
  amount: Money
  /** Optional description */
  description?: string
  /** Whether to send invoices to subscribers */
  sendInvoices?: boolean
}

/**
 * Subscription plan result
 */
export interface SubscriptionPlanResult {
  /** Unique plan code from payment provider */
  planCode: string
  /** Plan ID */
  planId: number
  /** Plan name */
  name: string
  /** Plan amount */
  amount: Money
  /** Billing interval */
  interval: PlanInterval
}

/**
 * Subscription creation parameters
 */
export interface SubscribeParams {
  /** Customer email address */
  customerEmail: string
  /** Plan code to subscribe to */
  planCode: string
  /** Authorization code for automatic billing */
  authorizationCode?: string
  /** When to start the subscription */
  startDate?: Date
}

/**
 * Subscription result
 */
export interface SubscriptionResult {
  /** Unique subscription code */
  subscriptionCode: string
  /** Email token for subscription management */
  emailToken: string
  /** Current subscription status from payment gateway */
  status: GatewaySubscriptionStatus
  /** Next scheduled payment date */
  nextPaymentDate?: Date
}

/**
 * Subscription cancellation parameters
 */
export interface CancelSubscriptionParams {
  /** Subscription code to cancel */
  code: string
  /** Email token for verification */
  token: string
}

/**
 * Refund request parameters
 */
export interface RefundParams {
  /** Reference of the transaction to refund */
  transactionReference: PaymentReference
  /** Amount to refund (partial refund if less than original) */
  amount?: Money
  /** Note visible to customer */
  customerNote?: string
  /** Internal note for merchant records */
  merchantNote?: string
}

/**
 * Refund result
 */
export interface RefundResult {
  /** Unique refund ID */
  refundId: number
  /** Refund status */
  status: RefundStatus
  /** Amount refunded */
  amount: Money
}

/**
 * Webhook event data
 */
export interface WebhookEvent {
  /** Type of webhook event */
  type: WebhookEventType
  /** Event payload data */
  data: Record<string, unknown>
  /** Associated transaction reference (if applicable) */
  reference?: PaymentReference
}

// ============================================================================
// Payment Service Interface
// ============================================================================

/**
 * Payment Service Interface
 *
 * Defines the contract for payment processing operations.
 * Implementations should handle provider-specific details and
 * convert responses to domain types.
 */
export interface IPaymentService {
  /**
   * Initialize a payment transaction
   *
   * @param params - Payment initialization parameters
   * @returns Result containing payment init details or error
   */
  initializePayment(
    params: PaymentInitParams
  ): Promise<Result<PaymentInitResult, PaymentApiError>>

  /**
   * Verify a payment transaction
   *
   * @param reference - The transaction reference to verify
   * @returns Result containing verification details or error
   */
  verifyPayment(
    reference: PaymentReference
  ): Promise<Result<PaymentVerificationResult, PaymentApiError>>

  /**
   * Charge a customer using saved authorization
   *
   * @param params - Recurring charge parameters
   * @returns Result containing charge details or error
   */
  chargeRecurring(
    params: RecurringChargeParams
  ): Promise<Result<RecurringChargeResult, PaymentApiError>>

  /**
   * Create a subscription plan
   *
   * @param params - Plan creation parameters
   * @returns Result containing plan details or error
   */
  createSubscriptionPlan(
    params: CreatePlanParams
  ): Promise<Result<SubscriptionPlanResult, PaymentApiError>>

  /**
   * Subscribe a customer to a plan
   *
   * @param params - Subscription parameters
   * @returns Result containing subscription details or error
   */
  subscribe(params: SubscribeParams): Promise<Result<SubscriptionResult, PaymentApiError>>

  /**
   * Cancel an active subscription
   *
   * @param params - Cancellation parameters
   * @returns Result indicating success or error
   */
  cancelSubscription(params: CancelSubscriptionParams): Promise<Result<void, PaymentApiError>>

  /**
   * Process a refund for a transaction
   *
   * @param params - Refund parameters
   * @returns Result containing refund details or error
   */
  processRefund(params: RefundParams): Promise<Result<RefundResult, PaymentApiError>>

  /**
   * Verify and parse a webhook payload
   *
   * @param payload - Raw webhook payload (string or buffer)
   * @param signature - Webhook signature for verification
   * @returns Result containing parsed event or error
   */
  verifyWebhook(
    payload: string | Buffer,
    signature: string
  ): Result<WebhookEvent, PaymentApiError>

  /**
   * Check if the payment service is properly configured
   *
   * @returns true if all required credentials are present
   */
  isConfigured(): boolean
}
