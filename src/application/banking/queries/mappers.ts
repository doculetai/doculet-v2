/**
 * Banking Mappers
 *
 * Maps domain entities to DTOs for the Banking bounded context.
 */

import type { BankAccount } from '@/domain/banking/aggregates/bank-account'
import type { BankStatement } from '@/domain/banking/entities/bank-statement'
import type { StatementTransaction } from '@/domain/banking/entities/statement-transaction'
import type { AccountBalance } from '@/domain/banking/value-objects/account-balance'
import type { Money } from '@/domain/shared/value-objects/money'
import type {
  BankAccountDTO,
  BankAccountSummaryDTO,
  AccountBalanceDTO,
  BankStatementDTO,
  BankStatementSummaryDTO,
  StatementTransactionDTO,
  MoneyDTO,
} from '../dto/bank-account-dto'

/**
 * Map BankAccount aggregate to full BankAccountDTO
 */
export function mapBankAccountToDTO(account: BankAccount): BankAccountDTO {
  return {
    id: account.id.value,
    userId: account.userId.value,
    monoAccountId: account.monoAccountId.value,
    accountName: account.accountName,
    accountNumberMasked: account.accountNumberMasked.display,
    bankName: account.bankName,
    bankCode: {
      code: account.bankCode.value,
      bankName: account.bankCode.bankName,
    },
    accountType: account.accountType,
    currency: account.currency,
    status: account.status.value,
    statusLabel: getStatusLabel(account.status.value),
    statusColor: getStatusColor(account.status.value),
    balance: account.balance ? mapAccountBalanceToDTO(account.balance) : null,
    statementCount: account.statements.length,
    lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null,
    isActive: account.isActive,
    canFetch: account.canFetch,
    needsReauth: account.needsReauth,
    displayName: account.displayName,
    createdAt: account.auditInfo.createdAt.toISOString(),
    updatedAt: account.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map BankAccount to summary DTO for list views
 */
export function mapBankAccountToSummary(account: BankAccount): BankAccountSummaryDTO {
  return {
    id: account.id.value,
    accountName: account.accountName,
    accountNumberMasked: account.accountNumberMasked.display,
    bankName: account.bankName,
    status: account.status.value,
    statusLabel: getStatusLabel(account.status.value),
    statusColor: getStatusColor(account.status.value),
    balance: account.balance ? mapAccountBalanceToDTO(account.balance) : null,
    lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null,
    isActive: account.isActive,
    needsReauth: account.needsReauth,
    displayName: account.displayName,
  }
}

/**
 * Map AccountBalance to AccountBalanceDTO
 */
export function mapAccountBalanceToDTO(balance: AccountBalance): AccountBalanceDTO {
  return {
    amount: balance.amount,
    currency: balance.currency,
    formatted: balance.format(),
    asOf: balance.asOf.toISOString(),
  }
}

/**
 * Map BankStatement to full BankStatementDTO
 */
export function mapStatementToDTO(statement: BankStatement): BankStatementDTO {
  return {
    id: statement.id.value,
    accountId: statement.accountId,
    startDate: statement.startDate.toISOString(),
    endDate: statement.endDate.toISOString(),
    periodDays: statement.periodDays,
    openingBalance: mapMoneyToDTO(statement.openingBalance),
    closingBalance: mapMoneyToDTO(statement.closingBalance),
    transactionCount: statement.transactionCount,
    totalCredits: mapMoneyToDTO(statement.totalCredits),
    totalDebits: mapMoneyToDTO(statement.totalDebits),
    netChange: mapMoneyToDTO(statement.netChange),
    currency: statement.currency,
    fetchedAt: statement.fetchedAt.toISOString(),
    transactions: statement.transactions.map(mapTransactionToDTO),
  }
}

/**
 * Map BankStatement to summary DTO for list views
 */
export function mapStatementToSummary(statement: BankStatement): BankStatementSummaryDTO {
  return {
    id: statement.id.value,
    startDate: statement.startDate.toISOString(),
    endDate: statement.endDate.toISOString(),
    periodDays: statement.periodDays,
    openingBalance: mapMoneyToDTO(statement.openingBalance),
    closingBalance: mapMoneyToDTO(statement.closingBalance),
    transactionCount: statement.transactionCount,
    netChange: mapMoneyToDTO(statement.netChange),
  }
}

/**
 * Map StatementTransaction to StatementTransactionDTO
 */
export function mapTransactionToDTO(transaction: StatementTransaction): StatementTransactionDTO {
  return {
    id: transaction.id.value,
    date: transaction.date.toISOString(),
    amount: mapMoneyToDTO(transaction.amount),
    type: transaction.type,
    narration: transaction.narration,
    reference: transaction.reference,
    balance: transaction.balance ? mapMoneyToDTO(transaction.balance) : null,
    category: transaction.category,
    signedAmount: transaction.signedAmount,
  }
}

/**
 * Map Money to MoneyDTO
 */
export function mapMoneyToDTO(money: Money): MoneyDTO {
  return {
    amount: money.amount,
    currency: money.currency,
    formatted: money.format(),
  }
}

/**
 * Batch mapping helpers
 */
export function mapBankAccountsToSummaries(accounts: BankAccount[]): BankAccountSummaryDTO[] {
  return accounts.map(mapBankAccountToSummary)
}

export function mapStatementsToSummaries(statements: BankStatement[]): BankStatementSummaryDTO[] {
  return statements.map(mapStatementToSummary)
}

export function mapTransactionsToDTO(transactions: StatementTransaction[]): StatementTransactionDTO[] {
  return transactions.map(mapTransactionToDTO)
}

/**
 * Get status label for UI
 */
function getStatusLabel(status: string): string {
  switch (status) {
    case 'active':
      return 'Active'
    case 'disconnected':
      return 'Disconnected'
    case 'reauth_required':
      return 'Reauthorization Required'
    case 'error':
      return 'Error'
    default:
      return status
  }
}

/**
 * Get status color for UI
 */
function getStatusColor(status: string): 'green' | 'gray' | 'yellow' | 'red' {
  switch (status) {
    case 'active':
      return 'green'
    case 'disconnected':
      return 'gray'
    case 'reauth_required':
      return 'yellow'
    case 'error':
      return 'red'
    default:
      return 'gray'
  }
}
