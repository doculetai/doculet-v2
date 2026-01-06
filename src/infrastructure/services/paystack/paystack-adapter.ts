/* eslint-disable @typescript-eslint/no-non-null-assertion */
/**
 * Paystack Domain Adapter
 *
 * Service layer that uses the Paystack client and ACL translator
 * to convert Paystack API responses to domain value objects.
 * This protects the domain from external API changes.
 *
 * Note: Non-null assertions are used here because the Paystack API contract
 * guarantees these values exist when the API returns success status.
 */

import { Result } from '@/domain/shared/types'
import { PaymentApiError } from '@/domain/shared/errors'
import { PaymentReference, BillingCycle } from '@/domain/payment/value-objects'
import { Money } from '@/domain/shared/value-objects/money'
import { PaystackClient, createPaystackClient } from './paystack-client'
import type {
  PaystackConfig,
  TransactionStatus,
  SubscriptionStatus,
  RefundStatus,
  PlanInterval,
  WebhookEventType,
} from './types'
import { PaystackTranslator } from '@/infrastructure/acl/paystack'
import type {
  IPaymentService as IDomainPaymentService,
  PaymentInitParams as DomainPaymentInitParams,
  PaymentInitResult as DomainPaymentInitResult,
  PaymentVerificationResult as DomainPaymentVerificationResult,
  RecurringChargeParams as DomainRecurringChargeParams,
  RecurringChargeResult as DomainRecurringChargeResult,
  CreatePlanParams as DomainCreatePlanParams,
  SubscriptionPlanResult as DomainSubscriptionPlanResult,
  SubscribeParams as DomainSubscribeParams,
  SubscriptionResult as DomainSubscriptionResult,
  CancelSubscriptionParams as DomainCancelSubscriptionParams,
  RefundParams as DomainRefundParams,
  RefundResult as DomainRefundResult,
  WebhookEvent as DomainWebhookEvent,
  RefundStatus as DomainRefundStatus,
  PlanInterval as DomainPlanInterval,
  WebhookEventType as DomainWebhookEventType,
} from '@/domain/payment/services'

/**
 * Payment initialization parameters
 */
export interface PaymentInitParams {
  email: string
  amount: Money
  reference?: PaymentReference
  callbackUrl?: string
  metadata?: Record<string, unknown>
  channels?: ('card' | 'bank' | 'ussd' | 'qr' | 'mobile_money' | 'bank_transfer')[]
}

/**
 * Payment initialization result
 */
export interface PaymentInitResult {
  reference: PaymentReference
  authorizationUrl: string
  accessCode: string
}

/**
 * Payment verification result
 */
export interface PaymentVerificationResult {
  verified: boolean
  status: TransactionStatus
  reference: PaymentReference
  amount: Money
  paidAt?: Date
  channel?: string
  authorizationCode?: string
  customerEmail: string
  metadata?: Record<string, unknown>
  gatewayResponse: string
}

/**
 * Recurring charge parameters
 */
export interface RecurringChargeParams {
  email: string
  amount: Money
  authorizationCode: string
  reference?: PaymentReference
  metadata?: Record<string, unknown>
}

/**
 * Recurring charge result
 */
export interface RecurringChargeResult {
  reference: PaymentReference
  status: TransactionStatus
  amount: Money
  gatewayResponse: string
}

/**
 * Subscription plan creation parameters
 */
export interface CreatePlanParams {
  name: string
  cycle: BillingCycle
  amount: Money
  description?: string
  sendInvoices?: boolean
}

/**
 * Subscription plan result
 */
export interface SubscriptionPlanResult {
  planCode: string
  planId: number
  name: string
  amount: Money
  interval: PlanInterval
}

/**
 * Subscription creation parameters
 */
export interface SubscribeParams {
  customerEmail: string
  planCode: string
  authorizationCode?: string
  startDate?: Date
}

/**
 * Subscription result
 */
export interface SubscriptionResult {
  subscriptionCode: string
  emailToken: string
  status: SubscriptionStatus
  nextPaymentDate?: Date
}

/**
 * Refund parameters
 */
export interface RefundParams {
  transactionReference: PaymentReference
  amount?: Money
  customerNote?: string
  merchantNote?: string
}

/**
 * Refund result
 */
export interface RefundResult {
  refundId: number
  status: RefundStatus
  amount: Money
}

/**
 * Webhook event
 */
export interface WebhookEvent {
  type: WebhookEventType
  data: Record<string, unknown>
  reference?: PaymentReference
}

/**
 * Interface for payment service (infrastructure-level)
 * @deprecated Use IPaymentService from @/domain/payment/services instead
 * This interface is kept for backwards compatibility but implementations
 * should implement the domain interface.
 */
