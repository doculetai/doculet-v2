/**
 * Password Reset Email Template
 *
 * Sent when user requests password reset.
 */

import { baseLayout } from './base-layout'

export interface PasswordResetEmailData {
  readonly firstName: string
  readonly email: string
  readonly resetUrl: string
  readonly expiresInMinutes: number
  readonly ipAddress?: string
}

/**
 * Generate password reset email HTML
 */
export function passwordResetEmail(data: PasswordResetEmailData): string {
  const content = `
    <h1>Reset Your Password</h1>

    <p>Hi ${data.firstName},</p>

    <p>We received a request to reset the password for your Doculet account associated with ${data.email}.</p>

    <p>Click the button below to create a new password. This link will expire in ${data.expiresInMinutes} minutes.</p>

    <p class="text-center">
      <a href="${data.resetUrl}" class="button">Reset Password</a>
    </p>

    <p class="text-small text-muted">
      If the button doesn't work, copy and paste this link into your browser:<br>
      <a href="${data.resetUrl}">${data.resetUrl}</a>
    </p>

    <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;">

    <p class="text-small text-muted">
      If you didn't request a password reset, please ignore this email or contact support if you have concerns about your account security.
    </p>

    ${data.ipAddress ? `
    <p class="text-small text-muted">
      This request was made from IP address: ${data.ipAddress}
    </p>
    ` : ''}
  `

  return baseLayout({
    previewText: 'Reset your Doculet password',
    content,
  })
}
