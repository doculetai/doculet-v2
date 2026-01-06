/**
 * Mono API Types
 *
 * Response types from the Mono banking API.
 * These are the raw API shapes - the adapter converts these to domain types.
 *
 * Documentation: https://docs.mono.co
 */

/**
 * Mono client configuration
 */
export interface MonoConfig {
  secretKey: string
  publicKey?: string
  baseUrl?: string
}

/**
 * Mono request options
 */
export interface MonoRequestOptions {
  endpoint: string
  method?: 'GET' | 'POST' | 'DELETE'
  body?: Record<string, unknown>
  params?: Record<string, string>
}

/**
 * Mono API response wrapper
 */
export interface MonoResponse<T = unknown> {
  status: string
  message: string
  timestamp: string
  data: T
}

/**
 * Mono API error response
 */
export interface MonoErrorResponse {
  status: 'failed'
  message: string
  timestamp: string
  data?: unknown
}

/**
 * Auth code exchange request
 */
export interface ExchangeTokenRequest {
  code: string
}

/**
 * Account ID response from token exchange
 */
export interface ExchangeTokenData {
  id: string
}

/**
 * Account details from Mono API
 */
export interface MonoAccountData {
  _id: string
  institution: MonoInstitution
  name: string
  accountNumber: string
  type: string
  currency: string
  balance: number
  bvn: string
  created_at: string
  updated_at: string
  meta?: {
    data_status?: string
    auth_method?: string
  }
}

/**
 * Institution (Bank) details
 */
export interface MonoInstitution {
  name: string
  bank_code: string
  type: string
}

/**
 * Account balance response
 */
export interface MonoBalanceData {
  available_balance: number
  ledger_balance: number
  currency: string
}

/**
 * Transaction from statement
 */
export interface MonoTransaction {
  _id: string
  type: 'debit' | 'credit'
  amount: number
  narration: string
  date: string
  balance: number
  currency: string
  category?: string
}

/**
 * Statement response with pagination
 */
export interface MonoStatementData {
  paging: {
    total: number
    page: number
    previous: string | null
    next: string | null
  }
  data: MonoTransaction[]
}

/**
 * Statement request parameters
 */
export interface StatementParams {
  accountId: string
  startDate?: string  // YYYY-MM-DD format or "last7days", "last30days", etc.
  endDate?: string    // YYYY-MM-DD format
  type?: 'credit' | 'debit'
  narration?: string
  paginate?: boolean
  limit?: number
}

/**
 * Re-authorization status response
 */
export interface MonoReauthData {
  reauthorisation_required: boolean
  reauthorisation_token?: string
}

/**
 * Re-authorization request result
 */
export interface MonoReauthRequestData {
  token: string
}

/**
 * Unlink account response
 */
export interface MonoUnlinkData {
  message: string
}

/**
 * Account identity data (KYC info)
 */
export interface MonoIdentityData {
  fullName: string
  email: string
  phone: string
  gender: string
  dob: string
  bvn: string
  maritalStatus?: string
  addressLine1?: string
  addressLine2?: string
  city?: string
  state?: string
  country?: string
}

/**
 * Connect widget configuration
 */
export interface MonoConnectConfig {
  key: string
  scope?: 'auth' | 'payments' | 'balance' | 'transactions' | 'income' | 'identity'
  data?: {
    type?: 'one-time-debit' | 'recurring-debit'
    amount?: number
    description?: string
  }
  reference?: string
  customer?: {
    id?: string
    name?: string
    email?: string
  }
  meta?: Record<string, unknown>
  onSuccess?: (data: MonoConnectSuccessData) => void
  onClose?: () => void
  onEvent?: (eventName: string, data: Record<string, unknown>) => void
}

/**
 * Connect widget success data
 */
export interface MonoConnectSuccessData {
  code: string
}

/**
 * Account exchange result
 */
export interface AccountExchangeResult {
  success: boolean
  accountId?: string
  error?: string
  code?: string
}

/**
 * Account details result
 */
export interface AccountDetailsResult {
  success: boolean
  data?: MonoAccountData
  error?: string
  code?: string
  requiresReauth?: boolean
}

/**
 * Balance result
 */
export interface BalanceResult {
  success: boolean
  data?: MonoBalanceData
  error?: string
  code?: string
  requiresReauth?: boolean
}

/**
 * Statement result
 */
export interface StatementResult {
  success: boolean
  data?: MonoStatementData
  error?: string
  code?: string
  requiresReauth?: boolean
}

/**
 * Reauth status result
 */
export interface ReauthStatusResult {
  success: boolean
  required: boolean
  token?: string
  error?: string
}

/**
 * Unlink result
 */
export interface UnlinkResult {
  success: boolean
  error?: string
}

/**
 * Known Mono error codes
 */
export const MonoErrorCodes = {
  REAUTHORISATION_REQUIRED: 'REAUTHORISATION_REQUIRED',
  ACCOUNT_NOT_FOUND: 'ACCOUNT_NOT_FOUND',
  INVALID_ACCOUNT_ID: 'INVALID_ACCOUNT_ID',
  INVALID_CODE: 'INVALID_CODE',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const

export type MonoErrorCode = (typeof MonoErrorCodes)[keyof typeof MonoErrorCodes]
