/**
 * Transaction DTOs
 *
 * Data Transfer Objects for payment transactions.
 */

import type { TransactionTypeValue, TransactionStatusType, PaymentProvider } from '@/domain/payment'
import type { CreditAmountDTO } from './wallet-dto'

/**
 * Full transaction details
 */
export interface TransactionDTO {
  id: string
  userId: string
  amount: CreditAmountDTO
  transactionType: {
    value: TransactionTypeValue
    label: string
  }
  status: {
    value: TransactionStatusType
    label: string
    isTerminal: boolean
  }
  reference: string
  referenceProvider: 'paystack' | 'manual' | 'system'
  description: string
  provider: PaymentProvider
  providerReference: string | null
  walletId: string | null
  failureReason: string | null
  failureCode: string | null
  refundReference: string | null
  refundReason: string | null
  refundedBy: string | null
  completedAt: string | null
  failedAt: string | null
  refundedAt: string | null
  expiresAt: string | null
  isExpired: boolean
  isPending: boolean
  isCompleted: boolean
  isFailed: boolean
  isRefunded: boolean
  canBeRefunded: boolean
  metadata: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

/**
 * Summary for list views
 */
export interface TransactionSummaryDTO {
  id: string
  userId: string
  amountKobo: number
  amountFormatted: string
  transactionType: TransactionTypeValue
  status: TransactionStatusType
  reference: string
  description: string
  provider: PaymentProvider
  isPending: boolean
  isCompleted: boolean
  isFailed: boolean
  createdAt: string
}

/**
 * Transaction statistics
 */
export interface TransactionStatsDTO {
  totalTransactions: number
  totalAmountKobo: number
  completedCount: number
  completedAmountKobo: number
  failedCount: number
  refundedCount: number
  refundedAmountKobo: number
  pendingCount: number
  pendingAmountKobo: number
}

/**
 * Daily transaction statistics
 */
export interface DailyTransactionStatsDTO {
  date: string
  count: number
  amountKobo: number
  completedCount: number
  failedCount: number
}

/**
 * Paginated transactions result
 */
export interface PaginatedTransactionsDTO {
  transactions: TransactionSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Payment initialization result
 */
export interface PaymentInitializationDTO {
  transactionId: string
  reference: string
  paymentUrl: string
  amountKobo: number
  expiresAt: string
}
