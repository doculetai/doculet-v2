/**
 * Paystack API Types
 *
 * Response types from the Paystack payment API.
 * These are the raw API shapes - the adapter converts these to domain types.
 *
 * Documentation: https://paystack.com/docs/api/
 */

// ============================================================================
// Configuration
// ============================================================================

/**
 * Paystack client configuration
 */
export interface PaystackConfig {
  secretKey: string
  publicKey?: string
  baseUrl?: string
}

/**
 * Paystack request options
 */
export interface PaystackRequestOptions {
  endpoint: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: Record<string, unknown>
  params?: Record<string, string>
}

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Standard Paystack API success response wrapper
 */
export interface PaystackResponse<T = unknown> {
  status: true
  message: string
  data: T
}

/**
 * Paystack API error response
 */
export interface PaystackErrorResponse {
  status: false
  message: string
  data?: unknown
}

// ============================================================================
// Transaction Types
// ============================================================================

/**
 * Transaction initialization request
 */
export interface InitializeTransactionRequest {
  email: string
  amount: number // Amount in kobo
  reference?: string
  callback_url?: string
  plan?: string
  invoice_limit?: number
  metadata?: Record<string, unknown>
  channels?: PaymentChannel[]
  currency?: string
  [key: string]: unknown
}

/**
 * Transaction initialization response data
 */
export interface InitializeTransactionData {
  authorization_url: string
  access_code: string
  reference: string
}

/**
 * Payment channels supported by Paystack
 */
export type PaymentChannel = 'card' | 'bank' | 'ussd' | 'qr' | 'mobile_money' | 'bank_transfer'

/**
 * Transaction verification response data
 */
export interface TransactionData {
  id: number
  domain: string
  status: TransactionStatus
  reference: string
  amount: number
  message: string | null
  gateway_response: string
  paid_at: string | null
  created_at: string
  channel: PaymentChannel
  currency: string
  ip_address: string
  metadata: Record<string, unknown> | null
  fees: number | null
  fees_split: unknown | null
  authorization: AuthorizationData | null
  customer: CustomerData
  plan: PlanData | null
  order_id: string | null
  paidAt: string | null
  requested_amount: number
  transaction_date: string
}

/**
 * Paystack transaction status
 */
export type TransactionStatus = 'success' | 'failed' | 'abandoned' | 'pending'

/**
 * Authorization data (for recurring payments)
 */
export interface AuthorizationData {
  authorization_code: string
  bin: string
  last4: string
  exp_month: string
  exp_year: string
  channel: PaymentChannel
  card_type: string
  bank: string
  country_code: string
  brand: string
  reusable: boolean
  signature: string
  account_name: string | null
}

/**
 * Customer data from transaction
 */
export interface CustomerData {
  id: number
  first_name: string | null
  last_name: string | null
  email: string
  customer_code: string
  phone: string | null
  metadata: Record<string, unknown> | null
  risk_action: 'default' | 'allow' | 'deny'
}

// ============================================================================
// Charge Authorization (Recurring Payments)
// ============================================================================

/**
 * Charge authorization request (for recurring payments)
 */
export interface ChargeAuthorizationRequest {
  email: string
  amount: number
  authorization_code: string
  reference?: string
  currency?: string
  metadata?: Record<string, unknown>
  [key: string]: unknown
}

/**
 * Charge authorization response data
 */
export interface ChargeAuthorizationData {
  id: number
  domain: string
  status: TransactionStatus
  reference: string
  amount: number
  message: string | null
  gateway_response: string
  paid_at: string | null
  created_at: string
  channel: PaymentChannel
  currency: string
  metadata: Record<string, unknown> | null
  fees: number | null
  authorization: AuthorizationData
  customer: CustomerData
}

// ============================================================================
// Subscription & Plans
// ============================================================================

/**
 * Create plan request
 */
export interface CreatePlanRequest {
  name: string
  interval: PlanInterval
  amount: number // Amount in kobo
  description?: string
  send_invoices?: boolean
  send_sms?: boolean
  currency?: string
  invoice_limit?: number
  [key: string]: unknown
}

/**
 * Plan interval
 */
export type PlanInterval = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'biannually' | 'annually'

/**
 * Plan data
 */
export interface PlanData {
  id: number
  name: string
  plan_code: string
  description: string | null
  amount: number
  interval: PlanInterval
  send_invoices: boolean
  send_sms: boolean
  currency: string
  integration: number
  domain: string
  is_archived: boolean
  is_deleted: boolean
  created_at: string
  updated_at: string
}

/**
 * Create subscription request
 */
export interface CreateSubscriptionRequest {
  customer: string // Customer code or email
  plan: string // Plan code
  authorization?: string // Authorization code for automatic charging
  start_date?: string
  [key: string]: unknown
}

