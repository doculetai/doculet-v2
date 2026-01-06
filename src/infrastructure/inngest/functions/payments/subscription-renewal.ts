/**
 * Subscription Renewal Function
 *
 * Scheduled function that processes subscription renewals.
 * Runs daily to:
 * - Find subscriptions due for renewal
 * - Process payment for renewal
 * - Update subscription status
 * - Handle payment failures
 *
 * Note: Authorization codes for recurring payments are stored in the payments table,
 * not on subscriptions. This function queries the last successful payment to get the auth code.
 */

import { inngest } from '../../client'
import { createPaymentService } from '@/infrastructure/services/paystack/paystack-adapter'
import { SubscriptionSupabaseRepository } from '@/infrastructure/persistence/supabase/subscription-repository'
import { UserSupabaseRepository } from '@/infrastructure/persistence/supabase/user-repository'
import { createAdminClient } from '@/infrastructure/persistence/supabase'
import { PaymentReference } from '@/domain/payment/value-objects'
import { Money } from '@/domain/shared/value-objects/money'
import { Result } from '@/domain/shared/types'
import type { Subscription } from '@/domain/payment/aggregates/subscription'
import type { SupabaseAdminClient } from '@/infrastructure/persistence/supabase'

interface RenewalPaymentResult {
  success: boolean
  paymentReference?: string
  error?: string
}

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

/**
 * Process subscription renewal payment via Paystack
 */
async function processRenewalPayment(
  subscription: Subscription,
  userEmail: string,
  authorizationCode: string
): Promise<RenewalPaymentResult> {
  const paymentService = createPaymentService()

  if (!paymentService.isConfigured()) {
    console.warn('[Inngest] Payment service not configured')
    return { success: false, error: 'Payment service not configured' }
  }

  // Create Money object for the subscription amount
  const amountResult = Money.fromSmallestUnit(subscription.priceKobo, 'NGN')
  if (!Result.isOk(amountResult)) {
    return { success: false, error: 'Invalid subscription amount' }
  }

  // Generate a new payment reference
  const reference = PaymentReference.generatePaystack()

  // Charge using the stored authorization
  const chargeResult = await paymentService.chargeRecurring({
    email: userEmail,
    amount: amountResult.value,
    authorizationCode,
    reference,
    metadata: {
      subscriptionId: subscription.id.value,
      userId: subscription.userId.value,
      renewalType: 'automatic',
    },
  })

  if (!Result.isOk(chargeResult)) {
    console.error('[Inngest] Recurring charge failed', {
      subscriptionId: subscription.id.value,
      error: chargeResult.error.message,
    })
    return { success: false, error: chargeResult.error.message }
  }

  const chargeData = chargeResult.value
  if (chargeData.status !== 'success') {
    return {
      success: false,
      error: chargeData.gatewayResponse || 'Payment not successful',
    }
  }

  return {
    success: true,
    paymentReference: chargeData.reference.value,
  }
}

/**
 * Calculate the next billing period based on billing cycle
 */
function calculateNextPeriod(billingCycle: string): { start: Date; end: Date } {
  const now = new Date()
  const start = now
  let end: Date

  switch (billingCycle) {
    case 'monthly':
      end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      break
    case 'quarterly':
      end = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)
      break
    case 'yearly':
      end = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
      break
    default:
      end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  }

  return { start, end }
}

