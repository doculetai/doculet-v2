/**
 * Credit Mapper
 *
 * Maps Credit aggregate to CreditDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { Credit } from '@/domain/payment/aggregates/credit'
import type { CreditDTO, CreditSummaryDTO } from '../dto'

/**
 * Maps Credit aggregate to full CreditDTO
 */
export class CreditMapper extends BaseMapper<Credit, CreditDTO> {
  toDto(credit: Credit): CreditDTO {
    const amount = credit.amount
    const expiresAt = credit.expiresAt
    const now = new Date()

    // Calculate days until expiry
    let daysUntilExpiry: number | null = null
    if (expiresAt) {
      const diffMs = expiresAt.getTime() - now.getTime()
      daysUntilExpiry = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))
    }

    return {
      id: credit.id.value,
      userId: credit.userId.value,
      amountKobo: amount.kobo,
      amountFormatted: amount.formattedNaira,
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
}

/**
 * Maps Credit aggregate to summary DTO for list views
 */
export class CreditSummaryMapper extends BaseMapper<Credit, CreditSummaryDTO> {
  toDto(credit: Credit): CreditSummaryDTO {
    const amount = credit.amount
    const expiresAt = credit.expiresAt
    const now = new Date()

    // Calculate days until expiry
    let daysUntilExpiry: number | null = null
    if (expiresAt) {
      const diffMs = expiresAt.getTime() - now.getTime()
      daysUntilExpiry = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))
    }

    return {
      id: credit.id.value,
      amountKobo: amount.kobo,
      amountFormatted: amount.formattedNaira,
      source: credit.source.value,
      status: credit.status.value,
      expiresAt: expiresAt ?? null,
      purchasedAt: credit.purchasedAt,
      daysUntilExpiry,
    }
  }
}

/**
 * Singleton instances for convenience
 */
export const creditMapper = new CreditMapper()
export const creditSummaryMapper = new CreditSummaryMapper()
