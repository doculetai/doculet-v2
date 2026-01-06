/**
 * Transaction Mapper
 *
 * Maps Transaction aggregate to TransactionDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { Transaction } from '@/domain/payment/aggregates/transaction'
import type { TransactionDTO, TransactionSummaryDTO, CreditAmountDTO } from '../dto'

/**
 * Maps Transaction aggregate to full TransactionDTO
 */
export class TransactionMapper extends BaseMapper<Transaction, TransactionDTO> {
  toDto(transaction: Transaction): TransactionDTO {
    const amount = transaction.amount
    const transactionType = transaction.transactionType
    const status = transaction.status

    return {
      id: transaction.id.value,
      userId: transaction.userId.value,
      amount: this.mapCreditAmount(amount),
      transactionType: {
        value: transactionType.value,
        label: transactionType.label,
      },
      status: {
        value: status.value,
        label: status.label,
        isTerminal: status.isTerminal,
      },
      reference: transaction.reference.value,
      referenceProvider: transaction.reference.provider,
      description: transaction.description,
      provider: transaction.provider,
      providerReference: transaction.providerReference ?? null,
      walletId: transaction.walletId ?? null,
      failureReason: transaction.failureReason ?? null,
      failureCode: transaction.failureCode ?? null,
      refundReference: transaction.refundReference ?? null,
      refundReason: transaction.refundReason ?? null,
      refundedBy: transaction.refundedBy ?? null,
      completedAt: this.toIsoString(transaction.completedAt),
      failedAt: this.toIsoString(transaction.failedAt),
      refundedAt: this.toIsoString(transaction.refundedAt),
      expiresAt: this.toIsoString(transaction.expiresAt),
      isExpired: transaction.isExpired,
      isPending: transaction.isPending,
      isCompleted: transaction.isCompleted,
      isFailed: transaction.isFailed,
      isRefunded: transaction.isRefunded,
      canBeRefunded: transaction.canBeRefunded,
      metadata: transaction.metadata ?? null,
      createdAt: this.toIsoStringRequired(transaction.auditInfo.createdAt),
      updatedAt: this.toIsoStringRequired(transaction.auditInfo.updatedAt),
    }
  }

  private mapCreditAmount(amount: Transaction['amount']): CreditAmountDTO {
    return {
      kobo: amount.kobo,
      naira: amount.naira,
      credits: amount.credits,
      formatted: amount.formattedNaira,
    }
  }
}

/**
 * Maps Transaction aggregate to summary DTO for list views
 */
export class TransactionSummaryMapper extends BaseMapper<Transaction, TransactionSummaryDTO> {
  toDto(transaction: Transaction): TransactionSummaryDTO {
    const amount = transaction.amount

    return {
      id: transaction.id.value,
      userId: transaction.userId.value,
      amountKobo: amount.kobo,
      amountFormatted: amount.formattedNaira,
      transactionType: transaction.transactionType.value,
      status: transaction.status.value,
      reference: transaction.reference.value,
      description: transaction.description,
      provider: transaction.provider,
      isPending: transaction.isPending,
      isCompleted: transaction.isCompleted,
      isFailed: transaction.isFailed,
      createdAt: this.toIsoStringRequired(transaction.auditInfo.createdAt),
    }
  }
}

/**
 * Singleton instances for convenience
 */
export const transactionMapper = new TransactionMapper()
export const transactionSummaryMapper = new TransactionSummaryMapper()