export interface IPaymentService {
  initializePayment(params: PaymentInitParams): Promise<Result<PaymentInitResult, PaymentApiError>>
  verifyPayment(reference: PaymentReference): Promise<Result<PaymentVerificationResult, PaymentApiError>>
  chargeRecurring(params: RecurringChargeParams): Promise<Result<RecurringChargeResult, PaymentApiError>>
  createSubscriptionPlan(params: CreatePlanParams): Promise<Result<SubscriptionPlanResult, PaymentApiError>>
  subscribe(params: SubscribeParams): Promise<Result<SubscriptionResult, PaymentApiError>>
  cancelSubscription(params: { code: string; token: string }): Promise<Result<void, PaymentApiError>>
  processRefund(params: RefundParams): Promise<Result<RefundResult, PaymentApiError>>
  verifyWebhook(payload: string | Buffer, signature: string): Result<WebhookEvent, PaymentApiError>
  isConfigured(): boolean
}

/**
 * Paystack implementation of payment service
 *
 * Implements the domain-level IPaymentService interface to provide
 * dependency inversion - the domain layer defines the interface,
 * and this infrastructure adapter implements it.
 */
export class PaystackPaymentService implements IDomainPaymentService {
  private readonly client: PaystackClient

  constructor(config?: Partial<PaystackConfig & { webhookSecret?: string }>) {
    this.client = createPaystackClient(config)
  }

  /**
   * Check if the service is properly configured
   */
  isConfigured(): boolean {
    return this.client.isConfigured()
  }

  /**
   * Initialize a payment transaction
   */
  async initializePayment(
    params: DomainPaymentInitParams
  ): Promise<Result<DomainPaymentInitResult, PaymentApiError>> {
    const reference = params.reference ?? PaymentReference.generatePaystack()

    const result = await this.client.initializeTransaction({
      email: params.email,
      amount: params.amount.amountInSmallestUnit,
      reference: reference.value,
      callback_url: params.callbackUrl,
      metadata: params.metadata,
      channels: params.channels,
      currency: params.amount.currency,
    })

    if (!result.success) {
      // Translate error code for potential logging or specific error handling
      PaystackTranslator.translateErrorCode(result.error || 'Unknown error')
      return Result.fail(new PaymentApiError(result.error || 'Payment initialization failed'))
    }

    // Create reference from returned value (might differ from what we sent)
    const returnedRefResult = PaymentReference.create(result.reference!)
    if (!Result.isOk(returnedRefResult)) {
      return Result.fail(new PaymentApiError('Invalid reference returned from payment provider'))
    }

    return Result.ok({
      reference: returnedRefResult.value,
      authorizationUrl: result.authorizationUrl!,
      accessCode: result.accessCode!,
    })
  }

  /**
   * Verify a payment transaction
   */
  async verifyPayment(
    reference: PaymentReference
  ): Promise<Result<DomainPaymentVerificationResult, PaymentApiError>> {
    const result = await this.client.verifyTransaction(reference.value)

    if (!result.success) {
      // Translate error code for potential logging or specific error handling
      PaystackTranslator.translateErrorCode(result.error || 'Unknown error')
      return Result.fail(new PaymentApiError(result.error || 'Payment verification failed'))
    }

    // Convert amount from kobo to Money
    const amountResult = Money.fromSmallestUnit(result.amount!, result.customer?.email ? 'NGN' : 'NGN')
    if (!Result.isOk(amountResult)) {
      return Result.fail(new PaymentApiError('Invalid amount in payment response'))
    }

    return Result.ok({
      verified: result.status === 'success',
      status: result.status!,
      reference,
      amount: amountResult.value,
      paidAt: result.paidAt ? new Date(result.paidAt) : undefined,
      channel: result.channel,
      authorizationCode: result.authorization?.authorization_code,
      customerEmail: result.customer!.email,
      metadata: result.metadata,
      gatewayResponse: result.gatewayResponse!,
    })
  }

  /**
   * Charge an existing authorization (recurring payment)
   */
  async chargeRecurring(
    params: DomainRecurringChargeParams
  ): Promise<Result<DomainRecurringChargeResult, PaymentApiError>> {
    const reference = params.reference ?? PaymentReference.generatePaystack()

    const result = await this.client.chargeAuthorization({
      email: params.email,
      amount: params.amount.amountInSmallestUnit,
      authorization_code: params.authorizationCode,
      reference: reference.value,
      currency: params.amount.currency,
      metadata: params.metadata,
    })

    if (!result.success) {
      const errorCode = PaystackTranslator.translateErrorCode(result.error || 'Unknown error')
      // Check if it's a payment failure vs infrastructure error
      if (PaystackTranslator.isPaymentFailure(errorCode)) {
        return Result.fail(new PaymentApiError(`Payment declined: ${result.gatewayResponse || result.error}`))
      }
      return Result.fail(new PaymentApiError(result.error || 'Recurring charge failed'))
    }

    const returnedRefResult = PaymentReference.create(result.reference!)
    if (!Result.isOk(returnedRefResult)) {
      return Result.fail(new PaymentApiError('Invalid reference returned from payment provider'))
    }

    const amountResult = Money.fromSmallestUnit(result.amount!, 'NGN')
    if (!Result.isOk(amountResult)) {
      return Result.fail(new PaymentApiError('Invalid amount in charge response'))
    }

    return Result.ok({
      reference: returnedRefResult.value,
      status: result.status!,
      amount: amountResult.value,
      gatewayResponse: result.gatewayResponse!,
    })
  }

