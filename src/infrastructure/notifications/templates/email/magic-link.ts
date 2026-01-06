/**
 * Magic Link Email Template
 *
 * Sent for passwordless login.
 */

import { baseLayout } from './base-layout'

export interface MagicLinkEmailData {
  readonly email: string
  readonly magicLinkUrl: string
  readonly expiresInMinutes: number
  readonly ipAddress?: string
  readonly userAgent?: string
}

/**
 * Generate magic link email HTML
 */
export function magicLinkEmail(data: MagicLinkEmailData): string {
  const content = `
    <h1>Sign in to Doculet</h1>

    <p>Click the button below to sign in to your Doculet account. This link will expire in ${data.expiresInMinutes} minutes.</p>

    <p class="text-center">
      <a href="${data.magicLinkUrl}" class="button">Sign In</a>
    </p>

    <p class="text-small text-muted">
      If the button doesn't work, copy and paste this link into your browser:<br>
      <a href="${data.magicLinkUrl}">${data.magicLinkUrl}</a>
    </p>

    <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;">

    <p class="text-small text-muted">
      If you didn't request this email, you can safely ignore it. Someone may have entered your email address by mistake.
    </p>

    ${data.ipAddress ? `
    <p class="text-small text-muted">
      <strong>Request details:</strong><br>
      IP Address: ${data.ipAddress}<br>
      ${data.userAgent ? `Browser: ${data.userAgent}` : ''}
    </p>
    ` : ''}
  `

  return baseLayout({
    previewText: 'Sign in to Doculet with this magic link',
    content,
  })
}
