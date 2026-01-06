/**
 * Subscription Renewed Email Template
 *
 * Sent when a subscription has been successfully renewed.
 */

import { baseLayout } from './base-layout'

export interface SubscriptionRenewedEmailData {
  readonly firstName: string
  readonly planName: string
  readonly amount: string
  readonly currency: string
  readonly renewalDate: Date
  readonly newEndDate: Date
  readonly receiptUrl: string
}

/**
 * Generate subscription renewed email HTML
 */
export function subscriptionRenewedEmail(data: SubscriptionRenewedEmailData): string {
  const formattedRenewalDate = data.renewalDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const formattedEndDate = data.newEndDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const content = `
    <h1>Subscription Renewed</h1>

    <p>Hi ${data.firstName},</p>

    <p>Your subscription has been successfully renewed. Thank you for continuing with Doculet!</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #166534; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            &#10003; Renewal Confirmed
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Plan</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right; font-weight: 600;">
                ${data.planName}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Amount Charged</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right; font-weight: 600; font-size: 18px;">
                ${data.currency} ${data.amount}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Renewed On</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right;">
                ${formattedRenewalDate}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Next Renewal</span>
              </td>
              <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #166534;">
                ${formattedEndDate}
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
      Your access to all ${data.planName} features continues uninterrupted. You can manage your subscription settings at any time from your account.
    </p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Your ${data.planName} subscription has been renewed - Next renewal: ${formattedEndDate}`,
    content,
  })
}
