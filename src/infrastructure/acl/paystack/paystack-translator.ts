/**
 * Paystack Translator (Anti-Corruption Layer)
 *
 * Translates between Paystack API responses and domain models.
 * Protects the domain from external API changes and normalizes data.
 *
 * Responsibilities:
 * - Parse and validate raw API responses
 * - Normalize currency amounts (kobo to naira)
 * - Map to domain value objects and entities
 * - Handle edge cases and missing data
 * - Map webhook events to domain events
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { Money, type Currency } from '@/domain/shared/value-objects/money'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import { BillingCycle, type BillingCycleType } from '@/domain/payment/value-objects/subscription-plan'
import type {
  PaystackTransactionRaw,
  PaystackTransactionStatusRaw,
  PaystackAuthorizationRaw,
  PaystackCustomerRaw,
  PaystackPlanRaw,
  PaystackSubscriptionRaw,
  PaystackRefundRaw,
  PaystackWebhookRaw,
  PaystackIntervalRaw,
  PaystackWebhookEventRaw,
  PaystackNormalizedTransaction,
  PaystackNormalizedCustomer,
  PaystackNormalizedAuthorization,
  PaystackNormalizedPlan,
  PaystackNormalizedSubscription,
  PaystackNormalizedRefund,
  PaystackNormalizedWebhookEvent,
  PaystackErrorCode,
} from './external-types'
import { PaystackErrorCodes } from './external-types'

// ============================================================================
// Domain DTOs for service layer consumption
// ============================================================================

/**
 * Payment verification result ready for domain use
 */
export interface PaymentVerificationDTO {
  verified: boolean
  status: PaystackTransactionStatusRaw
  reference: PaymentReference
  amount: Money
  paidAt: Date | null
  channel: string
  authorizationCode: string | null
  customerEmail: string
  metadata: Record<string, unknown> | null
  gatewayResponse: string
}

/**
 * Recurring charge result ready for domain use
 */
export interface RecurringChargeDTO {
  reference: PaymentReference
  status: PaystackTransactionStatusRaw
  amount: Money
  gatewayResponse: string
}

/**
 * Subscription plan result ready for domain use
 */
export interface SubscriptionPlanDTO {
  planCode: string
  planId: number
  name: string
  amount: Money
  interval: PaystackIntervalRaw
  billingCycle: BillingCycle
}

/**
 * Subscription result ready for domain use
 */
export interface SubscriptionDTO {
  subscriptionCode: string
  emailToken: string
  status: string
  nextPaymentDate: Date | null
  amount: Money
  customerEmail: string
}

/**
 * Refund result ready for domain use
 */
export interface RefundDTO {
  refundId: number
  status: string
  amount: Money
  refundedAt: Date
}

/**
 * Webhook event ready for domain use
 */
export interface WebhookEventDTO {
  eventType: PaystackWebhookEventRaw
  reference: PaymentReference | null
  data: Record<string, unknown>
  isPaymentEvent: boolean
  isSubscriptionEvent: boolean
  isRefundEvent: boolean
}

// ============================================================================
// Paystack Translator Class
// ============================================================================

export class PaystackTranslator {
  // ==========================================================================
  // Transaction Translation
  // ==========================================================================

  /**
   * Normalize raw transaction to intermediate format
   */
  static normalizeTransaction(raw: PaystackTransactionRaw): PaystackNormalizedTransaction {
    return {
      id: raw.id,
      reference: raw.reference,
      status: raw.status,
      amountInSmallestUnit: raw.amount,
      amountFormatted: this.convertFromSmallestUnit(raw.amount),
      currency: raw.currency.toUpperCase(),
      channel: raw.channel,
      gatewayResponse: raw.gateway_response,
      paidAt: this.parseDate(raw.paid_at || raw.paidAt),
      createdAt: new Date(raw.created_at),
      fees: raw.fees,
      customer: this.normalizeCustomer(raw.customer),
      authorization: raw.authorization ? this.normalizeAuthorization(raw.authorization) : null,
      metadata: raw.metadata,
    }
  }

