/**
 * Credit Package DTOs
 *
 * Data Transfer Objects for credit packages.
 */

/**
 * Full credit package details
 */
export interface CreditPackageDTO {
  id: string
  name: string
  credits: number
  priceKobo: number
  priceFormatted: string
  effectivePriceKobo: number
  effectivePriceFormatted: string
  features: string[]
  isActive: boolean
  bulkDiscountPercentage: number
  promotionalPriceKobo: number | null
  promotionalPriceFormatted: string | null
  promotionalExpiresAt: Date | null
  hasPromotion: boolean
  createdAt: string
  updatedAt: string
}

/**
 * Summary for list views
 */
export interface CreditPackageSummaryDTO {
  id: string
  name: string
  credits: number
  priceKobo: number
  priceFormatted: string
  effectivePriceKobo: number
  effectivePriceFormatted: string
  isActive: boolean
  hasPromotion: boolean
}

