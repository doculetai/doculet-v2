/**
 * Payment DTOs
 *
 * Data Transfer Objects for Payment aggregate.
 */

import type { Payment } from '@/domain/payment/aggregates/payment'
import type { PaymentStatus } from '@/domain/payment/aggregates/payment'

/**
 * Full Payment DTO with all details
 */
export interface PaymentDTO {
  id: string
  reference: string
  userId: string
  amountKobo: number
  amountFormatted: string
  email: string
  status: PaymentStatus
  description: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
  paymentMethod?: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'
  providerReference?: string
  authorizationCode?: string
  failureReason?: string
  failureCode?: string
  refundReference?: string
  refundReason?: string
  refundedBy?: string
  initiatedAt: string
  completedAt?: string
  failedAt?: string
  refundedAt?: string
  expiresAt?: string
  hasExpired: boolean
  authorizationUrl?: string // Only for pending payments
}

/**
 * Payment Summary DTO for lists
 */
export interface PaymentSummaryDTO {
  id: string
  reference: string
  userId: string
  amountKobo: number
  amountFormatted: string
  email: string
  status: PaymentStatus
  description: string
  providerReference?: string
  refundReference?: string
  paymentMethod?: 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'
  initiatedAt: string
  completedAt?: string
  failedAt?: string
  refundedAt?: string
  hasExpired: boolean
}

/**
 * Map Payment aggregate to PaymentDTO
 */
export function mapPaymentToDTO(payment: Payment, authorizationUrl?: string): PaymentDTO {
  return {
    id: payment.id.value,
    reference: payment.id.value,
    userId: payment.userId.value,
    amountKobo: payment.amount.kobo,
    amountFormatted: payment.amount.formattedNaira,
    email: payment.email,
    status: payment.status,
    description: payment.description,
    callbackUrl: payment.callbackUrl,
    metadata: payment.metadata,
    paymentMethod: payment.paymentMethod,
    providerReference: payment.providerReference,
    authorizationCode: payment.authorizationCode,
    failureReason: payment.failureReason,
    failureCode: payment.failureCode,
    refundReference: payment.refundReference,
    refundReason: payment.refundReason,
    refundedBy: payment.refundedBy,
    initiatedAt: payment.initiatedAt.toISOString(),
    completedAt: payment.completedAt?.toISOString(),
    failedAt: payment.failedAt?.toISOString(),
    refundedAt: payment.refundedAt?.toISOString(),
    expiresAt: payment.expiresAt?.toISOString(),
    hasExpired: payment.hasExpired,
    authorizationUrl: payment.isPending ? authorizationUrl : undefined,
  }
}

/**
 * Map Payment aggregate to PaymentSummaryDTO
 */
export function mapPaymentToSummaryDTO(payment: Payment): PaymentSummaryDTO {
  return {
    id: payment.id.value,
    reference: payment.id.value,
    userId: payment.userId.value,
    amountKobo: payment.amount.kobo,
    amountFormatted: payment.amount.formattedNaira,
    email: payment.email,
    status: payment.status,
    description: payment.description,
    providerReference: payment.providerReference,
    refundReference: payment.refundReference,
    paymentMethod: payment.paymentMethod,
    initiatedAt: payment.initiatedAt.toISOString(),
    completedAt: payment.completedAt?.toISOString(),
    failedAt: payment.failedAt?.toISOString(),
    refundedAt: payment.refundedAt?.toISOString(),
    hasExpired: payment.hasExpired,
  }
}

