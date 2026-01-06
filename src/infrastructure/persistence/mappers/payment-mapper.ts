/**
 * Payment Mapper
 *
 * Converts between Payment domain aggregate and persistence data.
 */

import { Payment } from '@/domain/payment/aggregates/payment'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import type { PaymentStatus } from '@/domain/payment/aggregates/payment'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'

/**
 * Payment persistence data structure (matches database schema)
 */
export interface PaymentPersistenceData {
  id: string // UUID
  user_id: string // UUID
  reference: string // TEXT, UNIQUE
  amount_kobo: number // BIGINT
  email: string // TEXT
  status: PaymentStatus // TEXT
  description: string // TEXT
  callback_url?: string | null // TEXT
  metadata?: Record<string, unknown> | null // JSONB
  payment_method?: string | null // TEXT
  provider_reference?: string | null // TEXT, UNIQUE
  authorization_code?: string | null // TEXT
  failure_reason?: string | null // TEXT
  failure_code?: string | null // TEXT
  refund_reference?: string | null // TEXT
  refund_reason?: string | null // TEXT
  refunded_by?: string | null // TEXT
  initiated_at: string // TIMESTAMPTZ
  completed_at?: string | null // TIMESTAMPTZ
  failed_at?: string | null // TIMESTAMPTZ
  refunded_at?: string | null // TIMESTAMPTZ
  expires_at?: string | null // TIMESTAMPTZ
  version: number // INTEGER
  created_at: string // TIMESTAMPTZ
  updated_at: string // TIMESTAMPTZ
  created_by?: string | null
  updated_by?: string | null
}

/**
 * Payment Mapper
 */
export class PaymentMapper {
  /**
   * Convert persistence data to domain aggregate
   */
  static toDomain(data: PaymentPersistenceData): Payment | null {
    try {
      // 1. Create value objects
      const referenceResult = PaymentReference.create(data.reference)
      if (!Result.isOk(referenceResult)) {
        return null
      }
      const reference = referenceResult.value

      const userIdResult = UserId.create(data.user_id)
      if (!Result.isOk(userIdResult)) {
        return null
      }
      const userId = userIdResult.value

      const amountResult = CreditAmount.create(data.amount_kobo)
      if (!Result.isOk(amountResult)) {
        return null
      }
      const amount = amountResult.value

      // 2. Create audit info
      const auditInfo: AuditInfo = {
        createdAt: new Date(data.created_at),
        createdBy: data.created_by || undefined,
        updatedAt: new Date(data.updated_at),
        updatedBy: data.updated_by || undefined,
      }

      // 3. Reconstitute payment
      return Payment.reconstitute({
        id: reference,
        userId,
        amount,
        email: data.email,
        status: data.status,
        description: data.description,
        callbackUrl: data.callback_url || undefined,
        metadata: data.metadata || undefined,
        paymentMethod: data.payment_method as Payment['paymentMethod'] | undefined,
        providerReference: data.provider_reference || undefined,
        authorizationCode: data.authorization_code || undefined,
        failureReason: data.failure_reason || undefined,
        failureCode: data.failure_code || undefined,
        refundReference: data.refund_reference || undefined,
        refundReason: data.refund_reason || undefined,
        refundedBy: data.refunded_by || undefined,
        initiatedAt: new Date(data.initiated_at),
        completedAt: data.completed_at ? new Date(data.completed_at) : undefined,
        failedAt: data.failed_at ? new Date(data.failed_at) : undefined,
        refundedAt: data.refunded_at ? new Date(data.refunded_at) : undefined,
        expiresAt: data.expires_at ? new Date(data.expires_at) : undefined,
        auditInfo,
        version: data.version,
      })
    } catch (error) {
      console.error('Error mapping payment to domain:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to persistence data
   */
  static toPersistence(payment: Payment): PaymentPersistenceData {
    const auditInfo = payment.auditInfo

    return {
      id: payment.id.value, // Use reference as ID in database
      user_id: payment.userId.value,
      reference: payment.id.value,
      amount_kobo: payment.amount.kobo,
      email: payment.email,
      status: payment.status,
      description: payment.description,
      callback_url: payment.callbackUrl || null,
      metadata: payment.metadata || null,
      payment_method: payment.paymentMethod || null,
      provider_reference: payment.providerReference || null,
      authorization_code: payment.authorizationCode || null,
      failure_reason: payment.failureReason || null,
      failure_code: payment.failureCode || null,
      refund_reference: payment.refundReference || null,
      refund_reason: payment.refundReason || null,
      refunded_by: payment.refundedBy || null,
      initiated_at: payment.initiatedAt.toISOString(),
      completed_at: payment.completedAt?.toISOString() || null,
      failed_at: payment.failedAt?.toISOString() || null,
      refunded_at: payment.refundedAt?.toISOString() || null,
      expires_at: payment.expiresAt?.toISOString() || null,
      version: payment.version,
      created_at: auditInfo.createdAt.toISOString(),
      updated_at: auditInfo.updatedAt.toISOString(),
      created_by: auditInfo.createdBy || null,
      updated_by: auditInfo.updatedBy || null,
    }
  }
}