/**
 * Subscription data
 */
export interface SubscriptionData {
  id: number
  domain: string
  status: SubscriptionStatus
  start: number
  quantity: number
  subscription_code: string
  email_token: string
  amount: number
  cron_expression: string
  next_payment_date: string
  open_invoice: string | null
  integration: number
  plan: PlanData
  authorization: AuthorizationData
  customer: CustomerData
  invoices_count: number
  invoices_amount: number
  invoice_limit: number
  created_at: string
}

/**
 * Subscription status
 */
export type SubscriptionStatus = 'active' | 'non-renewing' | 'attention' | 'completed' | 'cancelled'

/**
 * Disable subscription request
 */
export interface DisableSubscriptionRequest {
  code: string // Subscription code
  token: string // Email token
  [key: string]: unknown
}

/**
 * Enable subscription request
 */
export interface EnableSubscriptionRequest {
  code: string
  token: string
  [key: string]: unknown
}

// ============================================================================
// Refunds
// ============================================================================

/**
 * Create refund request
 */
export interface CreateRefundRequest {
  transaction: string // Transaction reference or ID
  amount?: number // Amount in kobo (defaults to full amount)
  currency?: string
  customer_note?: string
  merchant_note?: string
  [key: string]: unknown
}

/**
 * Refund data
 */
export interface RefundData {
  id: number
  integration: number
  domain: string
  transaction: number
  dispute: number | null
  amount: number
  deducted_amount: number
  currency: string
  channel: string
  fully_deducted: boolean
  refunded_at: string
  refunded_by: string
  customer_note: string | null
  merchant_note: string | null
  status: RefundStatus
  created_at: string
}

/**
 * Refund status
 */
export type RefundStatus = 'pending' | 'processing' | 'processed' | 'failed'

// ============================================================================
// Webhook Types
// ============================================================================

/**
 * Webhook event types
 */
export type WebhookEventType =
  | 'charge.success'
  | 'charge.failed'
  | 'transfer.success'
  | 'transfer.failed'
  | 'transfer.reversed'
  | 'subscription.create'
  | 'subscription.disable'
  | 'subscription.expiring_cards'
  | 'subscription.not_renew'
  | 'invoice.create'
  | 'invoice.payment_failed'
  | 'invoice.update'
  | 'paymentrequest.pending'
  | 'paymentrequest.success'
  | 'refund.pending'
  | 'refund.failed'
  | 'refund.processed'

/**
 * Webhook payload
 */
export interface WebhookPayload<T = unknown> {
  event: WebhookEventType
  data: T
}

/**
 * Charge success webhook data
 */
export type ChargeSuccessWebhookData = TransactionData

/**
 * Subscription webhook data
 */
export type SubscriptionWebhookData = SubscriptionData

/**
 * Refund webhook data
 */
export type RefundWebhookData = RefundData

// ============================================================================
// Result Types (Internal use by client)
// ============================================================================

/**
 * Initialize transaction result
 */
export interface InitializeTransactionResult {
  success: boolean
  authorizationUrl?: string
  accessCode?: string
  reference?: string
  error?: string
}

/**
 * Verify transaction result
 */
export interface VerifyTransactionResult {
  success: boolean
  status?: TransactionStatus
  reference?: string
  amount?: number
  paidAt?: string
  channel?: PaymentChannel
  authorization?: AuthorizationData
  customer?: CustomerData
  metadata?: Record<string, unknown>
  gatewayResponse?: string
  error?: string
}

/**
 * Charge authorization result
 */
export interface ChargeAuthorizationResult {
  success: boolean
  status?: TransactionStatus
  reference?: string
  amount?: number
  gatewayResponse?: string
  error?: string
}

/**
 * Create plan result
 */
export interface CreatePlanResult {
  success: boolean
  planCode?: string
  planId?: number
  name?: string
  amount?: number
  interval?: PlanInterval
  error?: string
}

/**
 * Create subscription result
 */
export interface CreateSubscriptionResult {
  success: boolean
  subscriptionCode?: string
  emailToken?: string
  status?: SubscriptionStatus
  nextPaymentDate?: string
  error?: string
}

/**
 * Cancel subscription result
 */
export interface CancelSubscriptionResult {
  success: boolean
  error?: string
}

/**
 * Create refund result
 */
export interface CreateRefundResult {
  success: boolean
  refundId?: number
  status?: RefundStatus
  amount?: number
  error?: string
}

/**
 * Webhook verification result
 */
export interface WebhookVerificationResult {
  valid: boolean
  event?: WebhookEventType
  data?: unknown
  error?: string
}
