/**
 * Mono External Types
 *
 * These types represent the raw API response shapes from Mono.
 * They are decoupled from domain models to protect against external API changes.
 *
 * Documentation: https://docs.mono.co
 */

// ============================================================================
// Raw API Response Types
// ============================================================================

/**
 * Raw account data as returned by Mono API
 */
export interface MonoAccountRawResponse {
  _id: string
  institution: MonoInstitutionRaw
  name: string
  accountNumber: string
  type: string
  currency: string
  balance: number // In kobo (smallest unit)
  bvn: string
  created_at: string
  updated_at: string
  meta?: {
    data_status?: string
    auth_method?: string
  }
}

/**
 * Raw institution data from Mono API
 */
export interface MonoInstitutionRaw {
  name: string
  bank_code: string
  type: string
}

/**
 * Raw balance data from Mono API
 */
export interface MonoBalanceRawResponse {
  available_balance: number // In kobo
  ledger_balance: number // In kobo
  currency: string
}

/**
 * Raw transaction from Mono statement
 */
export interface MonoTransactionRaw {
  _id: string
  type: 'debit' | 'credit'
  amount: number // In kobo
  narration: string
  date: string
  balance: number // In kobo
  currency: string
  category?: string
}

/**
 * Raw statement response with pagination
 */
export interface MonoStatementRawResponse {
  paging: {
    total: number
    page: number
    previous: string | null
    next: string | null
  }
  data: MonoTransactionRaw[]
}

/**
 * Raw identity data from Mono API
 */
export interface MonoIdentityRawResponse {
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
 * Raw reauthorization status from Mono API
 */
export interface MonoReauthRawResponse {
  reauthorisation_required: boolean
  reauthorisation_token?: string
}

// ============================================================================
// API Error Types
// ============================================================================

/**
 * Mono API error structure
 */
export interface MonoApiError {
  code: string
  message: string
  details?: Record<string, unknown>
}

/**
 * Mono API error codes
 */
export const MonoErrorCodes = {
  REAUTHORISATION_REQUIRED: 'REAUTHORISATION_REQUIRED',
  ACCOUNT_NOT_FOUND: 'ACCOUNT_NOT_FOUND',
  INVALID_ACCOUNT_ID: 'INVALID_ACCOUNT_ID',
  INVALID_CODE: 'INVALID_CODE',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INSUFFICIENT_DATA: 'INSUFFICIENT_DATA',
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const

export type MonoErrorCode = (typeof MonoErrorCodes)[keyof typeof MonoErrorCodes]

// ============================================================================
// Normalized Response Types (Intermediate layer)
// ============================================================================

/**
 * Normalized account details from Mono
 */
export interface MonoNormalizedAccount {
  accountId: string
  accountName: string
  accountNumber: string
  accountNumberMasked: string
  accountType: string
  currency: string
  bank: MonoNormalizedBank
  balanceInSmallestUnit: number
  balanceFormatted: number
  bvn: string
  dataStatus: string | null
  authMethod: string | null
  createdAt: Date
  updatedAt: Date
}

/**
 * Normalized bank information
 */
export interface MonoNormalizedBank {
  name: string
  code: string
  type: string
}

/**
 * Normalized balance from Mono
 */
export interface MonoNormalizedBalance {
  availableInSmallestUnit: number
  ledgerInSmallestUnit: number
  availableFormatted: number
  ledgerFormatted: number
  currency: string
  asOf: Date
}

/**
 * Normalized transaction from Mono statement
 */
export interface MonoNormalizedTransaction {
  id: string
  type: 'debit' | 'credit'
  amountInSmallestUnit: number
  amountFormatted: number
  narration: string
  date: Date
  balanceAfterInSmallestUnit: number
  balanceAfterFormatted: number
  currency: string
  category: string | null
}

/**
 * Normalized statement response
 */
export interface MonoNormalizedStatement {
  transactions: MonoNormalizedTransaction[]
  pagination: {
    total: number
    page: number
    hasNext: boolean
    hasPrevious: boolean
  }
}

/**
 * Normalized identity from Mono
 */
export interface MonoNormalizedIdentity {
  fullName: string
  email: string | null
  phone: string | null
  gender: 'male' | 'female' | 'unknown'
  dateOfBirth: Date | null
  bvn: string
  maritalStatus: string | null
  address: MonoNormalizedAddress | null
}

/**
 * Normalized address from Mono
 */
export interface MonoNormalizedAddress {
  line1: string | null
  line2: string | null
  city: string | null
  state: string | null
  country: string | null
}

/**
 * Normalized reauth status
 */
export interface MonoNormalizedReauthStatus {
  required: boolean
  token: string | null
}
