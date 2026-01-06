/**
 * Wallet Mappers
 *
 * Maps domain entities to DTOs for the Wallet aggregate.
 */

import type { Wallet } from '@/domain/payment/aggregates/wallet'
import type { CreditReservation } from '@/domain/payment/entities/credit-reservation'
import type { FreeVerificationQuota } from '@/domain/payment/entities/free-verification-quota'
import type { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import type { CreditBalance } from '@/domain/payment/value-objects/credit-balance'
import type {
  WalletDTO,
  WalletSummaryDTO,
  CreditAmountDTO,
  FreeVerificationQuotaDTO,
  CreditReservationDTO,
} from '../dto/wallet-dto'

/**
 * Map Wallet aggregate to full WalletDTO
 */
export function mapWalletToDTO(wallet: Wallet): WalletDTO {
  return {
    id: wallet.id.value,
    userId: wallet.userId.value,
    status: wallet.status,
    balance: mapCreditBalanceToDTO(wallet.balance),
    freeVerificationQuota: mapFreeQuotaToDTO(wallet.freeVerificationQuota),
    reservationCount: wallet.reservations.length,
    activeReservationCount: wallet.reservations.filter(r => !r.isExpired()).length,
    frozenReason: wallet.frozenReason ?? null,
    frozenAt: wallet.frozenAt?.toISOString() ?? null,
    isActive: wallet.isActive,
    isFrozen: wallet.isFrozen,
    createdAt: wallet.auditInfo.createdAt.toISOString(),
    updatedAt: wallet.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map Wallet to summary DTO for list views
 */
export function mapWalletToSummary(wallet: Wallet): WalletSummaryDTO {
  return {
    id: wallet.id.value,
    userId: wallet.userId.value,
    status: wallet.status,
    availableBalanceKobo: wallet.balance.available.kobo,
    availableBalanceFormatted: formatKobo(wallet.balance.available.kobo),
    reservedBalanceKobo: wallet.getTotalReservedKobo(),
    freeVerificationsRemaining: wallet.freeVerificationQuota.remaining,
    isActive: wallet.isActive,
    createdAt: wallet.auditInfo.createdAt.toISOString(),
  }
}

/**
 * Map CreditBalance to balance object in WalletDTO
 */
export function mapCreditBalanceToDTO(balance: CreditBalance): WalletDTO['balance'] {
  return {
    available: mapCreditAmountToDTO(balance.available),
    reserved: mapCreditAmountToDTO(balance.reserved),
    total: mapCreditAmountToDTO(balance.total),
    lifetimeEarned: mapCreditAmountToDTO(balance.lifetimeEarned),
    lifetimeSpent: mapCreditAmountToDTO(balance.lifetimeSpent),
  }
}

/**
 * Map CreditAmount to CreditAmountDTO
 */
export function mapCreditAmountToDTO(amount: CreditAmount): CreditAmountDTO {
  return {
    kobo: amount.kobo,
    naira: amount.naira,
    credits: amount.credits,
    formatted: amount.formattedCredits,
  }
}

/**
 * Map FreeVerificationQuota to FreeVerificationQuotaDTO
 */
export function mapFreeQuotaToDTO(quota: FreeVerificationQuota): FreeVerificationQuotaDTO {
  return {
    usedCount: quota.usedCount,
    remaining: quota.remaining,
    maxAllowed: quota.maxAllowed,
    periodStart: quota.periodStart.toISOString(),
    periodEnd: quota.periodEnd.toISOString(),
    isExhausted: quota.isExhausted,
    isExpired: quota.isExpired(),
    daysRemaining: quota.getDaysRemaining(),
  }
}

/**
 * Map CreditReservation to CreditReservationDTO
 */
export function mapReservationToDTO(reservation: CreditReservation): CreditReservationDTO {
  return {
    reservationId: reservation.reservationId,
    amountKobo: reservation.amount.kobo,
    amountFormatted: reservation.amount.formattedCredits,
    reason: reservation.reason,
    operationType: reservation.operationType,
    referenceId: reservation.referenceId ?? null,
    createdAt: reservation.createdAt.toISOString(),
    expiresAt: reservation.expiresAt.toISOString(),
    isExpired: reservation.isExpired(),
    remainingMinutes: reservation.getRemainingTimeMinutes(),
  }
}

/**
 * Batch mapping helpers
 */
export function mapWalletsToSummaries(wallets: Wallet[]): WalletSummaryDTO[] {
  return wallets.map(mapWalletToSummary)
}

export function mapReservationsToDTO(reservations: readonly CreditReservation[]): CreditReservationDTO[] {
  return reservations.map(mapReservationToDTO)
}

// Aliases for consistency with query files
export const mapWalletToSummaryDTO = mapWalletToSummary
export const mapCreditReservationToDTO = mapReservationToDTO
export const mapFreeVerificationQuotaToDTO = mapFreeQuotaToDTO

/**
 * Format kobo amount as currency string
 */
function formatKobo(kobo: number): string {
  const naira = kobo / 100
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
  }).format(naira)
}
