/**
 * Banking Repository Interfaces
 *
 * Exports all repository interfaces from the banking bounded context.
 */

export {
  type IBankAccountRepository,
  type BankAccountFilterOptions,
  type BankAccountSortOptions,
  type PaginatedBankAccounts,
  // Note: BankAccountNotFoundError and BankAccountPersistenceError are exported from ../errors
} from './bank-account-repository'
