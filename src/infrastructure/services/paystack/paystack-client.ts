/**
 * Paystack API Client
 *
 * Low-level HTTP client for the Paystack payment API.
 * Documentation: https://paystack.com/docs/api/
 *
 * Used for Nigerian payment processing:
 * - Transaction initialization and verification
 * - Recurring payments via authorization
 * - Subscription management
 * - Refund processing
 * - Webhook verification
 */

import * as crypto from 'crypto'
import type {
  PaystackConfig,
  PaystackRequestOptions,
  PaystackResponse,
  PaystackErrorResponse,
  InitializeTransactionRequest,
  InitializeTransactionData,
  TransactionData,
  ChargeAuthorizationRequest,
  ChargeAuthorizationData,
  CreatePlanRequest,
  PlanData,
  CreateSubscriptionRequest,
  SubscriptionData,
  DisableSubscriptionRequest,
  EnableSubscriptionRequest,
  CreateRefundRequest,
  RefundData,
  WebhookEventType,
  InitializeTransactionResult,
  VerifyTransactionResult,
  ChargeAuthorizationResult,
  CreatePlanResult,
  CreateSubscriptionResult,
  CancelSubscriptionResult,
  CreateRefundResult,
  WebhookVerificationResult,
} from './types'

const DEFAULT_BASE_URL = 'https://api.paystack.co'

/**
 * Paystack API client for payment processing
 */
export class PaystackClient {
  private readonly config: Required<Omit<PaystackConfig, 'publicKey'>> & { publicKey?: string }
  private readonly webhookSecret: string

  constructor(config?: Partial<PaystackConfig & { webhookSecret?: string }>) {
    this.config = {
      secretKey: config?.secretKey || process.env.PAYSTACK_SECRET_KEY || '',
      publicKey: config?.publicKey || process.env.PAYSTACK_PUBLIC_KEY,
      baseUrl: config?.baseUrl || process.env.PAYSTACK_BASE_URL || DEFAULT_BASE_URL,
    }
    this.webhookSecret = config?.webhookSecret || process.env.PAYSTACK_WEBHOOK_SECRET || ''
  }

  /**
   * Check if the client is properly configured
   */
  isConfigured(): boolean {
    return Boolean(this.config.secretKey)
  }

  /**
   * Check if webhook verification is configured
   */
  isWebhookConfigured(): boolean {
    return Boolean(this.webhookSecret)
  }

