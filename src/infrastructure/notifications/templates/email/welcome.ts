/**
 * Welcome Email Template
 *
 * Sent to new users after registration.
 */

import { baseLayout } from './base-layout'

export interface WelcomeEmailData {
  readonly firstName: string
  readonly email: string
  readonly verificationUrl?: string
}

/**
 * Generate welcome email HTML
 */
export function welcomeEmail(data: WelcomeEmailData): string {
  const content = `
    <h1>Welcome to Doculet, ${data.firstName}!</h1>

    <p>Thank you for joining Doculet. We're excited to help you manage your financial documentation for your educational journey.</p>

    <p>With Doculet, you can:</p>
    <ul style="color: #52525b; margin: 0 0 16px; padding-left: 24px;">
      <li>Upload and verify your bank statements</li>
      <li>Get AI-powered document verification</li>
      <li>Connect with sponsors for your education</li>
      <li>Generate verified proof of funds letters</li>
    </ul>

    ${data.verificationUrl ? `
    <p>To get started, please verify your email address:</p>

    <p class="text-center">
      <a href="${data.verificationUrl}" class="button">Verify Email</a>
    </p>

    <p class="text-small text-muted">
      If the button doesn't work, copy and paste this link into your browser:<br>
      <a href="${data.verificationUrl}">${data.verificationUrl}</a>
    </p>
    ` : `
    <p class="text-center">
      <a href="https://doculet.com/dashboard" class="button">Go to Dashboard</a>
    </p>
    `}

    <p class="mt-4">If you have any questions, feel free to reach out to our support team.</p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Welcome to Doculet, ${data.firstName}! Let's get started with your document verification.`,
    content,
  })
}
