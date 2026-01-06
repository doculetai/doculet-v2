/**
 * Bank Account DTOs
 *
 * Data Transfer Objects for bank accounts and statements.
 */

import type { BankAccountStatusType } from '@/domain/banking/value-objects/bank-account-status'
import type { TransactionCategory } from '@/domain/banking/entities/statement-transaction'

/**
 * Full bank account details
 */
export interface BankAccountDTO {
  id: string
  userId: string
  monoAccountId: string
  accountName: string
  accountNumberMasked: string
  bankName: string
  bankCode: {
    code: string
    bankName: string | null
  }
  accountType: string
  currency: string
  status: BankAccountStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red'
  balance: AccountBalanceDTO | null
  statementCount: number
  lastSyncedAt: string | null
  isActive: boolean
  canFetch: boolean
  needsReauth: boolean
  displayName: string
  createdAt: string
  updatedAt: string
}

/**
 * Summary for list views
 */
export interface BankAccountSummaryDTO {
  id: string
  accountName: string
  accountNumberMasked: string
  bankName: string
  status: BankAccountStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red'
  balance: AccountBalanceDTO | null
  lastSyncedAt: string | null
  isActive: boolean
  needsReauth: boolean
  displayName: string
}

/**
 * Account balance representation
 */
export interface AccountBalanceDTO {
  amount: number
  currency: string
  formatted: string
  asOf: string
}

/**
 * Bank account statistics
 */
export interface BankAccountStatsDTO {
  total: number
  active: number
  disconnected: number
  needsReauth: number
  error: number
  totalStatements: number
}

/**
 * Paginated bank accounts result
 */
export interface PaginatedBankAccountsDTO {
  accounts: BankAccountSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Full statement details
 */
export interface BankStatementDTO {
  id: string
  accountId: string
  startDate: string
  endDate: string
  periodDays: number
  openingBalance: MoneyDTO
  closingBalance: MoneyDTO
  transactionCount: number
  totalCredits: MoneyDTO
  totalDebits: MoneyDTO
  netChange: MoneyDTO
  currency: string
  fetchedAt: string
  transactions: StatementTransactionDTO[]
}

/**
 * Statement summary for list views
 */
export interface BankStatementSummaryDTO {
  id: string
  startDate: string
  endDate: string
  periodDays: number
  openingBalance: MoneyDTO
  closingBalance: MoneyDTO
  transactionCount: number
  netChange: MoneyDTO
}

/**
 * Transaction details
 */
export interface StatementTransactionDTO {
  id: string
  date: string
  amount: MoneyDTO
  type: 'credit' | 'debit'
  narration: string
  reference: string | null
  balance: MoneyDTO | null
  category: TransactionCategory
  signedAmount: number
}

/**
 * Money representation
 */
export interface MoneyDTO {
  amount: number
  currency: string
  formatted: string
}

/**
 * Paginated transactions result
 */
export interface PaginatedStatementTransactionsDTO {
  transactions: StatementTransactionDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}
