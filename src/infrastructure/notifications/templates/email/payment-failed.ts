/**
 * Payment Failed Email Template
 *
 * Sent when a payment attempt has failed.
 */

import { baseLayout } from './base-layout'

export interface PaymentFailedEmailData {
  readonly firstName: string
  readonly amount: string
  readonly currency: string
  readonly failureReason: string
  readonly attemptDate: Date
  readonly retryInstructions: string
  readonly updatePaymentUrl: string
}

/**
 * Generate payment failed email HTML
 */
export function paymentFailedEmail(data: PaymentFailedEmailData): string {
  const formattedDate = data.attemptDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const content = `
    <h1>Payment Unsuccessful</h1>

    <p>Hi ${data.firstName},</p>

    <p>We were unable to process your recent payment. Please review the details below and update your payment information.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #991b1b; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            &#10007; Payment Failed
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #fee2e2;">
                <span style="color: #6B7280;">Amount</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #fee2e2; text-align: right; font-weight: 600;">
                ${data.currency} ${data.amount}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #fee2e2;">
                <span style="color: #6B7280;">Attempted On</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #fee2e2; text-align: right;">
                ${formattedDate}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Reason</span>
              </td>
              <td style="padding: 8px 0; text-align: right; color: #991b1b;">
                ${data.failureReason}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #1e40af; font-weight: 600; margin: 0 0 8px;">
            How to resolve this:
          </p>
          <p style="margin: 0; color: #1e40af;">
            ${data.retryInstructions}
          </p>
        </td>
      </tr>
    </table>

    <p class="text-center">
      <a href="${data.updatePaymentUrl}" class="button">Update Payment Method</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 16px;">
      If you continue to experience issues, please contact our support team for assistance.
    </p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Action required: Your payment of ${data.currency} ${data.amount} could not be processed`,
    content,
  })
}
