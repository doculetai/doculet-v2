/**
 * Credit Package Mapper
 *
 * Converts between CreditPackage domain aggregate and persistence data.
 */

import { CreditPackage } from '@/domain/payment/aggregates/credit-package'
import { CreditPackageId } from '@/domain/payment/value-objects/credit-package-id'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'

/**
 * Credit Package persistence data structure (matches database schema)
 */
export interface CreditPackagePersistenceData {
  id: string // UUID
  name: string // TEXT
  credits: number // INTEGER
  price_kobo: number // BIGINT
  features: string[] // TEXT[]
  is_active: boolean // BOOLEAN
  bulk_discount_percentage: number // INTEGER (0-100)
  promotional_price_kobo?: number | null // BIGINT
  promotional_expires_at?: string | null // TIMESTAMPTZ
  version: number // INTEGER
  created_at: string // TIMESTAMPTZ
  updated_at: string // TIMESTAMPTZ
  created_by?: string | null
  updated_by?: string | null
}

/**
 * Credit Package Mapper
 */
export class CreditPackageMapper {
  /**
   * Convert persistence data to domain aggregate
   */
  static toDomain(data: CreditPackagePersistenceData): CreditPackage | null {
    try {
      // 1. Create value objects
      const idResult = CreditPackageId.create(data.id)
      if (!Result.isOk(idResult)) {
        return null
      }
      const id = idResult.value

      // 2. Create audit info
      const auditInfo: AuditInfo = {
        createdAt: new Date(data.created_at),
        createdBy: data.created_by || undefined,
        updatedAt: new Date(data.updated_at),
        updatedBy: data.updated_by || undefined,
      }

      // 3. Reconstitute credit package
      return CreditPackage.reconstitute({
        id,
        name: data.name,
        credits: data.credits,
        priceKobo: data.price_kobo,
        features: data.features,
        isActive: data.is_active,
        bulkDiscountPercentage: data.bulk_discount_percentage,
        promotionalPriceKobo: data.promotional_price_kobo || undefined,
        promotionalExpiresAt: data.promotional_expires_at
          ? new Date(data.promotional_expires_at)
          : undefined,
        auditInfo,
        version: data.version,
      })
    } catch (error) {
      console.error('Error mapping credit package to domain:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to persistence data
   */
  static toPersistence(creditPackage: CreditPackage): CreditPackagePersistenceData {
    return {
      id: creditPackage.id.value,
      name: creditPackage.name,
      credits: creditPackage.credits,
      price_kobo: creditPackage.priceKobo,
      features: creditPackage.features,
      is_active: creditPackage.isActive,
      bulk_discount_percentage: creditPackage.bulkDiscountPercentage,
      promotional_price_kobo: creditPackage.promotionalPriceKobo || null,
      promotional_expires_at: creditPackage.promotionalExpiresAt?.toISOString() || null,
      version: creditPackage.version,
      created_at: creditPackage.auditInfo.createdAt.toISOString(),
      updated_at: creditPackage.auditInfo.updatedAt.toISOString(),
      created_by: creditPackage.auditInfo.createdBy || null,
      updated_by: creditPackage.auditInfo.updatedBy || null,
    }
  }
}

