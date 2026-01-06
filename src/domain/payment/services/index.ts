/**
 * Payment Services
 *
 * Exports all domain service interfaces for the payment bounded context.
 */

export {
  // Interface
  type IPaymentService,

  // DTOs and Types
  type PaymentInitParams,
  type PaymentInitResult,
  type PaymentVerificationResult,
  type RecurringChargeParams,
  type RecurringChargeResult,
  type CreatePlanParams,
  type SubscriptionPlanResult,
  type SubscribeParams,
  type SubscriptionResult,
  type CancelSubscriptionParams,
  type RefundParams,
  type RefundResult,
  type WebhookEvent,

  // Enums/Constants - Gateway-specific types (prefixed to avoid conflicts with domain types)
  type PaymentChannel,
  type GatewayTransactionStatus,
  type GatewaySubscriptionStatus,
  type RefundStatus,
  type PlanInterval,
  type WebhookEventType,
  PAYMENT_CHANNELS,
  GATEWAY_TRANSACTION_STATUSES,
  GATEWAY_SUBSCRIPTION_STATUSES,
  REFUND_STATUSES,
  PLAN_INTERVALS,
  WEBHOOK_EVENT_TYPES,
} from './payment-service.interface'
