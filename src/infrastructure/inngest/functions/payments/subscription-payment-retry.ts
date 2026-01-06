/**
 * Subscription Payment Retry Function
 *
 * Triggered when a subscription payment fails. Implements
 * exponential backoff retry logic for payment processing.
 *
 * Uses Inngest for durability - ensures payment retries happen
 * even if the server restarts.
 */

import { inngest } from '../../client'
import { createPaymentService } from '@/infrastructure/services/paystack/paystack-adapter'
import { SubscriptionSupabaseRepository } from '@/infrastructure/persistence/supabase/subscription-repository'
import { UserSupabaseRepository } from '@/infrastructure/persistence/supabase/user-repository'
import { createAdminClient } from '@/infrastructure/persistence/supabase'
import { createEmailAdapter } from '@/infrastructure/services/email'
import { SupabaseBrandingConfigRepository } from '@/infrastructure/branding'
import { PaymentReference } from '@/domain/payment/value-objects'
import { Money } from '@/domain/shared/value-objects/money'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { SupabaseAdminClient } from '@/infrastructure/persistence/supabase'

/**
 * Get the authorization code for a user from their last successful payment
 */
async function getAuthorizationCode(
  supabase: SupabaseAdminClient,
  userId: string
): Promise<string | null> {
  const { data, error } = await (supabase as any)
    .from('payments')
    .select('authorization_code')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .not('authorization_code', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error || !data) {
    return null
  }

  return (data as any).authorization_code
}

