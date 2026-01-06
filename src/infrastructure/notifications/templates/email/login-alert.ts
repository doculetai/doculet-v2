/**
 * Login Alert Email Template
 *
 * Sent when a new login is detected.
 */

import { baseLayout } from './base-layout'

export interface LoginAlertEmailData {
  readonly firstName: string
  readonly email: string
  readonly ipAddress: string
  readonly location?: string
  readonly device?: string
  readonly timestamp: Date
  readonly isNewDevice: boolean
  readonly secureAccountUrl: string
}

/**
 * Generate login alert email HTML
 */
export function loginAlertEmail(data: LoginAlertEmailData): string {
  const formattedTime = data.timestamp.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  })

  const content = `
    <h1>${data.isNewDevice ? 'New Device Login' : 'New Login Detected'}</h1>

    <p>Hi ${data.firstName},</p>

    <p>We detected a ${data.isNewDevice ? 'login from a new device' : 'new login'} to your Doculet account.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f4f5; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="margin: 0 0 8px;"><strong>Time:</strong> ${formattedTime}</p>
          <p style="margin: 0 0 8px;"><strong>IP Address:</strong> ${data.ipAddress}</p>
          ${data.location ? `<p style="margin: 0 0 8px;"><strong>Location:</strong> ${data.location}</p>` : ''}
          ${data.device ? `<p style="margin: 0;"><strong>Device:</strong> ${data.device}</p>` : ''}
        </td>
      </tr>
    </table>

    <p><strong>Was this you?</strong></p>

    <p>If you recognize this login, no action is needed.</p>

    <p>If you don't recognize this login, we recommend securing your account immediately:</p>

    <p class="text-center">
      <a href="${data.secureAccountUrl}" class="button">Secure My Account</a>
    </p>

    <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;">

    <p class="text-small text-muted">
      <strong>Security Tips:</strong>
    </p>
    <ul style="color: #71717a; font-size: 14px; margin: 0; padding-left: 24px;">
      <li>Enable two-factor authentication for extra security</li>
      <li>Use a unique, strong password for your account</li>
      <li>Review your recent login activity regularly</li>
    </ul>
  `

  return baseLayout({
    previewText: data.isNewDevice
      ? 'New device login detected on your Doculet account'
      : 'New login detected on your Doculet account',
    content,
  })
}