  /**
   * Translate normalized transaction to domain DTO
   */
  static translateTransactionToDomain(
    normalized: PaystackNormalizedTransaction
  ): Result<PaymentVerificationDTO, ValidationError> {
    // Create PaymentReference
    const referenceResult = PaymentReference.create(normalized.reference)
    if (!Result.isOk(referenceResult)) {
      return Result.fail(referenceResult.error)
    }

    // Create Money
    const amountResult = Money.fromSmallestUnit(
      normalized.amountInSmallestUnit,
      normalized.currency as Currency
    )
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    return Result.ok({
      verified: normalized.status === 'success',
      status: normalized.status,
      reference: referenceResult.value,
      amount: amountResult.value,
      paidAt: normalized.paidAt,
      channel: normalized.channel,
      authorizationCode: normalized.authorization?.authorizationCode ?? null,
      customerEmail: normalized.customer.email,
      metadata: normalized.metadata,
      gatewayResponse: normalized.gatewayResponse,
    })
  }

  /**
   * Full translation from raw transaction to domain DTO
   */
  static translateTransaction(
    raw: PaystackTransactionRaw
  ): Result<PaymentVerificationDTO, ValidationError> {
    const normalized = this.normalizeTransaction(raw)
    return this.translateTransactionToDomain(normalized)
  }

  // ==========================================================================
  // Plan Translation
  // ==========================================================================

  /**
   * Normalize raw plan to intermediate format
   */
  static normalizePlan(raw: PaystackPlanRaw): PaystackNormalizedPlan {
    return {
      id: raw.id,
      planCode: raw.plan_code,
      name: raw.name,
      description: raw.description,
      amountInSmallestUnit: raw.amount,
      amountFormatted: this.convertFromSmallestUnit(raw.amount),
      currency: raw.currency.toUpperCase(),
      interval: raw.interval,
      sendInvoices: raw.send_invoices,
      sendSms: raw.send_sms,
      isArchived: raw.is_archived,
      isDeleted: raw.is_deleted,
    }
  }

  /**
   * Translate normalized plan to domain DTO
   */
  static translatePlanToDomain(
    normalized: PaystackNormalizedPlan
  ): Result<SubscriptionPlanDTO, ValidationError> {
    // Create Money
    const amountResult = Money.fromSmallestUnit(
      normalized.amountInSmallestUnit,
      normalized.currency as Currency
    )
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    // Map interval to BillingCycle
    const billingCycleResult = this.mapIntervalToBillingCycle(normalized.interval)
    if (!Result.isOk(billingCycleResult)) {
      return Result.fail(billingCycleResult.error)
    }

    return Result.ok({
      planCode: normalized.planCode,
      planId: normalized.id,
      name: normalized.name,
      amount: amountResult.value,
      interval: normalized.interval,
      billingCycle: billingCycleResult.value,
    })
  }

  /**
   * Full translation from raw plan to domain DTO
   */
  static translatePlan(raw: PaystackPlanRaw): Result<SubscriptionPlanDTO, ValidationError> {
    const normalized = this.normalizePlan(raw)
    return this.translatePlanToDomain(normalized)
  }

  // ==========================================================================
  // Subscription Translation
  // ==========================================================================

  /**
   * Normalize raw subscription to intermediate format
   */
  static normalizeSubscription(raw: PaystackSubscriptionRaw): PaystackNormalizedSubscription {
    return {
      id: raw.id,
      subscriptionCode: raw.subscription_code,
      emailToken: raw.email_token,
      status: raw.status,
      amountInSmallestUnit: raw.amount,
      amountFormatted: this.convertFromSmallestUnit(raw.amount),
      nextPaymentDate: this.parseDate(raw.next_payment_date),
      invoicesCount: raw.invoices_count,
      invoicesAmount: raw.invoices_amount,
      plan: this.normalizePlan(raw.plan),
      customer: this.normalizeCustomer(raw.customer),
      authorization: this.normalizeAuthorization(raw.authorization),
      createdAt: new Date(raw.created_at),
    }
  }

