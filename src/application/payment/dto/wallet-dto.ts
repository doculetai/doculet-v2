/**
 * Wallet DTOs
 *
 * Data Transfer Objects for credit wallets and reservations.
 */

import type { WalletStatus, CreditReservationOperationType } from '@/domain/payment'

/**
 * Full wallet details
 */
export interface WalletDTO {
  id: string
  userId: string
  status: WalletStatus
  balance: {
    available: CreditAmountDTO
    reserved: CreditAmountDTO
    total: CreditAmountDTO
    lifetimeEarned: CreditAmountDTO
    lifetimeSpent: CreditAmountDTO
  }
  freeVerificationQuota: FreeVerificationQuotaDTO
  reservationCount: number
  activeReservationCount: number
  frozenReason: string | null
  frozenAt: string | null
  isActive: boolean
  isFrozen: boolean
  createdAt: string
  updatedAt: string
}

/**
 * Summary for list views
 */
export interface WalletSummaryDTO {
  id: string
  userId: string
  status: WalletStatus
  availableBalanceKobo: number
  availableBalanceFormatted: string
  reservedBalanceKobo: number
  freeVerificationsRemaining: number
  isActive: boolean
  createdAt: string
}

/**
 * Credit amount representation
 */
export interface CreditAmountDTO {
  kobo: number
  naira: number
  credits: number
  formatted: string
}

/**
 * Free verification quota
 */
export interface FreeVerificationQuotaDTO {
  usedCount: number
  remaining: number
  maxAllowed: number
  periodStart: string
  periodEnd: string
  isExhausted: boolean
  isExpired: boolean
  daysRemaining: number
}

/**
 * Credit reservation details
 */
export interface CreditReservationDTO {
  reservationId: string
  amountKobo: number
  amountFormatted: string
  reason: string
  operationType: CreditReservationOperationType
  referenceId: string | null
  createdAt: string
  expiresAt: string
  isExpired: boolean
  remainingMinutes: number
}

/**
 * Wallet statistics
 */
export interface WalletStatsDTO {
  totalWallets: number
  activeWallets: number
  frozenWallets: number
  totalBalanceKobo: number
  totalReservedKobo: number
  averageBalanceKobo: number
}

/**
 * Paginated wallets result
 */
export interface PaginatedWalletsDTO {
  wallets: WalletSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Balance check result
 */
export interface BalanceCheckDTO {
  userId: string
  availableKobo: number
  availableFormatted: string
  reservedKobo: number
  totalKobo: number
  canAfford: boolean
  requestedKobo: number
}

/**
 * Verification eligibility result
 */
export interface VerificationEligibilityDTO {
  isEligible: boolean
  reason:
    | 'free_quota_available'
    | 'credits_available'
    | 'no_wallet'
    | 'wallet_frozen'
    | 'insufficient_funds'
  message: string
  hasFreeQuota: boolean
  freeVerificationsRemaining: number
  hasCredits: boolean
  availableCreditsKobo: number
  verificationCostKobo: number
  willUseFreeQuota: boolean
  willUseCredits: boolean
  creditsNeeded: number
}
