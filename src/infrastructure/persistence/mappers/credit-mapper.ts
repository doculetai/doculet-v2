/**
 * Credit Mapper
 *
 * Converts between Credit domain aggregate and persistence data.
 */

import { Credit } from '@/domain/payment/aggregates/credit'
import { CreditId } from '@/domain/payment/value-objects/credit-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { CreditSourceVO } from '@/domain/payment/value-objects/credit-source'
import { CreditStatusVO } from '@/domain/payment/value-objects/credit-status'
import { CreditPackageId } from '@/domain/payment/value-objects/credit-package-id'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'

/**
 * Credit persistence data structure (matches database schema)
 */
export interface CreditPersistenceData {
  id: string // TEXT (composite: userId-timestamp-sequence)
  user_id: string // UUID
  amount_kobo: number // BIGINT
  source: string // TEXT ('purchase', 'subscription', 'referral', 'bonus')
  status: string // TEXT ('pending', 'active', 'expired', 'used')
  expires_at?: string | null // TIMESTAMPTZ
  purchased_at: string // TIMESTAMPTZ
  activated_at?: string | null // TIMESTAMPTZ
  consumed_at?: string | null // TIMESTAMPTZ
  expired_at?: string | null // TIMESTAMPTZ
  package_id?: string | null // UUID
  version: number // INTEGER
  created_at: string // TIMESTAMPTZ
  updated_at: string // TIMESTAMPTZ
  created_by?: string | null
  updated_by?: string | null
}

/**
 * Credit Mapper
 */
export class CreditMapper {
  /**
   * Convert persistence data to domain aggregate
   */
  static toDomain(data: CreditPersistenceData): Credit | null {
    try {
      // 1. Create value objects
      const idResult = CreditId.create(data.id)
      if (!Result.isOk(idResult)) {
        return null
      }
      const id = idResult.value

      const userIdResult = UserId.create(data.user_id)
      if (!Result.isOk(userIdResult)) {
        return null
      }
      const userId = userIdResult.value

      const amountResult = CreditAmount.create(data.amount_kobo)
      if (!Result.isOk(amountResult)) {
        return null
      }
      const amount = amountResult.value

      const sourceResult = CreditSourceVO.create(data.source)
      if (!Result.isOk(sourceResult)) {
        return null
      }
      const source = sourceResult.value

      const statusResult = CreditStatusVO.create(data.status)
      if (!Result.isOk(statusResult)) {
        return null
      }
      const status = statusResult.value

      let packageId: CreditPackageId | undefined
      if (data.package_id) {
        const packageIdResult = CreditPackageId.create(data.package_id)
        if (Result.isOk(packageIdResult)) {
          packageId = packageIdResult.value
        }
      }

      // 2. Create audit info
      const auditInfo: AuditInfo = {
        createdAt: new Date(data.created_at),
        createdBy: data.created_by || undefined,
        updatedAt: new Date(data.updated_at),
        updatedBy: data.updated_by || undefined,
      }

      // 3. Reconstitute credit
      return Credit.reconstitute({
        id,
        userId,
        amount,
        source,
        status,
        expiresAt: data.expires_at ? new Date(data.expires_at) : undefined,
        purchasedAt: new Date(data.purchased_at),
        activatedAt: data.activated_at ? new Date(data.activated_at) : undefined,
        consumedAt: data.consumed_at ? new Date(data.consumed_at) : undefined,
        expiredAt: data.expired_at ? new Date(data.expired_at) : undefined,
        packageId,
        auditInfo,
        version: data.version,
      })
    } catch (error) {
      console.error('Error mapping credit to domain:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to persistence data
   */
  static toPersistence(credit: Credit): CreditPersistenceData {
    return {
      id: credit.id.value,
      user_id: credit.userId.value,
      amount_kobo: credit.amount.kobo,
      source: credit.source.value,
      status: credit.status.value,
      expires_at: credit.expiresAt?.toISOString() || null,
      purchased_at: credit.purchasedAt.toISOString(),
      activated_at: credit.activatedAt?.toISOString() || null,
      consumed_at: credit.consumedAt?.toISOString() || null,
      expired_at: credit.expiredAt?.toISOString() || null,
      package_id: credit.packageId?.value || null,
      version: credit.version,
      created_at: credit.auditInfo.createdAt.toISOString(),
      updated_at: credit.auditInfo.updatedAt.toISOString(),
      created_by: credit.auditInfo.createdBy || null,
      updated_by: credit.auditInfo.updatedBy || null,
    }
  }
}

