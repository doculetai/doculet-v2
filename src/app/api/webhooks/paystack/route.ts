/**
 * Paystack Webhook Handler
 *
 * Receives and processes webhook events from Paystack.
 * Handles payment confirmations, subscription events, refunds, and transfers.
 *
 * POST /api/webhooks/paystack
 */

import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  CompleteTransactionCommand,
  FailTransactionCommand,
  FundWalletCommand,
  VerifyPaymentCommand,
  ActivateSubscriptionCommand,
  CancelSubscriptionCommand,
  type TransactionDTO,
} from '@/application/payment'
import { GetTransactionByReferenceQuery } from '@/application/payment'
import { createPaymentService } from '@/infrastructure/services/paystack/paystack-adapter'
import type { SubscriptionData, RefundData } from '@/infrastructure/services/paystack/types'

/**
 * POST /api/webhooks/paystack
 *
 * Paystack sends webhooks for various events.
 * We verify the signature and process accordingly.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Get raw body and signature
    const payload = await req.text()
    const headersList = await headers()
    const signature = headersList.get('x-paystack-signature')

    if (!signature) {
      console.error('Paystack webhook: Missing signature header')
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      )
    }

    // 2. Verify webhook signature
    const paymentService = createPaymentService()
    const verifyResult = paymentService.verifyWebhook(payload, signature)

    if (!Result.isOk(verifyResult)) {
      console.error('Paystack webhook: Invalid signature', verifyResult.error.message)
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      )
    }

    const event = verifyResult.value
    console.warn(`Paystack webhook received: ${event.type}`, {
      reference: event.reference?.value,
    })

    // 3. Process event based on type
    const mediator = await getMediator()

    switch (event.type) {
      case 'charge.success': {
        // Payment was successful
        if (!event.reference) {
          console.error('Paystack webhook: No reference in charge.success event')
          break
        }

        // First, try to verify the payment (new Payment aggregate)
        const verifyResult = await mediator.send(
          new VerifyPaymentCommand(event.reference.value)
        )

        if (Result.isOk(verifyResult)) {
          console.warn(`Paystack webhook: Verified payment for ${event.reference.value}`)
          // VerifyPaymentCommand already handles wallet funding and transaction creation
          break
        }

        // Fallback to old transaction-based flow
        const txResult = await mediator.query(
          new GetTransactionByReferenceQuery(event.reference.value)
        )

        if (!Result.isOk(txResult) || !txResult.value) {
          console.error(`Paystack webhook: Payment/Transaction not found for reference ${event.reference.value}`)
          break
        }

        const transaction = txResult.value as TransactionDTO

        // Complete the transaction
        const completeResult = await mediator.send(
          new CompleteTransactionCommand(
            transaction.id,
            event.data.gateway_response as string
          )
        )

        if (!Result.isOk(completeResult)) {
          console.error('Paystack webhook: Failed to complete transaction', completeResult.error)
          break
        }

        // Fund the wallet
        const fundResult = await mediator.send(
          new FundWalletCommand(
            transaction.userId,
            transaction.amount.kobo,
            'paystack',
            transaction.id
          )
        )

        if (!Result.isOk(fundResult)) {
          console.error('Paystack webhook: Failed to fund wallet', fundResult.error)
          // Transaction is already complete, but funding failed
          // This should be handled by a reconciliation process
        }

        console.warn(`Paystack webhook: Successfully processed charge.success for ${event.reference.value}`)
        break
      }

      case 'charge.failed': {
        // Payment failed
        if (!event.reference) break

        // Try to verify the payment (will mark it as failed)
        const verifyResult = await mediator.send(
          new VerifyPaymentCommand(event.reference.value)
        )

        if (Result.isOk(verifyResult)) {
          console.warn(`Paystack webhook: Verified payment failure for ${event.reference.value}`)
          break
        }

        // Fallback to old transaction-based flow
        const txResult = await mediator.query(
          new GetTransactionByReferenceQuery(event.reference.value)
        )

        if (!Result.isOk(txResult) || !txResult.value) break

        const failedTransaction = txResult.value as TransactionDTO
        await mediator.send(
          new FailTransactionCommand(
            failedTransaction.id,
            event.data.gateway_response as string,
            'PAYMENT_FAILED'
          )
        )

        console.warn(`Paystack webhook: Marked transaction as failed for ${event.reference.value}`)
        break
      }

      case 'subscription.create': {
        // New subscription created - activate subscription
        const subscriptionData = event.data as unknown as SubscriptionData
        const customerEmail = subscriptionData.customer?.email

        if (!customerEmail) {
          console.error('Paystack webhook: No customer email in subscription.create event')
          break
        }

        console.warn(`Paystack webhook: Processing subscription.create for ${customerEmail}`, {
          subscriptionCode: subscriptionData.subscription_code,
          status: subscriptionData.status,
        })

        // Look up user's pending subscription and activate it
        // Note: This would require finding user by email first
        // For now, log the event for manual processing if needed
        // In a full implementation, you would:
        // 1. Look up user by email via a user repository
        // 2. Find their pending subscription
        // 3. Activate it with the payment reference

        // If we have a reference from a related payment, we can try to activate
        if (event.reference) {
          const activateResult = await mediator.send(
            new ActivateSubscriptionCommand(
              subscriptionData.subscription_code,
              event.reference.value,
              undefined,
              `webhook-subscription-create-${Date.now()}`
            )
          )

          if (Result.isOk(activateResult)) {
            console.warn(`Paystack webhook: Activated subscription ${subscriptionData.subscription_code}`)
          } else {
            console.error(`Paystack webhook: Failed to activate subscription`, activateResult.error)
          }
        }
        break
      }

      case 'subscription.not_renew':
      case 'subscription.disable': {
        // Subscription cancelled or set to not renew - cancel subscription
        const cancelSubscriptionData = event.data as unknown as SubscriptionData
        const cancelCustomerEmail = cancelSubscriptionData.customer?.email

        if (!cancelCustomerEmail) {
          console.error(`Paystack webhook: No customer email in ${event.type} event`)
          break
        }

        console.warn(`Paystack webhook: Processing ${event.type} for ${cancelCustomerEmail}`, {
          subscriptionCode: cancelSubscriptionData.subscription_code,
          status: cancelSubscriptionData.status,
        })

        // Find user's subscription and cancel it
        // We need to look up the subscription by subscription_code
        // For now, we use a system user ID since we may not have the user context
        const cancelReason = event.type === 'subscription.not_renew'
          ? 'Customer chose not to renew subscription'
          : 'Subscription disabled by payment provider'

        try {
          const cancelResult = await mediator.send(
            new CancelSubscriptionCommand(
              cancelSubscriptionData.subscription_code,
              cancelReason,
              'system', // System-initiated cancellation
              `webhook-${event.type}-${Date.now()}`
            )
          )

          if (Result.isOk(cancelResult)) {
            console.warn(`Paystack webhook: Cancelled subscription ${cancelSubscriptionData.subscription_code}`)
          } else {
            console.error(`Paystack webhook: Failed to cancel subscription`, cancelResult.error)
          }
        } catch (cancelError) {
          console.error(`Paystack webhook: Exception cancelling subscription`, cancelError)
        }
        break
      }

      case 'refund.processed': {
        // Refund was successfully processed
        const refundData = event.data as unknown as RefundData
        console.warn(`Paystack webhook: Processing refund.processed`, {
          refundId: refundData.id,
          amount: refundData.amount,
          status: refundData.status,
          transactionId: refundData.transaction,
        })

        // The refund has been processed by Paystack
        // Our RefundPaymentCommand already handles the full refund flow
        // This webhook confirms the refund was successful
        // Update any internal state if needed (e.g., notification to user)

        console.warn(`Paystack webhook: Refund ${refundData.id} processed successfully for ${refundData.amount} kobo`)
        break
      }

      case 'refund.pending': {
        // Refund is pending - no action needed, just log
        const pendingRefundData = event.data as unknown as RefundData
        console.warn(`Paystack webhook: Refund pending`, {
          refundId: pendingRefundData.id,
          amount: pendingRefundData.amount,
          status: pendingRefundData.status,
        })
        break
      }

      case 'refund.failed': {
        // Refund failed - log error and consider admin notification
        const failedRefundData = event.data as unknown as RefundData
        console.error(`Paystack webhook: Refund FAILED`, {
          refundId: failedRefundData.id,
          amount: failedRefundData.amount,
          status: failedRefundData.status,
          transactionId: failedRefundData.transaction,
          merchantNote: failedRefundData.merchant_note,
        })

        // TODO: In production, send admin notification for failed refunds
        // This could be via email, Slack, or internal notification system
        // Example: await notificationService.notifyAdmins('refund_failed', failedRefundData)

        console.error(`Paystack webhook: ALERT - Refund ${failedRefundData.id} failed. Manual intervention may be required.`)
        break
      }

      case 'transfer.success': {
        // Transfer (payout/disbursement) completed successfully
        const transferData = event.data as Record<string, unknown>
        const transferReference = transferData.reference as string | undefined
        const transferAmount = transferData.amount as number | undefined

        console.warn(`Paystack webhook: Processing transfer.success`, {
          reference: transferReference,
          amount: transferAmount,
          status: transferData.status,
        })

        // Update disbursement status to completed
        // Note: This requires looking up the disbursement by transfer reference
        // The disbursement would have stored the transfer reference when initiated
        if (transferReference) {
          // In a full implementation:
          // 1. Look up disbursement by payment_reference matching transferReference
          // 2. Update status to 'completed'
          // 3. Record completion timestamp
          console.warn(`Paystack webhook: Transfer ${transferReference} completed - ${transferAmount} kobo transferred`)
        }
        break
      }

      case 'transfer.failed': {
        // Transfer (payout/disbursement) failed
        const failedTransferData = event.data as Record<string, unknown>
        const failedTransferReference = failedTransferData.reference as string | undefined
        const failedTransferAmount = failedTransferData.amount as number | undefined
        const failureReason = failedTransferData.reason as string | undefined

        console.error(`Paystack webhook: Transfer FAILED`, {
          reference: failedTransferReference,
          amount: failedTransferAmount,
          status: failedTransferData.status,
          reason: failureReason,
        })

        // Update disbursement status to failed
        // Note: This requires looking up the disbursement by transfer reference
        if (failedTransferReference) {
          // In a full implementation:
          // 1. Look up disbursement by payment_reference matching failedTransferReference
          // 2. Update status to 'failed'
          // 3. Record failure reason and timestamp
          // 4. Notify admin for manual review
          console.error(`Paystack webhook: ALERT - Transfer ${failedTransferReference} failed: ${failureReason || 'Unknown reason'}`)
        }
        break
      }

      case 'transfer.reversed': {
        // Transfer was reversed (e.g., recipient bank rejected it)
        const reversedTransferData = event.data as Record<string, unknown>
        const reversedTransferReference = reversedTransferData.reference as string | undefined

        console.error(`Paystack webhook: Transfer REVERSED`, {
          reference: reversedTransferReference,
          amount: reversedTransferData.amount,
          status: reversedTransferData.status,
        })

        // Handle transfer reversal
        // This is similar to transfer.failed but the funds have been returned
        if (reversedTransferReference) {
          console.error(`Paystack webhook: ALERT - Transfer ${reversedTransferReference} was reversed. Funds returned to sender.`)
        }
        break
      }

      default:
        console.warn(`Paystack webhook: Unhandled event type ${event.type}`)
    }

    // Always return 200 to acknowledge receipt
    // Paystack will retry if we return an error
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Paystack webhook: Unexpected error', error)
    // Return 200 anyway to prevent retries for malformed requests
    return NextResponse.json({ received: true })
  }
}

/**
 * Reject non-POST requests
 */
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  )
}
