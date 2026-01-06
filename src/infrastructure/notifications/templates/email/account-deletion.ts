/**
 * Account Deletion Email Template
 *
 * Sent when an account is scheduled for deletion.
 */

import { baseLayout } from './base-layout'

export interface AccountDeletionEmailData {
  readonly firstName: string
  readonly scheduledDeletionDate: Date
  readonly daysRemaining: number
  readonly cancelUrl: string
}

/**
 * Get urgency styling based on days remaining
 */
function getUrgencyStyles(days: number): {
  backgroundColor: string
  borderColor: string
  textColor: string
} {
  if (days <= 3) {
    return {
      backgroundColor: '#fef2f2',
      borderColor: '#fecaca',
      textColor: '#991b1b',
    }
  } else if (days <= 7) {
    return {
      backgroundColor: '#fffbeb',
      borderColor: '#fde68a',
      textColor: '#92400e',
    }
  } else {
    return {
      backgroundColor: '#eff6ff',
      borderColor: '#bfdbfe',
      textColor: '#1e40af',
    }
  }
}

/**
 * Generate account deletion email HTML
 */
export function accountDeletionEmail(data: AccountDeletionEmailData): string {
  const styles = getUrgencyStyles(data.daysRemaining)
  const daysText = data.daysRemaining === 1 ? '1 day' : `${data.daysRemaining} days`

  const formattedDate = data.scheduledDeletionDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const urgencyMessage = data.daysRemaining <= 3
    ? `<p style="color: #991b1b; font-weight: 600; margin-top: 16px;">
        Your account will be permanently deleted in ${daysText}. This action cannot be undone.
       </p>`
    : ''

  const content = `
    <h1>Account Scheduled for Deletion</h1>

    <p>Hi ${data.firstName},</p>

    <p>Your Doculet account has been scheduled for deletion. This is a reminder of the upcoming permanent deletion.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${styles.backgroundColor}; border: 1px solid ${styles.borderColor}; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: ${styles.textColor}; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            &#9888; Account Deletion Notice
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid ${styles.borderColor};">
                <span style="color: #6B7280;">Scheduled Deletion</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid ${styles.borderColor}; text-align: right; font-weight: 600;">
                ${formattedDate}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Time Remaining</span>
              </td>
              <td style="padding: 8px 0; text-align: right; font-weight: 600; color: ${styles.textColor};">
                ${daysText}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    ${urgencyMessage}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fef3c7; border: 1px solid #fde68a; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #92400e; font-weight: 600; margin: 0 0 8px;">
            What happens when your account is deleted:
          </p>
          <ul style="margin: 0; padding-left: 20px; color: #92400e;">
            <li style="margin-bottom: 8px;">All your personal data will be permanently erased</li>
            <li style="margin-bottom: 8px;">Your documents and verifications will be removed</li>
            <li style="margin-bottom: 8px;">Your transaction history will be deleted</li>
            <li style="margin-bottom: 0;">This action cannot be reversed</li>
          </ul>
        </td>
      </tr>
    </table>

    <p style="text-align: center; margin-bottom: 8px; font-weight: 600;">Changed your mind?</p>
    <p class="text-center">
      <a href="${data.cancelUrl}" class="button">Cancel Account Deletion</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
      If you did not request this deletion or believe this is an error, please cancel the deletion immediately and contact our support team.
    </p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  const previewPrefix = data.daysRemaining <= 3 ? 'URGENT: ' : ''
  return baseLayout({
    previewText: `${previewPrefix}Your account will be deleted in ${daysText} - Action required`,
    content,
  })
}
