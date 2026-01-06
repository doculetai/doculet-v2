/**
 * Transaction Mapper
 *
 * Maps between Transaction aggregate and Supabase transactions table.
 * Handles the complexity of value objects and audit information.
 */

import { Transaction, PaymentProvider } from '@/domain/payment/aggregates/transaction'
import { Result } from '@/domain/shared/types'
import { TransactionId } from '@/domain/payment/value-objects/transaction-id'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { TransactionType } from '@/domain/payment/value-objects/transaction-type'
import { TransactionStatus } from '@/domain/payment/value-objects/transaction-status'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

/**
 * Database row structure for transactions table
 */
export interface TransactionPersistenceData {
  id: string
  user_id: string
  wallet_id: string | null
  amount_kobo: number
  currency: string
  transaction_type: string
  status: string
  reference: string
  provider: string
  provider_reference: string | null
  description: string
  failure_reason: string | null
  failure_code: string | null
  refund_reference: string | null
  refund_reason: string | null
  refunded_by: string | null
  completed_at: string | null
  failed_at: string | null
  refunded_at: string | null
  expires_at: string | null
  metadata: Record<string, unknown> | null
  version: number
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

/**
 * Mapper for Transaction aggregate
 */
export class TransactionMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: TransactionPersistenceData): Transaction | null {
    // Parse transaction ID - use fromTrusted since data comes from database
    const transactionId = TransactionId.fromTrusted(row.id)

    // Parse user ID - use fromTrusted since data comes from database
    const userId = UserId.fromTrusted(row.user_id)

    // Parse credit amount
    const amountResult = CreditAmount.create(row.amount_kobo)
    if (!Result.isOk(amountResult)) {
      console.error('Failed to parse CreditAmount:', amountResult.error.message)
      return null
    }

    // Parse transaction type
    const typeResult = TransactionType.create(row.transaction_type)
    if (!Result.isOk(typeResult)) {
      console.error('Failed to parse TransactionType:', typeResult.error.message)
      return null
    }

    // Parse transaction status
    const statusResult = TransactionStatus.create(row.status)
    if (!Result.isOk(statusResult)) {
      console.error('Failed to parse TransactionStatus:', statusResult.error.message)
      return null
    }

    // Parse payment reference
    const referenceResult = PaymentReference.create(row.reference)
    if (!Result.isOk(referenceResult)) {
      console.error('Failed to parse PaymentReference:', referenceResult.error.message)
      return null
    }

    // Build audit info
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.created_by ?? undefined,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.updated_by ?? undefined,
    }

    // Reconstitute the transaction aggregate
    return Transaction.reconstitute({
      id: transactionId,
      userId,
      amount: amountResult.value,
      transactionType: typeResult.value,
      status: statusResult.value,
      reference: referenceResult.value,
      description: row.description,
      provider: row.provider as PaymentProvider,
      providerReference: row.provider_reference ?? undefined,
      walletId: row.wallet_id ?? undefined,
      failureReason: row.failure_reason ?? undefined,
      failureCode: row.failure_code ?? undefined,
      refundReference: row.refund_reference ?? undefined,
      refundReason: row.refund_reason ?? undefined,
      refundedBy: row.refunded_by ?? undefined,
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      failedAt: row.failed_at ? new Date(row.failed_at) : undefined,
      refundedAt: row.refunded_at ? new Date(row.refunded_at) : undefined,
      expiresAt: row.expires_at ? new Date(row.expires_at) : undefined,
      metadata: row.metadata ?? undefined,
      auditInfo,
      version: row.version,
    })
  }

  /**
   * Convert domain aggregate to database row for persistence
   */
  static toPersistence(aggregate: Transaction): TransactionPersistenceData {
    const auditInfo = aggregate.auditInfo

    return {
      id: aggregate.id.value,
      user_id: aggregate.userId.value,
      wallet_id: aggregate.walletId ?? null,
      amount_kobo: aggregate.amount.kobo,
      currency: 'NGN',
      transaction_type: aggregate.transactionType.value,
      status: aggregate.status.value,
      reference: aggregate.reference.value,
      provider: aggregate.provider,
      provider_reference: aggregate.providerReference ?? null,
      description: aggregate.description,
      failure_reason: aggregate.failureReason ?? null,
      failure_code: aggregate.failureCode ?? null,
      refund_reference: aggregate.refundReference ?? null,
      refund_reason: aggregate.refundReason ?? null,
      refunded_by: aggregate.refundedBy ?? null,
      completed_at: aggregate.completedAt?.toISOString() ?? null,
      failed_at: aggregate.failedAt?.toISOString() ?? null,
      refunded_at: aggregate.refundedAt?.toISOString() ?? null,
      expires_at: aggregate.expiresAt?.toISOString() ?? null,
      metadata: aggregate.metadata ?? null,
      version: aggregate.version,
      created_at: auditInfo.createdAt.toISOString(),
      updated_at: auditInfo.updatedAt.toISOString(),
      created_by: auditInfo.createdBy ?? null,
      updated_by: auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert for insert (omit auto-generated fields)
   */
  static toInsert(aggregate: Transaction): Omit<TransactionPersistenceData, 'created_at' | 'updated_at'> {
    const full = this.toPersistence(aggregate)
    const { created_at: _created, updated_at: _updated, ...insertData } = full
    return insertData
  }

  /**
   * Convert for update (only updatable fields)
   */
  static toUpdate(aggregate: Transaction): Partial<TransactionPersistenceData> {
    const full = this.toPersistence(aggregate)
    return {
      wallet_id: full.wallet_id,
      status: full.status,
      provider_reference: full.provider_reference,
      failure_reason: full.failure_reason,
      failure_code: full.failure_code,
      refund_reference: full.refund_reference,
      refund_reason: full.refund_reason,
      refunded_by: full.refunded_by,
      completed_at: full.completed_at,
      failed_at: full.failed_at,
      refunded_at: full.refunded_at,
      expires_at: full.expires_at,
      metadata: full.metadata,
      version: full.version,
      updated_at: new Date().toISOString(),
      updated_by: full.updated_by,
    }
  }
}