  /**
   * Translate normalized subscription to domain DTO
   */
  static translateSubscriptionToDomain(
    normalized: PaystackNormalizedSubscription
  ): Result<SubscriptionDTO, ValidationError> {
    // Create Money
    const amountResult = Money.fromSmallestUnit(
      normalized.amountInSmallestUnit,
      normalized.plan.currency as Currency
    )
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    return Result.ok({
      subscriptionCode: normalized.subscriptionCode,
      emailToken: normalized.emailToken,
      status: normalized.status,
      nextPaymentDate: normalized.nextPaymentDate,
      amount: amountResult.value,
      customerEmail: normalized.customer.email,
    })
  }

  /**
   * Full translation from raw subscription to domain DTO
   */
  static translateSubscription(
    raw: PaystackSubscriptionRaw
  ): Result<SubscriptionDTO, ValidationError> {
    const normalized = this.normalizeSubscription(raw)
    return this.translateSubscriptionToDomain(normalized)
  }

  // ==========================================================================
  // Refund Translation
  // ==========================================================================

  /**
   * Normalize raw refund to intermediate format
   */
  static normalizeRefund(raw: PaystackRefundRaw): PaystackNormalizedRefund {
    return {
      id: raw.id,
      transactionId: raw.transaction,
      amountInSmallestUnit: raw.amount,
      amountFormatted: this.convertFromSmallestUnit(raw.amount),
      currency: raw.currency.toUpperCase(),
      status: raw.status,
      channel: raw.channel,
      fullyDeducted: raw.fully_deducted,
      refundedAt: new Date(raw.refunded_at),
      customerNote: raw.customer_note,
      merchantNote: raw.merchant_note,
    }
  }

  /**
   * Translate normalized refund to domain DTO
   */
  static translateRefundToDomain(
    normalized: PaystackNormalizedRefund
  ): Result<RefundDTO, ValidationError> {
    // Create Money
    const amountResult = Money.fromSmallestUnit(
      normalized.amountInSmallestUnit,
      normalized.currency as Currency
    )
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    return Result.ok({
      refundId: normalized.id,
      status: normalized.status,
      amount: amountResult.value,
      refundedAt: normalized.refundedAt,
    })
  }

  /**
   * Full translation from raw refund to domain DTO
   */
  static translateRefund(raw: PaystackRefundRaw): Result<RefundDTO, ValidationError> {
    const normalized = this.normalizeRefund(raw)
    return this.translateRefundToDomain(normalized)
  }

  // ==========================================================================
  // Webhook Translation
  // ==========================================================================

  /**
   * Normalize raw webhook to intermediate format
   */
  static normalizeWebhook(raw: PaystackWebhookRaw): PaystackNormalizedWebhookEvent {
    const data = raw.data as Record<string, unknown>

    return {
      type: raw.event,
      data,
      reference: typeof data.reference === 'string' ? data.reference : null,
      transactionId: typeof data.id === 'number' ? data.id : null,
      subscriptionCode: typeof data.subscription_code === 'string' ? data.subscription_code : null,
    }
  }

  /**
   * Translate normalized webhook to domain DTO
   */
  static translateWebhookToDomain(
    normalized: PaystackNormalizedWebhookEvent
  ): WebhookEventDTO {
    // Try to create PaymentReference from the reference
    let reference: PaymentReference | null = null
    if (normalized.reference) {
      const refResult = PaymentReference.create(normalized.reference)
      if (Result.isOk(refResult)) {
        reference = refResult.value
      }
    }

    return {
      eventType: normalized.type,
      reference,
      data: normalized.data,
      isPaymentEvent: this.isPaymentEvent(normalized.type),
      isSubscriptionEvent: this.isSubscriptionEvent(normalized.type),
      isRefundEvent: this.isRefundEvent(normalized.type),
    }
  }

