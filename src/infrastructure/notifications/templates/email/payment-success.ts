/**
 * Payment Success Email Template
 *
 * Sent when a payment has been successfully processed.
 */

import { baseLayout } from './base-layout'

export interface PaymentSuccessEmailData {
  readonly firstName: string
  readonly amount: string
  readonly currency: string
  readonly paymentReference: string
  readonly paymentDate: Date
  readonly description: string
  readonly receiptUrl: string
}

/**
 * Generate payment success email HTML
 */
export function paymentSuccessEmail(data: PaymentSuccessEmailData): string {
  const formattedDate = data.paymentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const content = `
    <h1>Payment Successful</h1>

    <p>Hi ${data.firstName},</p>

    <p>Your payment has been successfully processed. Thank you for your payment!</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #166534; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            &#10003; Payment Confirmed
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Amount</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right; font-weight: 600; font-size: 18px;">
                ${data.currency} ${data.amount}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Reference</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right; font-family: monospace;">
                ${data.paymentReference}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Date</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right;">
                ${formattedDate}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Description</span>
              </td>
              <td style="padding: 8px 0; text-align: right;">
                ${data.description}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p class="text-center">
      <a href="${data.receiptUrl}" class="button">View Receipt</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 16px;">
      A copy of your receipt has been saved to your account. You can access it anytime from your payment history.
    </p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Payment of ${data.currency} ${data.amount} confirmed - Reference: ${data.paymentReference}`,
    content,
  })
}
