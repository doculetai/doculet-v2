/**
 * Payment Mapper
 *
 * Maps Payment aggregate to PaymentDTO.
 * Note: This module re-exports the existing mappers for consistency.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { Payment } from '@/domain/payment/aggregates/payment'
import type { PaymentDTO, PaymentSummaryDTO } from '../dto'

/**
 * Maps Payment aggregate to full PaymentDTO
 */
export class PaymentMapper extends BaseMapper<Payment, PaymentDTO> {
  toDto(payment: Payment, authorizationUrl?: string): PaymentDTO {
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
      completedAt: this.toIsoString(payment.completedAt) ?? undefined,
      failedAt: this.toIsoString(payment.failedAt) ?? undefined,
      refundedAt: this.toIsoString(payment.refundedAt) ?? undefined,
      expiresAt: this.toIsoString(payment.expiresAt) ?? undefined,
      hasExpired: payment.hasExpired,
      authorizationUrl: payment.isPending ? authorizationUrl : undefined,
    }
  }
}

/**
 * Maps Payment aggregate to summary DTO for list views
 */
export class PaymentSummaryMapper extends BaseMapper<Payment, PaymentSummaryDTO> {
  toDto(payment: Payment): PaymentSummaryDTO {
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
      initiatedAt: payment.initiatedAt.toISOString(),
      completedAt: this.toIsoString(payment.completedAt) ?? undefined,
      failedAt: this.toIsoString(payment.failedAt) ?? undefined,
      refundedAt: this.toIsoString(payment.refundedAt) ?? undefined,
      hasExpired: payment.hasExpired,
    }
  }
}

/**
 * Singleton instances for convenience
 */
export const paymentMapper = new PaymentMapper()
export const paymentSummaryMapper = new PaymentSummaryMapper()