  /**
   * Full translation from raw webhook to domain DTO
   */
  static translateWebhook(raw: PaystackWebhookRaw): WebhookEventDTO {
    const normalized = this.normalizeWebhook(raw)
    return this.translateWebhookToDomain(normalized)
  }

  // ==========================================================================
  // Error Translation
  // ==========================================================================

  /**
   * Translate error message to error code
   */
  static translateErrorCode(message: string): PaystackErrorCode {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('invalid amount') || lowerMessage.includes('amount')) {
      return PaystackErrorCodes.INVALID_AMOUNT
    }
    if (lowerMessage.includes('invalid reference') || lowerMessage.includes('reference not found')) {
      return PaystackErrorCodes.INVALID_REFERENCE
    }
    if (lowerMessage.includes('transaction not found') || lowerMessage.includes('no transaction')) {
      return PaystackErrorCodes.TRANSACTION_NOT_FOUND
    }
    if (lowerMessage.includes('duplicate') || lowerMessage.includes('already exists')) {
      return PaystackErrorCodes.DUPLICATE_REFERENCE
    }
    if (lowerMessage.includes('insufficient') || lowerMessage.includes('not enough')) {
      return PaystackErrorCodes.INSUFFICIENT_FUNDS
    }
    if (lowerMessage.includes('declined') || lowerMessage.includes('reject')) {
      return PaystackErrorCodes.CARD_DECLINED
    }
    if (lowerMessage.includes('authorization') && lowerMessage.includes('expired')) {
      return PaystackErrorCodes.AUTHORIZATION_EXPIRED
    }
    if (lowerMessage.includes('invalid authorization') || lowerMessage.includes('authorization not found')) {
      return PaystackErrorCodes.INVALID_AUTHORIZATION
    }
    if (lowerMessage.includes('plan not found') || lowerMessage.includes('invalid plan')) {
      return PaystackErrorCodes.PLAN_NOT_FOUND
    }
    if (lowerMessage.includes('subscription not found') || lowerMessage.includes('invalid subscription')) {
      return PaystackErrorCodes.SUBSCRIPTION_NOT_FOUND
    }
    if (lowerMessage.includes('customer not found') || lowerMessage.includes('invalid customer')) {
      return PaystackErrorCodes.CUSTOMER_NOT_FOUND
    }
    if (lowerMessage.includes('refund') && (lowerMessage.includes('not allowed') || lowerMessage.includes('cannot'))) {
      return PaystackErrorCodes.REFUND_NOT_ALLOWED
    }
    if (lowerMessage.includes('rate') || lowerMessage.includes('limit') || lowerMessage.includes('throttl')) {
      return PaystackErrorCodes.RATE_LIMIT_EXCEEDED
    }
    if (lowerMessage.includes('unauthorized') || lowerMessage.includes('authentication')) {
      return PaystackErrorCodes.UNAUTHORIZED
    }
    if (lowerMessage.includes('unavailable') || lowerMessage.includes('maintenance')) {
      return PaystackErrorCodes.SERVICE_UNAVAILABLE
    }
    if (lowerMessage.includes('webhook') || lowerMessage.includes('signature')) {
      return PaystackErrorCodes.INVALID_WEBHOOK
    }
    if (lowerMessage.includes('network') || lowerMessage.includes('connection') || lowerMessage.includes('timeout')) {
      return PaystackErrorCodes.NETWORK_ERROR
    }

