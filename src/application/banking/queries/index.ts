/**
 * Banking Queries
 */

export {
  GetBankAccountByIdQuery,
  GetBankAccountByIdHandler,
} from './get-bank-account-by-id'

export {
  GetUserBankAccountsQuery,
  GetUserBankAccountsHandler,
  type GetUserBankAccountsOptions,
} from './get-user-bank-accounts'

export {
  GetActiveBankAccountsQuery,
  GetActiveBankAccountsHandler,
} from './get-active-bank-accounts'

export {
  GetAccountsNeedingReauthQuery,
  GetAccountsNeedingReauthHandler,
} from './get-accounts-needing-reauth'

export {
  GetBankAccountStatsQuery,
  GetBankAccountStatsHandler,
} from './get-bank-account-stats'

export {
  CheckBankAccountExistsQuery,
  CheckBankAccountExistsHandler,
  type BankAccountExistsResult,
} from './check-bank-account-exists'

export {
  GetBankStatementsQuery,
  GetBankStatementsHandler,
} from './get-bank-statements'

export {
  GetBankStatementByIdQuery,
  GetBankStatementByIdHandler,
} from './get-bank-statement-by-id'

export {
  HasActiveAccountQuery,
  HasActiveAccountHandler,
  type HasActiveAccountResult,
} from './has-active-account'

export {
  mapBankAccountToDTO,
  mapBankAccountToSummary,
  mapStatementToDTO,
  mapTransactionToDTO,
  mapMoneyToDTO,
} from './mappers'

export {
  AnalyzeStatementQuery,
  AnalyzeStatementHandler,
  type StatementAnalysisDTO,
  type IncomeAnalysisDTO,
  type SpendingAnalysisDTO,
  type RecurringTransactionDTO,
} from './analyze-statement'
