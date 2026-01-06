/**
 * Paystack External Types
 *
 * These types represent the raw API response shapes from Paystack.
 * They are decoupled from domain models to protect against external API changes.
 *
 * Documentation: https://paystack.com/docs/api/
 */

// ============================================================================
// Raw API Response Types
// ============================================================================

/**
 * Raw transaction data from Paystack verification
 */
export interface PaystackTransactionRaw {
  id: number
  domain: string
  status: PaystackTransactionStatusRaw
  reference: string
  amount: number // In kobo
  message: string | null
  gateway_response: string
  paid_at: string | null
  created_at: string
  channel: PaystackChannelRaw
  currency: string
  ip_address: string
  metadata: Record<string, unknown> | null
  fees: number | null
  fees_split: unknown | null
  authorization: PaystackAuthorizationRaw | null
  customer: PaystackCustomerRaw
  plan: PaystackPlanRaw | null
  order_id: string | null
  paidAt: string | null
  requested_amount: number
  transaction_date: string
}

/**
 * Raw transaction status
 */
export type PaystackTransactionStatusRaw = 'success' | 'failed' | 'abandoned' | 'pending'

/**
 * Raw payment channel
 */
export type PaystackChannelRaw = 'card' | 'bank' | 'ussd' | 'qr' | 'mobile_money' | 'bank_transfer'

/**
 * Raw authorization data (for saved cards/recurring)
 */
export interface PaystackAuthorizationRaw {
  authorization_code: string
  bin: string
  last4: string
  exp_month: string
  exp_year: string
  channel: PaystackChannelRaw
  card_type: string
  bank: string
  country_code: string
  brand: string
  reusable: boolean
  signature: string
  account_name: string | null
}

/**
 * Raw customer data
 */
export interface PaystackCustomerRaw {
  id: number
  first_name: string | null
  last_name: string | null
  email: string
  customer_code: string
  phone: string | null
  metadata: Record<string, unknown> | null
  risk_action: 'default' | 'allow' | 'deny'
}

/**
 * Raw plan data
 */
