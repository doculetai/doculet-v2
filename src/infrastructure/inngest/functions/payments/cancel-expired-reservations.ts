/**
 * Cancel Expired Credit Reservations Function
 *
 * Scheduled function that runs every 15 minutes to:
 * - Find wallets with expired credit reservations
 * - Cancel each expired reservation
 * - Release reserved credits back to wallets
 * - Log the cleanup for audit
 *
 * Uses Inngest cron for reliable scheduling.
 */

import { inngest } from '../../client'
import { WalletSupabaseRepository } from '@/infrastructure/persistence/supabase/wallet-repository'
import { createAdminClient } from '@/infrastructure/persistence/supabase'
import { Result } from '@/domain/shared/types'
import type { Wallet } from '@/domain/payment/aggregates/wallet'

interface ProcessedWalletResult {
  walletId: string
  userId: string
  cancelled: number
  amountReleasedKobo: number
  errors: number
}

export const cancelExpiredReservations = inngest.createFunction(
  {
    id: 'cancel-expired-reservations',
    name: 'Cancel Expired Credit Reservations',
    retries: 3,
  },
  { cron: '*/15 * * * *' }, // Run every 15 minutes
  async ({ step }) => {
    const startTime = new Date()
    console.warn('[Inngest] Starting expired reservations cleanup', {
      startedAt: startTime.toISOString(),
    })

    // Initialize repository with admin client (bypass RLS for cron job)
    const supabase = await createAdminClient()
    const walletRepository = new WalletSupabaseRepository(supabase)

    // Step 1: Find all wallets with expired reservations
    const walletsWithExpired = await step.run('find-wallets-with-expired-reservations', async () => {
      const wallets = await walletRepository.findWithExpiredReservations()
      console.warn('[Inngest] Found wallets with expired reservations', {
        walletCount: wallets.length,
        totalReservations: wallets.reduce(
          (sum, w) => sum + w.reservations.filter((r) => r.isExpired()).length,
          0
        ),
      })

      // Serialize wallet data for step storage
      return wallets.map((w) => ({
        walletId: w.id.value,
        userId: w.userId.value,
        expiredReservations: w.reservations
          .filter((r) => r.isExpired())
          .map((r) => ({
            reservationId: r.reservationId,
            amountKobo: r.amount.kobo,
            operationType: r.operationType,
            createdAt: r.createdAt.toISOString(),
            expiresAt: r.expiresAt.toISOString(),
          })),
      }))
    })

    if (walletsWithExpired.length === 0) {
      console.warn('[Inngest] No expired reservations found')
      return {
        success: true,
        processed: 0,
        cancelled: 0,
        totalAmountReleasedKobo: 0,
        errors: 0,
        completedAt: new Date().toISOString(),
      }
    }

    // Step 2: Process each wallet's expired reservations
    const results = {
      cancelled: 0,
      totalAmountReleasedKobo: 0,
      errors: 0,
      walletsCleaned: 0,
    }

    for (const walletData of walletsWithExpired) {
      const walletResult = await step.run(
        `process-wallet-${walletData.walletId}`,
        async (): Promise<ProcessedWalletResult> => {
          console.warn('[Inngest] Processing wallet expired reservations', {
            walletId: walletData.walletId,
            userId: walletData.userId,
            reservationCount: walletData.expiredReservations.length,
          })

          // Load fresh wallet from repository
          const { WalletId } = await import('@/domain/payment/value-objects/wallet-id')
          const walletIdResult = WalletId.create(walletData.walletId)
          if (!Result.isOk(walletIdResult)) {
            console.error('[Inngest] Invalid wallet ID', { walletId: walletData.walletId })
            return {
              walletId: walletData.walletId,
              userId: walletData.userId,
              cancelled: 0,
              amountReleasedKobo: 0,
              errors: walletData.expiredReservations.length,
            }
          }

          const loadResult = await walletRepository.findById(walletIdResult.value)
          if (!Result.isOk(loadResult)) {
            console.error('[Inngest] Wallet not found', { walletId: walletData.walletId })
            return {
              walletId: walletData.walletId,
              userId: walletData.userId,
              cancelled: 0,
              amountReleasedKobo: 0,
              errors: walletData.expiredReservations.length,
            }
          }

          const wallet: Wallet = loadResult.value
          let walletCancelled = 0
          let walletAmountReleased = 0
          let walletErrors = 0

          // Process each expired reservation
          for (const reservation of walletData.expiredReservations) {
            try {
              const cancelResult = wallet.cancelReservation(
                reservation.reservationId,
                'expired'
              )

              if (Result.isOk(cancelResult)) {
                walletCancelled++
                walletAmountReleased += reservation.amountKobo

                console.warn('[Inngest] Cancelled expired reservation', {
                  reservationId: reservation.reservationId,
                  walletId: walletData.walletId,
                  amountKobo: reservation.amountKobo,
                  operationType: reservation.operationType,
                  expiredAt: reservation.expiresAt,
                })
              } else {
                walletErrors++
                console.warn('[Inngest] Failed to cancel reservation', {
                  reservationId: reservation.reservationId,
                  error: cancelResult.error.message,
                })
              }
            } catch (error) {
              walletErrors++
              console.error('[Inngest] Error cancelling reservation', {
                reservationId: reservation.reservationId,
                walletId: walletData.walletId,
                error: error instanceof Error ? error.message : 'Unknown error',
              })
            }
          }

          // Save wallet if any reservations were cancelled
          if (walletCancelled > 0) {
            const updateResult = await walletRepository.update(wallet)
            if (!Result.isOk(updateResult)) {
              console.error('[Inngest] Failed to save wallet after cancellations', {
                walletId: walletData.walletId,
                error: updateResult.error.message,
              })
              // Return errors equal to what we thought we cancelled
              return {
                walletId: walletData.walletId,
                userId: walletData.userId,
                cancelled: 0,
                amountReleasedKobo: 0,
                errors: walletCancelled + walletErrors,
              }
            }
          }

          return {
            walletId: walletData.walletId,
            userId: walletData.userId,
            cancelled: walletCancelled,
            amountReleasedKobo: walletAmountReleased,
            errors: walletErrors,
          }
        }
      )

      // Accumulate results
      results.cancelled += walletResult.cancelled
      results.totalAmountReleasedKobo += walletResult.amountReleasedKobo
      results.errors += walletResult.errors

      if (walletResult.cancelled > 0) {
        results.walletsCleaned++
      }
    }

    // Step 3: Log cleanup summary and emit audit event
    await step.run('log-cleanup-summary', async () => {
      const duration = Date.now() - startTime.getTime()

      console.warn('[Inngest] Expired reservations cleanup completed', {
        ...results,
        durationMs: duration,
        completedAt: new Date().toISOString(),
      })

      // Log to audit table for compliance tracking
      try {
        const { data: _auditData, error: auditError } = await supabase
          .from('audit_logs')
          .insert({
            action: 'credit_reservations_cleanup',
            actor_id: 'system',
            actor_type: 'system',
            resource_type: 'wallet',
            resource_id: null,
            metadata: {
              walletsProcessed: walletsWithExpired.length,
              walletsCleaned: results.walletsCleaned,
              reservationsCancelled: results.cancelled,
              totalAmountReleasedKobo: results.totalAmountReleasedKobo,
              errors: results.errors,
              durationMs: duration,
            },
            created_at: new Date().toISOString(),
          })

        if (auditError) {
          // Non-fatal error - log but don't fail
          console.warn('[Inngest] Failed to write audit log', {
            error: auditError.message,
          })
        }
      } catch {
        // Audit log table might not exist - non-fatal
        console.warn('[Inngest] Audit logging skipped - table may not exist')
      }

      return { logged: true }
    })

    // Emit metrics event for monitoring
    await step.sendEvent('emit-cleanup-metrics', {
      name: 'doculet/wallet.reservations_cleaned',
      data: {
        eventId: `cleanup_${startTime.getTime()}`,
        walletsProcessed: walletsWithExpired.length,
        walletsCleaned: results.walletsCleaned,
        reservationsCancelled: results.cancelled,
        totalAmountReleasedKobo: results.totalAmountReleasedKobo,
        errors: results.errors,
        durationMs: Date.now() - startTime.getTime(),
        occurredAt: new Date().toISOString(),
      },
    })

    return {
      success: true,
      processed: walletsWithExpired.reduce(
        (sum, w) => sum + w.expiredReservations.length,
        0
      ),
      ...results,
      completedAt: new Date().toISOString(),
    }
  }
)