  /**
   * Make an API request to Paystack
   */
  private async request<T>(
    options: PaystackRequestOptions
  ): Promise<PaystackResponse<T> | PaystackErrorResponse> {
    const { endpoint, method = 'GET', body, params } = options

    const url = new URL(`${this.config.baseUrl}${endpoint}`)
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value)
      })
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${this.config.secretKey}`,
    }

    try {
      const response = await fetch(url.toString(), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      })

      const data = await response.json()

      if (!response.ok || data.status === false) {
        console.error('[Paystack] API error:', data)
        return {
          status: false,
          message: data.message || 'Unknown error',
          data: data.data,
        } as PaystackErrorResponse
      }

      return data as PaystackResponse<T>
    } catch (error) {
      console.error('[Paystack] Request failed:', error)
      return {
        status: false,
        message: error instanceof Error ? error.message : 'Request failed',
      } as PaystackErrorResponse
    }
  }

  /**
   * Check if response is an error
   */
  private isError<T>(
    response: PaystackResponse<T> | PaystackErrorResponse
  ): response is PaystackErrorResponse {
    return response.status === false
  }

  // ============================================================================
  // Transaction Methods
  // ============================================================================

  /**
   * Initialize a transaction
   * Returns a URL for the customer to complete payment
   */
  async initializeTransaction(
    request: InitializeTransactionRequest
  ): Promise<InitializeTransactionResult> {
    if (!this.isConfigured()) {
      console.error('[Paystack] Payment service not configured')
      return {
        success: false,
        error: 'Payment service is not configured. Please contact support.',
      }
    }

    const response = await this.request<InitializeTransactionData>({
      endpoint: '/transaction/initialize',
      method: 'POST',
      body: request,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    return {
      success: true,
      authorizationUrl: response.data.authorization_url,
      accessCode: response.data.access_code,
      reference: response.data.reference,
    }
  }

  /**
   * Verify a transaction
   */
  async verifyTransaction(reference: string): Promise<VerifyTransactionResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<TransactionData>({
      endpoint: `/transaction/verify/${encodeURIComponent(reference)}`,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    const data = response.data

    return {
      success: true,
      status: data.status,
      reference: data.reference,
      amount: data.amount,
      paidAt: data.paid_at ?? undefined,
      channel: data.channel,
      authorization: data.authorization ?? undefined,
      customer: data.customer,
      metadata: data.metadata ?? undefined,
      gatewayResponse: data.gateway_response,
    }
  }

  /**
   * Charge an authorization (recurring payment)
   */
  async chargeAuthorization(
    request: ChargeAuthorizationRequest
  ): Promise<ChargeAuthorizationResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<ChargeAuthorizationData>({
      endpoint: '/transaction/charge_authorization',
      method: 'POST',
      body: request,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    const data = response.data

    return {
      success: true,
      status: data.status,
      reference: data.reference,
      amount: data.amount,
      gatewayResponse: data.gateway_response,
    }
  }

  // ============================================================================
  // Plan Methods
  // ============================================================================

  /**
   * Create a subscription plan
   */
  async createPlan(request: CreatePlanRequest): Promise<CreatePlanResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<PlanData>({
      endpoint: '/plan',
      method: 'POST',
      body: request,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    const data = response.data

    return {
      success: true,
      planCode: data.plan_code,
      planId: data.id,
      name: data.name,
      amount: data.amount,
      interval: data.interval,
    }
  }

  /**
   * Get plan details by code
   */
  async getPlan(planCode: string): Promise<CreatePlanResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<PlanData>({
      endpoint: `/plan/${encodeURIComponent(planCode)}`,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    const data = response.data

    return {
      success: true,
      planCode: data.plan_code,
      planId: data.id,
      name: data.name,
      amount: data.amount,
      interval: data.interval,
    }
  }

  // ============================================================================
  // Subscription Methods
  // ============================================================================

  /**
   * Create a subscription
   */
  async createSubscription(
    request: CreateSubscriptionRequest
  ): Promise<CreateSubscriptionResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<SubscriptionData>({
      endpoint: '/subscription',
      method: 'POST',
      body: request,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    const data = response.data

    return {
      success: true,
      subscriptionCode: data.subscription_code,
      emailToken: data.email_token,
      status: data.status,
      nextPaymentDate: data.next_payment_date,
    }
  }

  /**
   * Disable (cancel) a subscription
   */
  async disableSubscription(
    request: DisableSubscriptionRequest
  ): Promise<CancelSubscriptionResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<{ message: string }>({
      endpoint: '/subscription/disable',
      method: 'POST',
      body: request,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    return {
      success: true,
    }
  }

  /**
   * Enable a subscription
   */
  async enableSubscription(
    request: EnableSubscriptionRequest
  ): Promise<CancelSubscriptionResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<{ message: string }>({
      endpoint: '/subscription/enable',
      method: 'POST',
      body: request,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    return {
      success: true,
    }
  }

  /**
   * Get subscription details by code or ID
   */
  async getSubscription(idOrCode: string): Promise<CreateSubscriptionResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<SubscriptionData>({
      endpoint: `/subscription/${encodeURIComponent(idOrCode)}`,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    const data = response.data

    return {
      success: true,
      subscriptionCode: data.subscription_code,
      emailToken: data.email_token,
      status: data.status,
      nextPaymentDate: data.next_payment_date,
    }
  }

  // ============================================================================
  // Refund Methods
  // ============================================================================

  /**
   * Create a refund
   */
  async createRefund(request: CreateRefundRequest): Promise<CreateRefundResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Payment service is not configured.',
      }
    }

    const response = await this.request<RefundData>({
      endpoint: '/refund',
      method: 'POST',
      body: request,
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    const data = response.data

    return {
      success: true,
      refundId: data.id,
      status: data.status,
      amount: data.amount,
    }
  }

  // ============================================================================
  // Webhook Methods
  // ============================================================================

  /**
   * Verify webhook signature and parse payload
   */
  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string
  ): WebhookVerificationResult {
    if (!this.isWebhookConfigured()) {
      return {
        valid: false,
        error: 'Webhook secret is not configured.',
      }
    }

    try {
      const payloadString = typeof payload === 'string' ? payload : payload.toString('utf8')

      const hash = crypto
        .createHmac('sha512', this.webhookSecret)
        .update(payloadString)
        .digest('hex')

      if (hash !== signature) {
        return {
          valid: false,
          error: 'Invalid webhook signature.',
        }
      }

      const data = JSON.parse(payloadString)

      return {
        valid: true,
        event: data.event as WebhookEventType,
        data: data.data,
      }
    } catch (error) {
      console.error('[Paystack] Webhook verification failed:', error)
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Failed to verify webhook',
      }
    }
  }

  /**
   * Generate a unique transaction reference
   */
  static generateReference(prefix: string = 'txn'): string {
    const timestamp = Date.now().toString(36)
    const random = Math.random().toString(36).substring(2, 10)
    return `${prefix}_${timestamp}_${random}`
  }
}

/**
 * Create a Paystack client instance with default configuration
 */
export function createPaystackClient(
  config?: Partial<PaystackConfig & { webhookSecret?: string }>
): PaystackClient {
  return new PaystackClient(config)
}
