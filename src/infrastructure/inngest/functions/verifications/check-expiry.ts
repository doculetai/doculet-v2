/**
 * Verification Expiry Check Function
 *
 * Scheduled function that runs daily to:
 * 1. Find verifications expiring soon (30, 14, 7, 1 days)
 * 2. Emit verification.expiring events to trigger reminder notifications
 * 3. Mark expired verifications as expired using ExpireVerificationCommand
 *
 * Uses Inngest cron for reliable scheduling.
 */

import { inngest } from '../../client'
import { VerificationSupabaseRepository } from '@/infrastructure/persistence/supabase/verification-repository'
import { UserSupabaseRepository } from '@/infrastructure/persistence/supabase/user-repository'
import { createAdminClient } from '@/infrastructure/persistence/supabase'
import { Result } from '@/domain/shared/types'

/**
 * Days before expiry to send reminders
 */
const REMINDER_THRESHOLDS = [30, 14, 7, 1] as const

/**
 * Calculate date for a given number of days from now (end of day)
 */
function getDaysFromNow(days: number): Date {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(23, 59, 59, 999)
  return date
}

/**
 * Calculate date for a given number of days from now (start of day)
 */
function getDaysFromNowStart(days: number): Date {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(0, 0, 0, 0)
  return date
}

export const checkVerificationExpiry = inngest.createFunction(
  {
    id: 'check-verification-expiry',
    name: 'Check Verification Expiry',
    retries: 3,
  },
  { cron: '0 6 * * *' }, // Daily at 6 AM
  async ({ step }) => {
    const startTime = new Date()
    console.warn('[Inngest] Starting verification expiry check', {
      startedAt: startTime.toISOString(),
    })

    // Initialize repositories with admin client
    const supabase = await createAdminClient()
    const verificationRepository = new VerificationSupabaseRepository(supabase)
    const userRepository = new UserSupabaseRepository(supabase)

    const results = {
      expiringNotified: 0,
      expired: 0,
      errors: 0,
    }

    // Step 1: Find and notify verifications expiring at each threshold
    for (const daysUntilExpiry of REMINDER_THRESHOLDS) {
      const threshold = await step.run(
        `check-expiring-${daysUntilExpiry}-days`,
        async () => {
          // Calculate date range for this threshold (within the day)
          const targetDateStart = getDaysFromNowStart(daysUntilExpiry)
          const targetDateEnd = getDaysFromNow(daysUntilExpiry)

          console.warn('[Inngest] Checking verifications expiring in days', {
            daysUntilExpiry,
            dateRangeStart: targetDateStart.toISOString(),
            dateRangeEnd: targetDateEnd.toISOString(),
          })

          // Query verifications expiring within this window
          const { data: expiringVerifications, error } = await (supabase as any)
            .from('verifications')
            .select('id, user_id, tier, expires_at, status')
            .gte('expires_at', targetDateStart.toISOString())
            .lte('expires_at', targetDateEnd.toISOString())
            .neq('status', 'expired')
            .neq('status', 'failed')

          if (error) {
            console.error('[Inngest] Error querying expiring verifications', {
              error: error.message,
              daysUntilExpiry,
            })
            return { count: 0, verifications: [] }
          }

          return {
            count: expiringVerifications?.length || 0,
            verifications: ((expiringVerifications || []) as any[]).map((v) => ({
              verificationId: v.id,
              userId: v.user_id,
              documentType: v.tier, // Using tier as proxy for document type
              expiresAt: v.expires_at,
            })),
          }
        }
      )

      // Emit events for each expiring verification
      if (threshold.count > 0 && Array.isArray(threshold.verifications)) {
        await step.run(`notify-expiring-${daysUntilExpiry}-days`, async () => {
          let notified = 0
          const { UserId } = await import('@/domain/shared/value-objects/user-id')

          for (const verification of threshold.verifications as Array<{
            verificationId: string
            userId: string
            documentType: string
            expiresAt: string
          }>) {
            try {
              // Get user info for notification
              const userIdResult = UserId.create(verification.userId)
              if (!Result.isOk(userIdResult)) {
                continue
              }
              const userResult = await userRepository.findById(userIdResult.value as any)

              if (!Result.isOk(userResult)) {
                console.warn('[Inngest] User not found for expiring verification', {
                  verificationId: verification.verificationId,
                  userId: verification.userId,
                })
                continue
              }

              const user = userResult.value

              // Emit event to trigger reminder notification
              await inngest.send({
                name: 'doculet/verification.expiring',
                data: {
                  eventId: `expiring_${verification.verificationId}_${daysUntilExpiry}d`,
                  verificationId: verification.verificationId,
                  userId: verification.userId,
                  userEmail: user.email.value,
                  userName: user.profile?.firstName || 'there',
                  documentType: verification.documentType,
                  expiresAt: verification.expiresAt,
                  daysUntilExpiry,
                  occurredAt: new Date().toISOString(),
                },
              })

              notified++
              console.warn('[Inngest] Emitted verification expiring event', {
                verificationId: verification.verificationId,
                userId: verification.userId,
                daysUntilExpiry,
              })
            } catch (error) {
              console.error('[Inngest] Error emitting expiring event', {
                verificationId: verification.verificationId,
                error: error instanceof Error ? error.message : 'Unknown error',
              })
            }
          }

          return { notified }
        })

        results.expiringNotified += threshold.count
      }
    }

    // Step 2: Find and mark expired verifications
    const expiredResult = await step.run('process-expired-verifications', async () => {
      console.warn('[Inngest] Finding expired verifications')

      const expiredVerifications = await verificationRepository.findExpired(100)

      if (expiredVerifications.length === 0) {
        console.warn('[Inngest] No expired verifications to process')
        return { processed: 0, errors: 0 }
      }

      console.warn('[Inngest] Found expired verifications', {
        count: expiredVerifications.length,
      })

      let processed = 0
      let errors = 0

      for (const verification of expiredVerifications) {
        try {
          // Expire the verification using domain method
          const expireResult = verification.expire('time_expired')

          if (!Result.isOk(expireResult)) {
            console.warn('[Inngest] Failed to expire verification', {
              verificationId: verification.id.value,
              error: expireResult.error.message,
            })
            errors++
            continue
          }

          // Save the updated verification
          await verificationRepository.save(verification)

          // Emit event for the expired verification
          // Note: Document type is retrieved from the documents table, but for now we use tier
          await inngest.send({
            name: 'doculet/verification.expired',
            data: {
              eventId: `expired_${verification.id.value}_${Date.now()}`,
              verificationId: verification.id.value,
              userId: verification.userId.value,
              documentType: verification.tier.value, // Using tier as proxy for document type
              expiredAt: new Date().toISOString(),
              occurredAt: new Date().toISOString(),
            },
          })

          processed++
          console.warn('[Inngest] Marked verification as expired', {
            verificationId: verification.id.value,
            userId: verification.userId.value,
          })
        } catch (error) {
          errors++
          console.error('[Inngest] Error expiring verification', {
            verificationId: verification.id.value,
            error: error instanceof Error ? error.message : 'Unknown error',
          })
        }
      }

      return { processed, errors }
    })

    results.expired = expiredResult.processed
    results.errors += expiredResult.errors

    // Step 3: Log summary and emit metrics
    await step.run('log-summary', async () => {
      const duration = Date.now() - startTime.getTime()

      console.warn('[Inngest] Verification expiry check completed', {
        ...results,
        durationMs: duration,
        completedAt: new Date().toISOString(),
      })

      // Log to audit table
      try {
        const { error: auditError } = await supabase
          .from('audit_logs')
          .insert({
            action: 'verification_expiry_check',
            actor_id: 'system',
            actor_type: 'system',
            resource_type: 'verification',
            resource_id: null,
            metadata: {
              expiringNotified: results.expiringNotified,
              expired: results.expired,
              errors: results.errors,
              durationMs: duration,
            },
            created_at: new Date().toISOString(),
          })

        if (auditError) {
          console.warn('[Inngest] Failed to write audit log', {
            error: auditError.message,
          })
        }
      } catch {
        console.warn('[Inngest] Audit logging skipped - table may not exist')
      }

      return { logged: true }
    })

    // Emit metrics event
    await step.sendEvent('emit-expiry-metrics', {
      name: 'doculet/verification.expiry_check_completed',
      data: {
        eventId: `expiry_check_${startTime.getTime()}`,
        expiringNotified: results.expiringNotified,
        expired: results.expired,
        errors: results.errors,
        durationMs: Date.now() - startTime.getTime(),
        occurredAt: new Date().toISOString(),
      },
    })

    return {
      success: true,
      ...results,
      completedAt: new Date().toISOString(),
    }
  }
)
