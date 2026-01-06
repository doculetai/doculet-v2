/**
 * Wallet Mapper
 *
 * Maps between Wallet aggregate and Supabase wallets/credit_reservations tables.
 * Handles the complexity of nested CreditBalance, FreeVerificationQuota, and CreditReservation entities.
 */

import { Wallet, WalletStatus } from '@/domain/payment/aggregates/wallet'
import { WalletId } from '@/domain/payment/value-objects/wallet-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { CreditBalance } from '@/domain/payment/value-objects/credit-balance'
import { FreeVerificationQuota } from '@/domain/payment/entities/free-verification-quota'
import {
  CreditReservation,
  CreditReservationOperationType,
} from '@/domain/payment/entities/credit-reservation'
import { Result } from '@/domain/shared/types'

// ============================================================================
// Persistence Data Interfaces
// ============================================================================

/**
 * Database row structure for wallets table
 */
export interface WalletPersistenceData {
  id: string
  user_id: string

  // Balance (in kobo)
  total_balance_kobo: number
  reserved_balance_kobo: number
  available_balance_kobo: number // Computed column in DB, but included for reads

  // Status
  status: string
  frozen_reason: string | null
  frozen_at: string | null
  frozen_by: string | null

  // Free verification quota
  free_verifications_used: number
  free_verifications_max: number
  quota_period_start: string
  quota_period_end: string

  // Aggregate metadata
  version: number
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

/**
 * Database row structure for credit_reservations table
 */
export interface CreditReservationPersistenceData {
  id: string
  wallet_id: string

  // Reservation details
  amount_kobo: number
  reason: string
  operation_type: string

  // Reference
  reference_id: string | null

  // Status
  status: string
  completed_at: string | null
  cancelled_at: string | null
  cancellation_reason: string | null

  // Expiration
  expires_at: string

