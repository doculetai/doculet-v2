/**
 * Subscription Cancelled Email Template
 *
 * Sent when a subscription has been cancelled.
 */

import { baseLayout } from './base-layout'

export interface SubscriptionCancelledEmailData {
  readonly firstName: string
  readonly planName: string
  readonly effectiveDate: Date
  readonly reactivateUrl: string
}

/**
 * Generate subscription cancelled email HTML
 */
export function subscriptionCancelledEmail(data: SubscriptionCancelledEmailData): string {
  const formattedDate = data.effectiveDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const content = `
    <h1>Subscription Cancelled</h1>

    <p>Hi ${data.firstName},</p>

    <p>Your subscription cancellation has been processed. We're sorry to see you go.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #1e40af; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            Cancellation Details
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dbeafe;">
                <span style="color: #6B7280;">Plan</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dbeafe; text-align: right; font-weight: 600;">
                ${data.planName}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Access Until</span>
              </td>
              <td style="padding: 8px 0; text-align: right; font-weight: 600;">
                ${formattedDate}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fefce8; border: 1px solid #fef08a; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #854d0e; font-weight: 600; margin: 0 0 8px;">
            What happens next:
          </p>
          <ul style="margin: 0; padding-left: 20px; color: #854d0e;">
            <li style="margin-bottom: 8px;">You will continue to have full access until ${formattedDate}</li>
            <li style="margin-bottom: 8px;">After this date, your account will revert to the free tier</li>
            <li style="margin-bottom: 0;">Your data will be preserved and you can reactivate anytime</li>
          </ul>
        </td>
      </tr>
    </table>

    <p style="text-align: center; margin-bottom: 8px;">Changed your mind?</p>
    <p class="text-center">
      <a href="${data.reactivateUrl}" class="button">Reactivate Subscription</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
      If you cancelled by mistake or have any questions, please don't hesitate to contact our support team. We're always here to help.
    </p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Your ${data.planName} subscription has been cancelled - Access until ${formattedDate}`,
    content,
  })
}
