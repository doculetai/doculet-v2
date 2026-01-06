/**
 * Credit Mappers
 *
 * Maps domain Credit aggregates to DTOs.
 */

import type { Credit } from '@/domain/payment/aggregates/credit'
import type { CreditDTO, CreditSummaryDTO } from '../dto'

/**
 * Map Credit aggregate to full DTO
 */
export function mapCreditToDTO(credit: Credit): CreditDTO {
  const expiresAt = credit.expiresAt
  const now = new Date()
  const daysUntilExpiry = expiresAt
    ? Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null

  return {
    id: credit.id.value,
    userId: credit.userId.value,
    amountKobo: credit.amount.kobo,
    amountFormatted: credit.amount.formattedNaira,
    source: credit.source,
    status: credit.status,
    expiresAt: expiresAt ?? null,
    purchasedAt: credit.purchasedAt,
    activatedAt: credit.activatedAt ?? null,
    consumedAt: credit.consumedAt ?? null,
    expiredAt: credit.expiredAt ?? null,
    packageId: credit.packageId?.value ?? null,
    isActive: credit.status.value === 'active',
    isExpired: credit.isExpired(),
    isUsed: credit.status.value === 'used',
    isPending: credit.status.value === 'pending',
    daysUntilExpiry,
  }
}

/**
 * Map Credit aggregate to summary DTO
 */
export function mapCreditToSummaryDTO(credit: Credit): CreditSummaryDTO {
  const expiresAt = credit.expiresAt
  const now = new Date()
  const daysUntilExpiry = expiresAt
    ? Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null

  return {
    id: credit.id.value,
    amountKobo: credit.amount.kobo,
    amountFormatted: credit.amount.formattedNaira,
    source: credit.source.value,
    status: credit.status.value,
    expiresAt: expiresAt ?? null,
    purchasedAt: credit.purchasedAt,
    daysUntilExpiry,
  }
}

