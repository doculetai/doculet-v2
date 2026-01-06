/**
 * Banking Services
 *
 * Exports all domain service interfaces for the banking bounded context.
 */

export {
  // Interfaces
  type IBankingService,
  type IBankingServiceExtended,

  // DTOs and Types
  type BankAccountDetails,
  type StatementRequest,
  type BankingStatementTransaction,
  type StatementResponse,
  type ReauthorizationStatus,
  type TokenExchangeResult,
  type ReauthorizationResult,
  type AccountIdentity,
  type AccountDataStatus,
  type AuthMethod,

  // Constants
  ACCOUNT_DATA_STATUSES,
  AUTH_METHODS,
} from './banking-service.interface'

export {
  // Statement Analysis Interface
  type IStatementAnalysisService,

  // Statement Analysis Types
  type IncomeAnalysis,
  type SpendingAnalysis,
  type RecurringTransaction,
  type StatementSummary,
  type IncomeFrequency,
  type TransactionFrequency,
} from './statement-analysis.interface'