  created_at: string
}

// ============================================================================
// Wallet Mapper
// ============================================================================

export class WalletMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(
    row: WalletPersistenceData,
    reservationRows?: CreditReservationPersistenceData[]
  ): Wallet | null {
    try {
      // Parse wallet ID - use fromTrusted since data comes from database
      const walletId = WalletId.fromTrusted(row.id)

      // Parse user ID
      const userId = UserId.fromTrusted(row.user_id)

      // Reconstruct CreditBalance
      // Note: We use total and reserved from DB, available is computed
      const totalResult = CreditAmount.create(row.total_balance_kobo)
      const reservedResult = CreditAmount.create(row.reserved_balance_kobo)

      if (!Result.isOk(totalResult) || !Result.isOk(reservedResult)) {
        console.error('Failed to parse credit amounts')
        return null
      }

      // Calculate available from total - reserved (matches DB computed column)
      const availableResult = totalResult.value.subtract(reservedResult.value)
      if (!Result.isOk(availableResult)) {
        console.error('Failed to calculate available balance')
        return null
      }

      // For CreditBalance, we need lifetime values which aren't stored separately
      // We'll use total as lifetimeEarned and 0 as lifetimeSpent for now
      // This is a simplification - in a production system you'd track these separately
      const balanceResult = CreditBalance.create({
        available: availableResult.value,
        reserved: reservedResult.value,
        lifetimeEarned: totalResult.value,
        lifetimeSpent: CreditAmount.zero(),
      })

      if (!Result.isOk(balanceResult)) {
        console.error('Failed to create CreditBalance:', balanceResult.error.message)
        return null
      }

      // Reconstruct FreeVerificationQuota
      const freeVerificationQuota = FreeVerificationQuota.reconstitute({
        id: row.id, // Use wallet ID as quota ID (they're 1:1)
        usedCount: row.free_verifications_used,
        periodStart: new Date(row.quota_period_start),
        periodEnd: new Date(row.quota_period_end),
        maxAllowed: row.free_verifications_max,
      })

      // Reconstruct CreditReservations
      const reservations: CreditReservation[] = []
      if (reservationRows) {
        for (const resRow of reservationRows) {
          // Only include active reservations
          if (resRow.status !== 'active') continue

          const amountResult = CreditAmount.create(resRow.amount_kobo)
          if (!Result.isOk(amountResult)) continue

          const reservation = CreditReservation.reconstitute({
            id: resRow.id,
            reservationId: resRow.id, // Use DB id as reservation ID
            amount: amountResult.value,
            reason: resRow.reason,
            operationType: resRow.operation_type as CreditReservationOperationType,
            referenceId: resRow.reference_id ?? undefined,
            createdAt: new Date(resRow.created_at),
            expiresAt: new Date(resRow.expires_at),
          })

          reservations.push(reservation)
        }
      }

      // Reconstitute the wallet aggregate
      const wallet = Wallet.reconstitute({
        id: walletId,
        userId,
        balance: balanceResult.value,
        status: row.status as WalletStatus,
        freeVerificationQuota,
        reservations,
        frozenReason: row.frozen_reason ?? undefined,
        frozenAt: row.frozen_at ? new Date(row.frozen_at) : undefined,
        auditInfo: {
          createdAt: new Date(row.created_at),
          createdBy: row.created_by ?? undefined,
          updatedAt: new Date(row.updated_at),
          updatedBy: row.updated_by ?? undefined,
        },
        version: row.version,
      })

      return wallet
    } catch (error) {
      console.error('Failed to reconstitute Wallet:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to database row for insert
   * Omits auto-generated fields (created_at, updated_at, available_balance_kobo)
   */
  static toInsert(
    wallet: Wallet
  ): Omit<WalletPersistenceData, 'created_at' | 'updated_at' | 'available_balance_kobo'> {
    return {
      id: wallet.id.value,
      user_id: wallet.userId.value,
      total_balance_kobo: wallet.totalBalance.kobo,
      reserved_balance_kobo: wallet.reservedBalance.kobo,
      status: wallet.status,
      frozen_reason: wallet.frozenReason ?? null,
      frozen_at: wallet.frozenAt?.toISOString() ?? null,
      frozen_by: null, // Set separately if needed
      free_verifications_used: wallet.freeVerificationQuota.usedCount,
      free_verifications_max: wallet.freeVerificationQuota.maxAllowed,
      quota_period_start: wallet.freeVerificationQuota.periodStart.toISOString(),
      quota_period_end: wallet.freeVerificationQuota.periodEnd.toISOString(),
      version: wallet.version,
      created_by: wallet.auditInfo.createdBy ?? null,
      updated_by: wallet.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert domain aggregate to partial database row for update
   * Only includes fields that can be updated
   */
  static toUpdate(wallet: Wallet): Partial<WalletPersistenceData> {
    return {
      total_balance_kobo: wallet.totalBalance.kobo,
      reserved_balance_kobo: wallet.reservedBalance.kobo,
      status: wallet.status,
      frozen_reason: wallet.frozenReason ?? null,
      frozen_at: wallet.frozenAt?.toISOString() ?? null,
      free_verifications_used: wallet.freeVerificationQuota.usedCount,
      free_verifications_max: wallet.freeVerificationQuota.maxAllowed,
      quota_period_start: wallet.freeVerificationQuota.periodStart.toISOString(),
      quota_period_end: wallet.freeVerificationQuota.periodEnd.toISOString(),
      version: wallet.version + 1,
      updated_at: new Date().toISOString(),
      updated_by: wallet.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert a CreditReservation to database row for insert
   */
  static reservationToInsert(
    walletId: string,
    reservation: CreditReservation
  ): Omit<CreditReservationPersistenceData, 'completed_at' | 'cancelled_at' | 'cancellation_reason'> {
    return {
      id: reservation.reservationId,
      wallet_id: walletId,
      amount_kobo: reservation.amount.kobo,
      reason: reservation.reason,
      operation_type: reservation.operationType,
      reference_id: reservation.referenceId ?? null,
      status: 'active',
      expires_at: reservation.expiresAt.toISOString(),
      created_at: reservation.createdAt.toISOString(),
    }
  }

  /**
   * Convert reservation status update
   */
  static reservationToComplete(
    _transactionId: string
  ): Partial<CreditReservationPersistenceData> {
    return {
      status: 'completed',
      completed_at: new Date().toISOString(),
    }
  }

  /**
   * Convert reservation cancellation update
   */
  static reservationToCancel(
    reason: string
  ): Partial<CreditReservationPersistenceData> {
    return {
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      cancellation_reason: reason,
    }
  }

  /**
   * Convert reservation expiration update
   */
  static reservationToExpire(): Partial<CreditReservationPersistenceData> {
    return {
      status: 'expired',
      cancelled_at: new Date().toISOString(),
      cancellation_reason: 'Reservation expired',
    }
  }
}
