/**
 * Credit Package Mappers
 *
 * Maps domain CreditPackage aggregates to DTOs.
 */

import type { CreditPackage } from '@/domain/payment/aggregates/credit-package'
import type { CreditPackageDTO, CreditPackageSummaryDTO } from '../dto'

/**
 * Map CreditPackage aggregate to full DTO
 */
export function mapCreditPackageToDTO(package_: CreditPackage): CreditPackageDTO {
  const effectivePriceKobo = package_.getEffectivePriceKobo()
  const promotionalPriceKobo = package_.promotionalPriceKobo

  return {
    id: package_.id.value,
    name: package_.name,
    credits: package_.credits,
    priceKobo: package_.priceKobo,
    priceFormatted: `₦${(package_.priceKobo / 100).toLocaleString()}`,
    effectivePriceKobo,
    effectivePriceFormatted: `₦${(effectivePriceKobo / 100).toLocaleString()}`,
    features: [...package_.features],
    isActive: package_.isActive,
    bulkDiscountPercentage: package_.bulkDiscountPercentage,
    promotionalPriceKobo: promotionalPriceKobo ?? null,
    promotionalPriceFormatted: promotionalPriceKobo
      ? `₦${(promotionalPriceKobo / 100).toLocaleString()}`
      : null,
    promotionalExpiresAt: package_.promotionalExpiresAt ?? null,
    hasPromotion: package_.hasActivePromotion(),
    createdAt: package_.auditInfo.createdAt.toISOString(),
    updatedAt: package_.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map CreditPackage aggregate to summary DTO
 */
export function mapCreditPackageToSummaryDTO(package_: CreditPackage): CreditPackageSummaryDTO {
  const effectivePriceKobo = package_.getEffectivePriceKobo()

  return {
    id: package_.id.value,
    name: package_.name,
    credits: package_.credits,
    priceKobo: package_.priceKobo,
    priceFormatted: `₦${(package_.priceKobo / 100).toLocaleString()}`,
    effectivePriceKobo,
    effectivePriceFormatted: `₦${(effectivePriceKobo / 100).toLocaleString()}`,
    isActive: package_.isActive,
    hasPromotion: package_.hasActivePromotion(),
  }
}

