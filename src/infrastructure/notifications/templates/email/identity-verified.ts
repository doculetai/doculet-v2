/**
 * Identity Verified Email Template
 *
 * Sent when a user's identity has been successfully verified (BVN/NIN).
 */

import { baseLayout } from './base-layout'

export type VerificationType = 'BVN' | 'NIN' | 'BVN_NIN'

export interface IdentityVerifiedEmailData {
  readonly firstName: string
  readonly verificationType: VerificationType
  readonly verifiedDate: Date
  readonly maskedId: string
  readonly dashboardUrl: string
}

/**
 * Get verification type display name and description
 */
function getVerificationTypeInfo(type: VerificationType): {
  name: string
  fullName: string
  description: string
} {
  switch (type) {
    case 'BVN':
      return {
        name: 'BVN',
        fullName: 'Bank Verification Number',
        description: 'Your Bank Verification Number has been verified against the national database.',
      }
    case 'NIN':
      return {
        name: 'NIN',
        fullName: 'National Identification Number',
        description: 'Your National Identification Number has been verified against the NIMC database.',
      }
    case 'BVN_NIN':
      return {
        name: 'BVN & NIN',
        fullName: 'Bank Verification Number & National Identification Number',
        description: 'Both your BVN and NIN have been verified and linked to your account.',
      }
  }
}

/**
 * Generate identity verified email HTML
 */
export function identityVerifiedEmail(data: IdentityVerifiedEmailData): string {
  const typeInfo = getVerificationTypeInfo(data.verificationType)

  const formattedDate = data.verifiedDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const content = `
    <h1>Identity Verified Successfully</h1>

    <p>Hi ${data.firstName},</p>

    <p>Great news! Your identity has been successfully verified. You now have access to enhanced features and services.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #166534; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            &#10003; Identity Verification Complete
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Verification Type</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right; font-weight: 600;">
                ${typeInfo.name}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">Full Name</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right;">
                ${typeInfo.fullName}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7;">
                <span style="color: #6B7280;">ID Number</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid #dcfce7; text-align: right; font-family: monospace;">
                ${data.maskedId}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Verified On</span>
              </td>
              <td style="padding: 8px 0; text-align: right;">
                ${formattedDate}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p>${typeInfo.description}</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #1e40af; font-weight: 600; margin: 0 0 8px;">
            What this means for you:
          </p>
          <ul style="margin: 0; padding-left: 20px; color: #1e40af;">
            <li style="margin-bottom: 8px;">Higher transaction limits</li>
            <li style="margin-bottom: 8px;">Access to premium features</li>
            <li style="margin-bottom: 8px;">Faster document verification</li>
            <li style="margin-bottom: 0;">Enhanced account security</li>
          </ul>
        </td>
      </tr>
    </table>

    <p class="text-center">
      <a href="${data.dashboardUrl}" class="button">Go to Dashboard</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 16px;">
      Your identity verification is now complete. If you have any questions or concerns, please contact our support team.
    </p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Your ${typeInfo.name} verification is complete - Identity verified successfully`,
    content,
  })
}
