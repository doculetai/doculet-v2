/**
 * Credit DTOs
 *
 * Data Transfer Objects for credit purchases and grants.
 */

import type { CreditSourceVO, CreditStatusVO } from '@/domain/payment'

/**
 * Full credit details
 */
export interface CreditDTO {
  id: string
  userId: string
  amountKobo: number
  amountFormatted: string
  source: CreditSourceVO
  status: CreditStatusVO
  expiresAt: Date | null
  purchasedAt: Date
  activatedAt: Date | null
  consumedAt: Date | null
  expiredAt: Date | null
  packageId: string | null
  isActive: boolean
  isExpired: boolean
  isUsed: boolean
  isPending: boolean
  daysUntilExpiry: number | null
}

/**
 * Summary for list views
 */
export interface CreditSummaryDTO {
  id: string
  amountKobo: number
  amountFormatted: string
  source: string
  status: string
  expiresAt: Date | null
  purchasedAt: Date
  daysUntilExpiry: number | null
}

/**
 * Credit balance summary
 */
export interface CreditBalanceDTO {
  totalKobo: number
  totalFormatted: string
  activeCredits: number
  expiringSoon: number
  expiredCredits: number
}