export interface PaystackPlanRaw {
  id: number
  name: string
  plan_code: string
  description: string | null
  amount: number // In kobo
  interval: PaystackIntervalRaw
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
 * Raw plan interval
 */
export type PaystackIntervalRaw = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'biannually' | 'annually'

/**
 * Raw subscription data
 */
export interface PaystackSubscriptionRaw {
  id: number
  domain: string
  status: PaystackSubscriptionStatusRaw
  start: number
  quantity: number
  subscription_code: string
  email_token: string
  amount: number
  cron_expression: string
  next_payment_date: string
  open_invoice: string | null
  integration: number
  plan: PaystackPlanRaw
  authorization: PaystackAuthorizationRaw
  customer: PaystackCustomerRaw
  invoices_count: number
  invoices_amount: number
  invoice_limit: number
  created_at: string
}

/**
 * Raw subscription status
 */
export type PaystackSubscriptionStatusRaw = 'active' | 'non-renewing' | 'attention' | 'completed' | 'cancelled'

/**
 * Raw refund data
 */
export interface PaystackRefundRaw {
  id: number
  integration: number
  domain: string
  transaction: number
  dispute: number | null
  amount: number // In kobo
  deducted_amount: number
  currency: string
  channel: string
  fully_deducted: boolean
  refunded_at: string
  refunded_by: string
  customer_note: string | null
  merchant_note: string | null
  status: PaystackRefundStatusRaw
  created_at: string
}

/**
 * Raw refund status
 */
export type PaystackRefundStatusRaw = 'pending' | 'processing' | 'processed' | 'failed'

/**
 * Raw webhook payload
 */
export interface PaystackWebhookRaw {
  event: PaystackWebhookEventRaw
  data: Record<string, unknown>
}

/**
 * Raw webhook event types
 */
export type PaystackWebhookEventRaw =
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

// ============================================================================
// API Error Types
// ============================================================================

/**
 * Paystack API error structure
 */
export interface PaystackApiError {
  code: string
  message: string
  details?: Record<string, unknown>
}

/**
 * Paystack API error codes
 */
export const PaystackErrorCodes = {
  INVALID_AMOUNT: 'INVALID_AMOUNT',
  INVALID_REFERENCE: 'INVALID_REFERENCE',
  TRANSACTION_NOT_FOUND: 'TRANSACTION_NOT_FOUND',
  DUPLICATE_REFERENCE: 'DUPLICATE_REFERENCE',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  CARD_DECLINED: 'CARD_DECLINED',
  AUTHORIZATION_EXPIRED: 'AUTHORIZATION_EXPIRED',
  INVALID_AUTHORIZATION: 'INVALID_AUTHORIZATION',
  PLAN_NOT_FOUND: 'PLAN_NOT_FOUND',
  SUBSCRIPTION_NOT_FOUND: 'SUBSCRIPTION_NOT_FOUND',
  CUSTOMER_NOT_FOUND: 'CUSTOMER_NOT_FOUND',
  REFUND_NOT_ALLOWED: 'REFUND_NOT_ALLOWED',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INVALID_WEBHOOK: 'INVALID_WEBHOOK',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const

export type PaystackErrorCode = (typeof PaystackErrorCodes)[keyof typeof PaystackErrorCodes]

// ============================================================================
// Normalized Response Types (Intermediate layer)
// ============================================================================

/**
 * Normalized transaction from Paystack
 */
export interface PaystackNormalizedTransaction {
  id: number
  reference: string
  status: PaystackTransactionStatusRaw
  amountInSmallestUnit: number
  amountFormatted: number
  currency: string
  channel: PaystackChannelRaw
  gatewayResponse: string
  paidAt: Date | null
  createdAt: Date
  fees: number | null
  customer: PaystackNormalizedCustomer
  authorization: PaystackNormalizedAuthorization | null
  metadata: Record<string, unknown> | null
}

/**
 * Normalized customer from Paystack
 */
export interface PaystackNormalizedCustomer {
  id: number
  email: string
  customerCode: string
  firstName: string | null
  lastName: string | null
  phone: string | null
  riskAction: 'default' | 'allow' | 'deny'
}

/**
 * Normalized authorization from Paystack
 */
export interface PaystackNormalizedAuthorization {
  authorizationCode: string
  bin: string
  last4: string
  expiryMonth: string
  expiryYear: string
  channel: PaystackChannelRaw
  cardType: string
  bank: string
  countryCode: string
  brand: string
  isReusable: boolean
  signature: string
  accountName: string | null
}

/**
 * Normalized plan from Paystack
 */
export interface PaystackNormalizedPlan {
  id: number
  planCode: string
  name: string
  description: string | null
  amountInSmallestUnit: number
  amountFormatted: number
  currency: string
  interval: PaystackIntervalRaw
  sendInvoices: boolean
  sendSms: boolean
  isArchived: boolean
  isDeleted: boolean
}

/**
 * Normalized subscription from Paystack
 */
export interface PaystackNormalizedSubscription {
  id: number
  subscriptionCode: string
  emailToken: string
  status: PaystackSubscriptionStatusRaw
  amountInSmallestUnit: number
  amountFormatted: number
  nextPaymentDate: Date | null
  invoicesCount: number
  invoicesAmount: number
  plan: PaystackNormalizedPlan
  customer: PaystackNormalizedCustomer
  authorization: PaystackNormalizedAuthorization
  createdAt: Date
}

/**
 * Normalized refund from Paystack
 */
export interface PaystackNormalizedRefund {
  id: number
  transactionId: number
  amountInSmallestUnit: number
  amountFormatted: number
  currency: string
  status: PaystackRefundStatusRaw
  channel: string
  fullyDeducted: boolean
  refundedAt: Date
  customerNote: string | null
  merchantNote: string | null
}

/**
 * Normalized webhook event from Paystack
 */
export interface PaystackNormalizedWebhookEvent {
  type: PaystackWebhookEventRaw
  data: Record<string, unknown>
  reference: string | null
  transactionId: number | null
  subscriptionCode: string | null
}