    return PaystackErrorCodes.UNKNOWN_ERROR
  }

  /**
   * Check if error is retryable
   */
  static isRetryableError(code: PaystackErrorCode): boolean {
    const retryableCodes: PaystackErrorCode[] = [
      PaystackErrorCodes.RATE_LIMIT_EXCEEDED,
      PaystackErrorCodes.SERVICE_UNAVAILABLE,
      PaystackErrorCodes.NETWORK_ERROR,
    ]
    return retryableCodes.includes(code)
  }

  /**
   * Check if error indicates payment failure (not infrastructure issue)
   */
  static isPaymentFailure(code: PaystackErrorCode): boolean {
    const paymentFailureCodes: PaystackErrorCode[] = [
      PaystackErrorCodes.INSUFFICIENT_FUNDS,
      PaystackErrorCodes.CARD_DECLINED,
      PaystackErrorCodes.AUTHORIZATION_EXPIRED,
      PaystackErrorCodes.INVALID_AUTHORIZATION,
    ]
    return paymentFailureCodes.includes(code)
  }

  // ==========================================================================
  // Billing Cycle Mapping
  // ==========================================================================

  /**
   * Map Paystack interval to domain BillingCycle
   */
  static mapIntervalToBillingCycle(interval: PaystackIntervalRaw): Result<BillingCycle, ValidationError> {
    const intervalToCycle: Record<PaystackIntervalRaw, BillingCycleType | null> = {
      hourly: null,
      daily: null,
      weekly: null,
      monthly: 'monthly',
      quarterly: 'quarterly',
      biannually: null,
      annually: 'yearly',
    }

    const cycleType = intervalToCycle[interval]
    if (!cycleType) {
      return Result.fail(
        new ValidationError(`Unsupported billing interval: ${interval}`)
      )
    }

    return BillingCycle.create(cycleType)
  }

  /**
   * Map domain BillingCycle to Paystack interval
   */
  static mapBillingCycleToInterval(cycle: BillingCycle): PaystackIntervalRaw {
    const cycleToInterval: Record<BillingCycleType, PaystackIntervalRaw> = {
      monthly: 'monthly',
      quarterly: 'quarterly',
      yearly: 'annually',
    }

    return cycleToInterval[cycle.value]
  }

  // ==========================================================================
  // Private Helper Methods
  // ==========================================================================

  /**
   * Convert amount from smallest unit (kobo) to main unit (naira)
   */
  private static convertFromSmallestUnit(amountInSmallestUnit: number): number {
    return amountInSmallestUnit / 100
  }

  /**
   * Normalize customer data
   */
  private static normalizeCustomer(raw: PaystackCustomerRaw): PaystackNormalizedCustomer {
    return {
      id: raw.id,
      email: raw.email,
      customerCode: raw.customer_code,
      firstName: raw.first_name,
      lastName: raw.last_name,
      phone: raw.phone,
      riskAction: raw.risk_action,
    }
  }

  /**
   * Normalize authorization data
   */
  private static normalizeAuthorization(raw: PaystackAuthorizationRaw): PaystackNormalizedAuthorization {
    return {
      authorizationCode: raw.authorization_code,
      bin: raw.bin,
      last4: raw.last4,
      expiryMonth: raw.exp_month,
      expiryYear: raw.exp_year,
      channel: raw.channel,
      cardType: raw.card_type,
      bank: raw.bank,
      countryCode: raw.country_code,
      brand: raw.brand,
      isReusable: raw.reusable,
      signature: raw.signature,
      accountName: raw.account_name,
    }
  }

  /**
   * Parse date string
   */
  private static parseDate(dateStr: string | null | undefined): Date | null {
    if (!dateStr) return null
    const parsed = new Date(dateStr)
    return isNaN(parsed.getTime()) ? null : parsed
  }

  /**
   * Check if event is payment-related
   */
  private static isPaymentEvent(event: PaystackWebhookEventRaw): boolean {
    return event.startsWith('charge.') || event.startsWith('transfer.')
  }

  /**
   * Check if event is subscription-related
   */
  private static isSubscriptionEvent(event: PaystackWebhookEventRaw): boolean {
    return event.startsWith('subscription.') || event.startsWith('invoice.')
  }

  /**
   * Check if event is refund-related
   */
  private static isRefundEvent(event: PaystackWebhookEventRaw): boolean {
    return event.startsWith('refund.')
  }
}
