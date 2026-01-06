/**
 * Banking Service Interface
 *
 * Domain-level interface for banking operations.
 * This interface defines the contract for external banking providers
 * (e.g., Mono) and can be implemented by different adapters.
 *
 * Supports:
 * - Bank account linking via OAuth flow
 * - Account balance retrieval
 * - Transaction statement fetching
 * - Re-authorization handling
 *
 * Following Clean Architecture principles, this interface lives in the domain
 * layer so the application layer can depend on it without coupling to
 * infrastructure details.
 */

import { Result } from '@/domain/shared/types'
import { BankingApiError } from '@/domain/shared/errors'
import { MonoAccountId, AccountBalance } from '../value-objects'

// ============================================================================
// Banking DTOs - Domain-level data transfer objects
// ============================================================================

/**
 * Account data status (for Mono accounts)
 */
export const ACCOUNT_DATA_STATUSES = ['AVAILABLE', 'PROCESSING', 'FAILED'] as const
export type AccountDataStatus = (typeof ACCOUNT_DATA_STATUSES)[number]

/**
 * Account authentication methods
 */
export const AUTH_METHODS = ['internet_banking', 'mobile_banking'] as const
export type AuthMethod = (typeof AUTH_METHODS)[number]

/**
 * Bank account details from the banking service
 */
export interface BankAccountDetails {
  /** External account ID from banking provider */
  monoAccountId: MonoAccountId
  /** Account holder name */
  accountName: string
  /** Full account number */
  accountNumber: string
  /** Masked account number (e.g., ****1234) */
  accountNumberMasked: string
  /** Bank name */
  bankName: string
  /** Bank code (e.g., "058" for GTBank) */
  bankCode: string
  /** Type of account (savings, current, etc.) */
  accountType: string
  /** Account currency (e.g., "NGN") */
  currency: string
  /** Current account balance */
  balance: AccountBalance | null
  /** BVN associated with the account */
  bvn: string
  /** Data availability status */
  dataStatus?: string
  /** Authentication method used */
  authMethod?: string
}

/**
 * Statement request parameters
 */
export interface StatementRequest {
  /** Account ID to fetch statements for */
  accountId: MonoAccountId
  /** Start date for statement period (YYYY-MM-DD or relative like "last7days") */
  startDate?: string
  /** End date for statement period (YYYY-MM-DD) */
  endDate?: string
  /** Filter by transaction type */
  type?: 'debit' | 'credit'
  /** Filter by narration text */
  narration?: string
  /** Enable pagination */
  paginate?: boolean
  /** Number of transactions per page */
  limit?: number
}

/**
 * Statement transaction record from banking service
 * Note: This is a DTO for data from the banking provider,
 * distinct from the domain StatementTransaction entity
 */
export interface BankingStatementTransaction {
  /** Unique transaction ID */
  id: string
  /** Transaction type (debit/credit) */
  type: 'debit' | 'credit'
  /** Transaction amount (in major currency unit, e.g., Naira) */
  amount: number
  /** Transaction description/narration */
  narration: string
  /** Transaction date */
  date: Date
  /** Account balance after transaction */
  balance: number
  /** Currency code */
  currency: string
  /** Transaction category (if available) */
  category?: string
}

/**
 * Statement response with pagination
 */
export interface StatementResponse {
  /** List of transactions */
  transactions: BankingStatementTransaction[]
  /** Pagination information */
  paging: {
    /** Total number of transactions */
    total: number
    /** Current page number */
    page: number
    /** Whether there are more pages */
    hasNext: boolean
    /** Whether there are previous pages */
    hasPrevious: boolean
  }
}

/**
 * Re-authorization status
 */
export interface ReauthorizationStatus {
  /** Whether re-authorization is required */
  required: boolean
  /** Re-authorization token (if required) */
  token?: string
}

/**
 * Token exchange result
 */
export interface TokenExchangeResult {
  /** The account ID from the banking provider */
  accountId: MonoAccountId
}

/**
 * Re-authorization request result
 */
export interface ReauthorizationResult {
  /** Token for re-authorization widget */
  token: string
}

/**
 * Account identity information (KYC data)
 */
export interface AccountIdentity {
  /** Full name from bank records */
  fullName: string
  /** Email address */
  email: string
  /** Phone number */
  phone: string
  /** Gender */
  gender: string
  /** Date of birth (YYYY-MM-DD) */
  dateOfBirth: string
  /** BVN */
  bvn: string
  /** Marital status */
  maritalStatus?: string
  /** Address line 1 */
  addressLine1?: string
  /** Address line 2 */
  addressLine2?: string
  /** City */
  city?: string
  /** State */
  state?: string
  /** Country */
  country?: string
}

