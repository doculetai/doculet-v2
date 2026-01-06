/**
 * Transaction Mappers
 *
 * Maps domain entities to DTOs for the Transaction aggregate.
 */

import type { Transaction } from '@/domain/payment/aggregates/transaction'
import type { TransactionDTO, TransactionSummaryDTO } from '../dto/transaction-dto'
import { mapCreditAmountToDTO } from './wallet-mappers'

/**
 * Map Transaction aggregate to full TransactionDTO
 */
export function mapTransactionToDTO(transaction: Transaction): TransactionDTO {
  return {
    id: transaction.id.value,
    userId: transaction.userId.value,
    amount: mapCreditAmountToDTO(transaction.amount),
    transactionType: {
      value: transaction.transactionType.value,
      label: getTransactionTypeLabel(transaction.transactionType.value),
    },
    status: {
      value: transaction.status.value,
      label: getStatusLabel(transaction.status.value),
      isTerminal: transaction.status.isTerminal,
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
    completedAt: transaction.completedAt?.toISOString() ?? null,
    failedAt: transaction.failedAt?.toISOString() ?? null,
    refundedAt: transaction.refundedAt?.toISOString() ?? null,
    expiresAt: transaction.expiresAt?.toISOString() ?? null,
    isExpired: transaction.shouldExpire(),
    isPending: transaction.isPending,
    isCompleted: transaction.isCompleted,
    isFailed: transaction.isFailed,
    isRefunded: transaction.isRefunded,
    canBeRefunded: transaction.canBeRefunded,
    metadata: transaction.metadata ?? null,
    createdAt: transaction.auditInfo.createdAt.toISOString(),
    updatedAt: transaction.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map Transaction to summary DTO for list views
 */
export function mapTransactionToSummary(transaction: Transaction): TransactionSummaryDTO {
  return {
    id: transaction.id.value,
    userId: transaction.userId.value,
    amountKobo: transaction.amount.kobo,
    amountFormatted: transaction.amount.formattedNaira,
    transactionType: transaction.transactionType.value,
    status: transaction.status.value,
    reference: transaction.reference.value,
    description: transaction.description,
    provider: transaction.provider,
    isPending: transaction.isPending,
    isCompleted: transaction.isCompleted,
    isFailed: transaction.isFailed,
    createdAt: transaction.auditInfo.createdAt.toISOString(),
  }
}

/**
 * Batch mapping helpers
 */
export function mapTransactionsToSummaries(transactions: Transaction[]): TransactionSummaryDTO[] {
  return transactions.map(mapTransactionToSummary)
}

/**
 * Get transaction type label for UI
 */
function getTransactionTypeLabel(type: string): string {
  switch (type) {
    case 'credit':
      return 'Credit'
    case 'debit':
      return 'Debit'
    case 'reserve':
      return 'Reservation'
    case 'release':
      return 'Release'
    default:
      return type
  }
}

/**
 * Get status label for UI
 */
function getStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pending'
    case 'completed':
      return 'Completed'
    case 'failed':
      return 'Failed'
    case 'refunded':
      return 'Refunded'
    case 'cancelled':
      return 'Cancelled'
    case 'expired':
      return 'Expired'
    default:
      return status
  }
}