export const subscriptionPaymentRetry = inngest.createFunction(
  {
    id: 'subscription-payment-retry',
    retries: 0, // We handle retries ourselves with step.sleepUntil
  },
  { event: 'doculet/subscription.payment_failed' },
  async ({ event, step }) => {
    const { subscriptionId, userId, planType, amountKobo, attemptNumber, nextRetryAt } = event.data

    // Maximum retry attempts
    const MAX_ATTEMPTS = 4

    // Initialize repositories with admin client
    const supabase = await createAdminClient()
    const subscriptionRepository = new SubscriptionSupabaseRepository(supabase)
    const userRepository = new UserSupabaseRepository(supabase)
    const brandingRepository = new SupabaseBrandingConfigRepository(supabase)
    const emailAdapter = createEmailAdapter(undefined, brandingRepository)

    if (attemptNumber >= MAX_ATTEMPTS) {
      // Max retries reached - cancel subscription and notify user
      await step.run('cancel-subscription', async () => {
        console.warn('[Inngest] Max payment retries reached, cancelling subscription', {
          subscriptionId,
          userId,
          attemptNumber,
        })

        // Load and cancel subscription
        const idResult = SubscriptionId.create(subscriptionId)
        if (!Result.isOk(idResult)) {
          console.error('[Inngest] Invalid subscription ID', { subscriptionId })
          return { cancelled: false }
        }

        const subResult = await subscriptionRepository.findById(idResult.value)
        if (!Result.isOk(subResult)) {
          console.error('[Inngest] Subscription not found', { subscriptionId })
          return { cancelled: false }
        }

        const subscription = subResult.value
        const cancelledBy = UserId.create('system')
        if (!Result.isOk(cancelledBy)) {
          console.error('[Inngest] Failed to create system user ID')
          return { cancelled: false }
        }

        const cancelResult = subscription.cancel('payment_failed', cancelledBy.value)
        if (!Result.isOk(cancelResult)) {
          console.error('[Inngest] Failed to cancel subscription', {
            subscriptionId,
            error: cancelResult.error.message,
          })
          return { cancelled: false }
        }

        const updateResult = await subscriptionRepository.update(subscription)
        if (!Result.isOk(updateResult)) {
          console.error('[Inngest] Failed to save cancelled subscription', {
            subscriptionId,
            error: updateResult.error.message,
          })
          return { cancelled: false }
        }

        console.warn('[Inngest] Subscription cancelled due to payment failures', {
          subscriptionId,
          attemptNumber,
        })

        return { cancelled: true }
      })

      // Get user info for notification
      const userInfo = await step.run('get-user-info', async () => {
        const userIdResult = UserId.create(userId)
        if (!Result.isOk(userIdResult)) {
          return { found: false as const }
        }
        const result = await userRepository.findById(userIdResult.value)
        if (!Result.isOk(result)) {
          return { found: false as const }
        }
        return {
          found: true as const,
          email: result.value.email.value,
          name: result.value.profile?.firstName || 'there',
        }
      })

      // Send subscription cancelled notification
      if (userInfo.found) {
        await step.run('notify-user-subscription-cancelled', async () => {
          if (!emailAdapter.isConfigured()) {
            console.warn('[Inngest] Email service not configured')
            return { notified: false }
          }

          const sendResult = await emailAdapter.sendTemplatedEmail({
            to: userInfo.email,
            templateId: 'subscription_cancelled',
            data: {
              userName: userInfo.name,
              planType: formatPlanType(planType),
              effectiveDate: new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              }),
            },
          })

          if (!sendResult.success) {
            console.error('[Inngest] Failed to send cancellation email', {
              error: sendResult.error,
            })
            return { notified: false }
          }

          console.warn('[Inngest] Subscription cancellation email sent', {
            userId,
            email: userInfo.email,
          })

          return { notified: true }
        })
      }

      return {
        success: false,
        reason: 'max_retries_exceeded',
        subscriptionId,
        finalAttempt: attemptNumber,
      }
    }

    // Wait until the scheduled retry time
    if (nextRetryAt) {
      await step.sleepUntil('wait-for-retry', new Date(nextRetryAt))
    }

    // Load subscription
    const subscriptionData = await step.run('load-subscription', async () => {
      const idResult = SubscriptionId.create(subscriptionId)
      if (!Result.isOk(idResult)) {
        return { found: false as const, error: 'Invalid subscription ID' }
      }

      const subResult = await subscriptionRepository.findById(idResult.value)
      if (!Result.isOk(subResult)) {
        return { found: false as const, error: 'Subscription not found' }
      }

      const subscription = subResult.value
      return {
        found: true as const,
        priceKobo: subscription.priceKobo,
        billingCycle: subscription.billingCycle,
      }
    })

    if (!subscriptionData.found) {
      console.error('[Inngest] Cannot retry payment - subscription not found', { subscriptionId })
      return {
        success: false,
        reason: 'subscription_not_found',
        subscriptionId,
      }
    }

    // Get user info for payment
    const userInfo = await step.run('get-user-for-payment', async () => {
      const userIdResult = UserId.create(userId)
      if (!Result.isOk(userIdResult)) {
        return { found: false as const }
      }
      const result = await userRepository.findById(userIdResult.value)
      if (!Result.isOk(result)) {
        return { found: false as const }
      }
      return {
        found: true as const,
        email: result.value.email.value,
        name: result.value.profile?.firstName || 'there',
      }
    })

    if (!userInfo.found) {
      console.error('[Inngest] Cannot retry payment - user not found', { userId })
      return {
        success: false,
        reason: 'user_not_found',
        subscriptionId,
      }
    }

    // Get authorization code
    const authCode = await step.run('get-auth-code', async () => {
      return await getAuthorizationCode(supabase, userId)
    })

    if (!authCode) {
      console.error('[Inngest] Cannot retry payment - no authorization code', { userId })
      return {
        success: false,
        reason: 'no_authorization_code',
        subscriptionId,
      }
    }

    // Step: Attempt payment
    const paymentResult = await step.run('retry-payment', async () => {
      console.warn('[Inngest] Retrying subscription payment', {
        subscriptionId,
        userId,
        amountKobo,
        attempt: attemptNumber + 1,
      })

      const paymentService = createPaymentService()
      if (!paymentService.isConfigured()) {
        return { success: false as const, error: 'Payment service not configured' }
      }

      const amountResult = Money.fromSmallestUnit(amountKobo, 'NGN')
      if (!Result.isOk(amountResult)) {
        return { success: false as const, error: 'Invalid amount' }
      }

      const reference = PaymentReference.generatePaystack()
      const chargeResult = await paymentService.chargeRecurring({
        email: userInfo.email,
        amount: amountResult.value,
        authorizationCode: authCode,
        reference,
        metadata: {
          subscriptionId,
          userId,
          retryAttempt: attemptNumber + 1,
        },
      })

      if (!Result.isOk(chargeResult)) {
        return { success: false as const, error: chargeResult.error.message }
      }

      const chargeData = chargeResult.value
      if (chargeData.status !== 'success') {
        return { success: false as const, error: chargeData.gatewayResponse || 'Payment declined' }
      }

      return {
        success: true as const,
        transactionId: chargeData.reference.value,
      }
    })

    if (paymentResult.success) {
      // Payment succeeded - activate subscription
      await step.run('activate-subscription', async () => {
        console.warn('[Inngest] Payment succeeded, activating subscription', {
          subscriptionId,
          transactionId: paymentResult.transactionId,
        })

        const idResult = SubscriptionId.create(subscriptionId)
        if (!Result.isOk(idResult)) return { activated: false }

        const subResult = await subscriptionRepository.findById(idResult.value)
        if (!Result.isOk(subResult)) return { activated: false }

        const subscription = subResult.value

        // Calculate next period
        const now = new Date()
        const billingCycle = subscription.billingCycle
        let periodEnd: Date

        switch (billingCycle) {
          case 'monthly':
            periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
            break
          case 'quarterly':
            periodEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)
            break
          case 'yearly':
            periodEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
            break
          default:
            periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        }

        const renewResult = subscription.renew(now, periodEnd, paymentResult.transactionId)
        if (!Result.isOk(renewResult)) {
          console.error('[Inngest] Failed to renew subscription', {
            error: renewResult.error.message,
          })
          return { activated: false }
        }

        await subscriptionRepository.update(subscription)
        return { activated: true }
      })

      // Send success notification
      await step.run('notify-user-payment-success', async () => {
        if (!emailAdapter.isConfigured()) {
          return { notified: false }
        }

        const sendResult = await emailAdapter.sendTemplatedEmail({
          to: userInfo.email,
          templateId: 'subscription_renewed',
          data: {
            userName: userInfo.name,
            planType: formatPlanType(planType),
            amount: formatAmount(amountKobo),
            nextBillingDate: new Date(
              Date.now() + 30 * 24 * 60 * 60 * 1000
            ).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
          },
        })

        if (!sendResult.success) {
          console.warn('[Inngest] Failed to send success notification', {
            error: sendResult.error,
          })
        }

        return { notified: sendResult.success }
      })

      return {
        success: true,
        subscriptionId,
        transactionId: paymentResult.transactionId,
        attemptNumber: attemptNumber + 1,
      }
    } else {
      // Payment failed again - schedule next retry
      const nextAttempt = attemptNumber + 1
      const retryDelayHours = Math.pow(2, nextAttempt) // Exponential backoff: 2, 4, 8, 16 hours
      const nextRetry = new Date(Date.now() + retryDelayHours * 60 * 60 * 1000)

      await step.run('schedule-next-retry', async () => {
        console.warn('[Inngest] Payment failed, scheduling retry', {
          subscriptionId,
          nextAttempt,
          nextRetry: nextRetry.toISOString(),
        })

        // Send event for next retry
        await inngest.send({
          name: 'doculet/subscription.payment_failed',
          data: {
            eventId: `retry_${subscriptionId}_${nextAttempt}`,
            subscriptionId,
            userId,
            planType,
            amountKobo,
            reason: paymentResult.error || 'Payment failed',
            attemptNumber: nextAttempt,
            nextRetryAt: nextRetry.toISOString(),
            occurredAt: new Date().toISOString(),
          },
        })

        return { scheduled: true, nextRetry: nextRetry.toISOString() }
      })

      // Send retry notification
      await step.run('notify-user-retry-scheduled', async () => {
        if (!emailAdapter.isConfigured()) {
          return { notified: false }
        }

        const sendResult = await emailAdapter.sendTemplatedEmail({
          to: userInfo.email,
          templateId: 'payment_failed',
          data: {
            userName: userInfo.name,
            amount: formatAmount(amountKobo),
            reason: paymentResult.error || 'Payment was declined',
            updatePaymentUrl: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing`,
          },
        })

        if (!sendResult.success) {
          console.warn('[Inngest] Failed to send retry notification', {
            error: sendResult.error,
          })
        }

        return { notified: sendResult.success }
      })

      return {
        success: false,
        reason: paymentResult.error || 'Payment failed',
        subscriptionId,
        attemptNumber: nextAttempt,
        nextRetryAt: nextRetry.toISOString(),
      }
    }
  }
)

/**
 * Format plan type for display
 */
function formatPlanType(planType: string): string {
  const planLabels: Record<string, string> = {
    basic: 'Basic',
    pro: 'Pro',
    enterprise: 'Enterprise',
  }
  return planLabels[planType] || planType
}

/**
 * Format amount from kobo to display string
 */
function formatAmount(amountKobo: number): string {
  const naira = amountKobo / 100
  return `NGN ${naira.toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
}