// ============================================================================
// Banking Service Interface
// ============================================================================

/**
 * Banking Service Interface
 *
 * Defines the contract for banking operations.
 * Implementations should handle provider-specific details and
 * convert responses to domain types.
 */
export interface IBankingService {
  /**
   * Exchange authorization code for account ID
   *
   * After a user completes the bank linking flow, this method
   * exchanges the authorization code for a permanent account ID.
   *
   * @param code - Authorization code from the linking widget
   * @returns Result containing the account ID or error
   */
  exchangeToken(code: string): Promise<Result<TokenExchangeResult, BankingApiError>>

  /**
   * Get full account details
   *
   * Retrieves comprehensive information about a linked bank account
   * including balance and account holder details.
   *
   * @param accountId - The linked account ID
   * @returns Result containing account details or error
   */
  getAccountDetails(
    accountId: MonoAccountId
  ): Promise<Result<BankAccountDetails, BankingApiError>>

  /**
   * Get current account balance
   *
   * Fetches the current available and ledger balance for an account.
   *
   * @param accountId - The linked account ID
   * @returns Result containing balance or error
   */
  getBalance(accountId: MonoAccountId): Promise<Result<AccountBalance, BankingApiError>>

  /**
   * Get account statements (transaction history)
   *
   * Fetches transaction history for an account with optional
   * filtering and pagination.
   *
   * @param params - Statement request parameters
   * @returns Result containing transactions or error
   */
  getStatements(params: StatementRequest): Promise<Result<StatementResponse, BankingApiError>>

  /**
   * Check if account requires re-authorization
   *
   * Some banking providers require periodic re-authorization
   * to maintain data access.
   *
   * @param accountId - The linked account ID
   * @returns Result containing reauth status or error
   */
  checkReauthRequired(
    accountId: MonoAccountId
  ): Promise<Result<ReauthorizationStatus, BankingApiError>>

  /**
   * Request a re-authorization token
   *
   * Initiates the re-authorization flow and returns a token
   * for the re-auth widget.
   *
   * @param accountId - The account requiring re-authorization
   * @returns Result containing reauth token or error
   */
  requestReauthorization(
    accountId: MonoAccountId
  ): Promise<Result<ReauthorizationResult, BankingApiError>>

  /**
   * Unlink (disconnect) a bank account
   *
   * Permanently removes the connection to a bank account.
   * This action cannot be undone.
   *
   * @param accountId - The account to unlink
   * @returns Result indicating success or error
   */
  unlinkAccount(accountId: MonoAccountId): Promise<Result<void, BankingApiError>>

  /**
   * Check if the banking service is properly configured
   *
   * @returns true if all required credentials are present
   */
  isConfigured(): boolean
}

/**
 * Extended Banking Service Interface
 *
 * Optional extended interface with additional banking capabilities.
 * Not all providers may support these operations.
 */
export interface IBankingServiceExtended extends IBankingService {
  /**
   * Get account identity information (KYC data)
   *
   * Retrieves identity information from the bank account
   * including name, address, and other KYC details.
   *
   * @param accountId - The linked account ID
   * @returns Result containing identity data or error
   */
  getIdentity(accountId: MonoAccountId): Promise<Result<AccountIdentity, BankingApiError>>

  /**
   * Get real-time balance
   *
   * Fetches the most up-to-date balance directly from the bank.
   * May be slower than cached balance but more accurate.
   *
   * @param accountId - The linked account ID
   * @returns Result containing real-time balance or error
   */
  getRealTimeBalance(accountId: MonoAccountId): Promise<Result<AccountBalance, BankingApiError>>

  /**
   * Manually trigger data sync
   *
   * Requests the banking provider to sync the latest data
   * from the bank. Useful after re-authorization.
   *
   * @param accountId - The linked account ID
   * @returns Result indicating success or error
   */
  triggerSync(accountId: MonoAccountId): Promise<Result<void, BankingApiError>>

  /**
   * Get PDF statement
   *
   * Fetches a PDF bank statement for a specified period.
   *
   * @param accountId - The linked account ID
   * @param period - Statement period (e.g., "last3months")
   * @returns Result containing PDF data (base64) or error
   */
  getPdfStatement(
    accountId: MonoAccountId,
    period: string
  ): Promise<Result<{ pdf: string }, BankingApiError>>
}