export const subscriptionRenewal = inngest.createFunction(
  {
    id: 'subscription-renewal',
    name: 'Subscription Renewal',
    retries: 3,
  },
  { cron: '0 1 * * *' }, // Daily at 1 AM
  async ({ step }) => {
    // Initialize repositories with admin client (bypass RLS for cron job)
    const supabase = await createAdminClient()
    const subscriptionRepository = new SubscriptionSupabaseRepository(supabase)
    const userRepository = new UserSupabaseRepository(supabase)

    // Step 1: Find subscriptions needing renewal
    const subscriptions = await step.run('find-subscriptions-due', async () => {
      const found = await subscriptionRepository.findNeedingRenewal(100)
      console.warn('[Inngest] Found subscriptions due for renewal', {
        count: found.length,
      })
      return found.map((s) => ({
        id: s.id.value,
        userId: s.userId.value,
        planType: s.planType, // Already a string literal type
        billingCycle: s.billingCycle, // Already a string literal type
        priceKobo: s.priceKobo,
      }))
    })

    if (subscriptions.length === 0) {
      console.warn('[Inngest] No subscriptions due for renewal')
      return { processed: 0, successful: 0, failed: 0 }
    }

    let successful = 0
    let failed = 0

    for (const subData of subscriptions) {
      // Load fresh subscription from repository for each iteration
      const subscriptionResult = await step.run(
        `load-subscription-${subData.id}`,
        async () => {
          const { SubscriptionId } = await import('@/domain/payment/value-objects/subscription-id')
          const idResult = SubscriptionId.create(subData.id)
          if (!Result.isOk(idResult)) {
            return { found: false as const, error: 'Invalid subscription ID' }
          }
          const result = await subscriptionRepository.findById(idResult.value)
          if (!Result.isOk(result)) {
            return { found: false as const, error: 'Subscription not found' }
          }
          return { found: true as const, subscription: result.value }
        }
      )

      if (!subscriptionResult.found) {
        console.warn('[Inngest] Subscription not found for renewal', { id: subData.id })
        failed++
        continue
      }

      const subscription = subscriptionResult.subscription as unknown as Subscription

      // Get user email for payment
      const userResult = await step.run(`get-user-${subData.userId}`, async () => {
        const { UserId } = await import('@/domain/shared/value-objects/user-id')
        const userIdResult = UserId.create(subData.userId)
        if (!Result.isOk(userIdResult)) {
          return { found: false as const }
        }
        const result = await userRepository.findById(userIdResult.value)
        if (!Result.isOk(result)) {
          return { found: false as const }
        }
        return { found: true as const, email: result.value.email.value }
      })

      if (!userResult.found) {
        console.warn('[Inngest] User not found for subscription renewal', {
          subscriptionId: subData.id,
          userId: subData.userId,
        })
        failed++
        continue
      }

      // Get authorization code from last successful payment
      const authCode = await step.run(`get-auth-code-${subData.userId}`, async () => {
        return await getAuthorizationCode(supabase, subData.userId)
      })

      if (!authCode) {
        console.warn('[Inngest] No authorization code found for user', {
          subscriptionId: subData.id,
          userId: subData.userId,
        })
        failed++
        continue
      }

      // Process payment
      const paymentResult = await step.run(
        `process-payment-${subData.id}`,
        async () => {
          return await processRenewalPayment(subscription, userResult.email, authCode)
        }
      )

      if (paymentResult.success && paymentResult.paymentReference) {
        // Payment successful - renew subscription
        await step.run(`renew-subscription-${subData.id}`, async () => {
          const { start, end } = calculateNextPeriod(subData.billingCycle)

          const renewResult = subscription.renew(start, end, paymentResult.paymentReference)
          if (!Result.isOk(renewResult)) {
            console.error('[Inngest] Failed to renew subscription', {
              subscriptionId: subData.id,
              error: renewResult.error.message,
            })
            return { success: false }
          }

          const updateResult = await subscriptionRepository.update(subscription)
          if (!Result.isOk(updateResult)) {
            console.error('[Inngest] Failed to save renewed subscription', {
              subscriptionId: subData.id,
              error: updateResult.error.message,
            })
            return { success: false }
          }

          console.warn('[Inngest] Subscription renewed successfully', {
            subscriptionId: subData.id,
            paymentReference: paymentResult.paymentReference,
            newPeriodEnd: end.toISOString(),
          })

          return { success: true }
        })

        // Send renewal success notification
        await step.sendEvent('emit-subscription-renewed', {
          name: 'doculet/subscription.renewed',
          data: {
            eventId: `renewal_${subData.id}_${Date.now()}`,
            subscriptionId: subData.id,
            userId: subData.userId,
            userEmail: userResult.email,
            planType: subData.planType,
            amountKobo: subData.priceKobo,
            paymentReference: paymentResult.paymentReference,
            occurredAt: new Date().toISOString(),
          },
        })

        successful++
      } else {
        // Payment failed - emit failure event for retry handling
        await step.run(`handle-failure-${subData.id}`, async () => {
          // Record payment failure on subscription
          subscription.recordPaymentFailure(paymentResult.error || 'Payment failed')
          await subscriptionRepository.update(subscription)

          console.warn('[Inngest] Subscription renewal payment failed', {
            subscriptionId: subData.id,
            error: paymentResult.error,
            failureCount: subscription.paymentFailures,
          })
        })

        // Emit payment failed event to trigger retry flow
        await step.sendEvent('emit-payment-failed', {
          name: 'doculet/subscription.payment_failed',
          data: {
            eventId: `failure_${subData.id}_${Date.now()}`,
            subscriptionId: subData.id,
            userId: subData.userId,
            planType: subData.planType,
            amountKobo: subData.priceKobo,
            reason: paymentResult.error || 'Payment failed',
            attemptNumber: 0,
            nextRetryAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours
            occurredAt: new Date().toISOString(),
          },
        })

        failed++
      }
    }

    console.warn('[Inngest] Subscription renewal batch completed', {
      processed: subscriptions.length,
      successful,
      failed,
    })

    return {
      processed: subscriptions.length,
      successful,
      failed,
      timestamp: new Date().toISOString(),
    }
  }
)
