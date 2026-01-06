/**
 * Verification Expiring Email Template
 *
 * Sent when a document verification is about to expire.
 * Includes urgency styling based on days until expiry.
 */

import { baseLayout } from './base-layout'

export interface VerificationExpiringEmailData {
  readonly firstName: string
  readonly documentName: string
  readonly documentType: string
  readonly expiryDate: Date
  readonly daysUntilExpiry: number
  readonly renewUrl: string
}

/**
 * Get urgency level based on days until expiry
 */
function getUrgencyLevel(days: number): 'critical' | 'warning' | 'notice' {
  if (days <= 3) return 'critical'
  if (days <= 7) return 'warning'
  return 'notice'
}

/**
 * Get urgency styling based on level
 */
function getUrgencyStyles(level: 'critical' | 'warning' | 'notice'): {
  backgroundColor: string
  borderColor: string
  textColor: string
  icon: string
  label: string
} {
  switch (level) {
    case 'critical':
      return {
        backgroundColor: '#fef2f2',
        borderColor: '#fecaca',
        textColor: '#991b1b',
        icon: '&#9888;',
        label: 'Urgent Action Required',
      }
    case 'warning':
      return {
        backgroundColor: '#fffbeb',
        borderColor: '#fde68a',
        textColor: '#92400e',
        icon: '&#9888;',
        label: 'Action Required Soon',
      }
    case 'notice':
      return {
        backgroundColor: '#eff6ff',
        borderColor: '#bfdbfe',
        textColor: '#1e40af',
        icon: '&#8505;',
        label: 'Upcoming Expiry Notice',
      }
  }
}

/**
 * Generate verification expiring email HTML
 */
export function verificationExpiringEmail(data: VerificationExpiringEmailData): string {
  const urgencyLevel = getUrgencyLevel(data.daysUntilExpiry)
  const styles = getUrgencyStyles(urgencyLevel)

  const formattedDate = data.expiryDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const daysText = data.daysUntilExpiry === 1 ? '1 day' : `${data.daysUntilExpiry} days`

  const content = `
    <h1>Verification Expiring Soon</h1>

    <p>Hi ${data.firstName},</p>

    <p>Your document verification is about to expire and requires renewal to maintain its verified status.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${styles.backgroundColor}; border: 1px solid ${styles.borderColor}; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: ${styles.textColor}; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            ${styles.icon} ${styles.label}
          </p>
          <p style="margin: 0 0 8px;"><strong>Document:</strong> ${data.documentName}</p>
          <p style="margin: 0 0 8px;"><strong>Type:</strong> ${data.documentType}</p>
          <p style="margin: 0 0 8px;"><strong>Expires On:</strong> ${formattedDate}</p>
          <p style="margin: 0; color: ${styles.textColor}; font-weight: 600;">
            <strong>Time Remaining:</strong> ${daysText}
          </p>
        </td>
      </tr>
    </table>

    ${urgencyLevel === 'critical' ? `
    <p style="color: #991b1b; font-weight: 600;">
      Your verification expires in ${daysText}. Please renew immediately to avoid any disruption to your services.
    </p>
    ` : ''}

    <p class="text-center">
      <a href="${data.renewUrl}" class="button">Renew Verification</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 16px;">
      After your verification expires, you may need to re-upload your documents and go through the verification process again.
    </p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  const previewPrefix = urgencyLevel === 'critical' ? 'URGENT: ' : ''
  return baseLayout({
    previewText: `${previewPrefix}Your ${data.documentType} verification expires in ${daysText}`,
    content,
  })
}