  /**
   * Create a subscription plan
   */
  async createSubscriptionPlan(
    params: DomainCreatePlanParams
  ): Promise<Result<DomainSubscriptionPlanResult, PaymentApiError>> {
    // Use ACL translator to map billing cycle to Paystack interval
    const interval = PaystackTranslator.mapBillingCycleToInterval(params.cycle)

    const result = await this.client.createPlan({
      name: params.name,
      interval,
      amount: params.amount.amountInSmallestUnit,
      description: params.description,
      send_invoices: params.sendInvoices,
      currency: params.amount.currency,
    })

    if (!result.success) {
      return Result.fail(new PaymentApiError(result.error || 'Plan creation failed'))
    }

    const amountResult = Money.fromSmallestUnit(result.amount!, 'NGN')
    if (!Result.isOk(amountResult)) {
      return Result.fail(new PaymentApiError('Invalid amount in plan response'))
    }

    return Result.ok({
      planCode: result.planCode!,
      planId: result.planId!,
      name: result.name!,
      amount: amountResult.value,
      interval: result.interval! as DomainPlanInterval,
    })
  }

  /**
   * Create a subscription for a customer
   */
  async subscribe(
    params: DomainSubscribeParams
  ): Promise<Result<DomainSubscriptionResult, PaymentApiError>> {
    const result = await this.client.createSubscription({
      customer: params.customerEmail,
      plan: params.planCode,
      authorization: params.authorizationCode,
      start_date: params.startDate?.toISOString(),
    })

    if (!result.success) {
      return Result.fail(new PaymentApiError(result.error || 'Subscription creation failed'))
    }

    return Result.ok({
      subscriptionCode: result.subscriptionCode!,
      emailToken: result.emailToken!,
      status: result.status!,
      nextPaymentDate: result.nextPaymentDate ? new Date(result.nextPaymentDate) : undefined,
    })
  }

  /**
   * Cancel a subscription
   */
  async cancelSubscription(
    params: DomainCancelSubscriptionParams
  ): Promise<Result<void, PaymentApiError>> {
    const result = await this.client.disableSubscription({
      code: params.code,
      token: params.token,
    })

    if (!result.success) {
      return Result.fail(new PaymentApiError(result.error || 'Subscription cancellation failed'))
    }

    return Result.ok(undefined)
  }

  /**
   * Process a refund
   */
  async processRefund(
    params: DomainRefundParams
  ): Promise<Result<DomainRefundResult, PaymentApiError>> {
    const result = await this.client.createRefund({
      transaction: params.transactionReference.value,
      amount: params.amount?.amountInSmallestUnit,
      customer_note: params.customerNote,
      merchant_note: params.merchantNote,
    })

    if (!result.success) {
      // Translate error code for potential logging or specific error handling
      PaystackTranslator.translateErrorCode(result.error || 'Unknown error')
      return Result.fail(new PaymentApiError(result.error || 'Refund processing failed'))
    }

    const amountResult = Money.fromSmallestUnit(result.amount!, 'NGN')
    if (!Result.isOk(amountResult)) {
      return Result.fail(new PaymentApiError('Invalid amount in refund response'))
    }

    return Result.ok({
      refundId: result.refundId!,
      status: result.status! as DomainRefundStatus,
      amount: amountResult.value,
    })
  }

  /**
   * Verify a webhook signature and parse the payload
   */
  verifyWebhook(
    payload: string | Buffer,
    signature: string
  ): Result<DomainWebhookEvent, PaymentApiError> {
    const result = this.client.verifyWebhookSignature(payload, signature)

    if (!result.valid) {
      return Result.fail(new PaymentApiError(result.error || 'Webhook verification failed'))
    }

    // Use ACL translator to parse webhook data
    const webhookDto = PaystackTranslator.translateWebhook({
      event: result.event!,
      data: result.data as Record<string, unknown>,
    })

    return Result.ok({
      type: result.event! as DomainWebhookEventType,
      data: webhookDto.data,
      reference: webhookDto.reference ?? undefined,
    })
  }
}

/**
 * Create a Paystack payment service instance
 *
 * Returns an implementation of the domain IPaymentService interface.
 */
export function createPaymentService(
  config?: Partial<PaystackConfig & { webhookSecret?: string }>
): IDomainPaymentService {
  return new PaystackPaymentService(config)
}
