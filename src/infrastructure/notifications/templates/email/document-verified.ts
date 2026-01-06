/**
 * Document Verified Email Template
 *
 * Sent when a document has been successfully verified.
 */

import { baseLayout } from './base-layout'

export interface DocumentVerifiedEmailData {
  readonly firstName: string
  readonly documentName: string
  readonly documentType: string
  readonly verificationTier: 'ai_only' | 'bank_confirmed' | 'full'
  readonly verifiedAt: Date
  readonly viewDocumentUrl: string
}

/**
 * Generate document verified email HTML
 */
export function documentVerifiedEmail(data: DocumentVerifiedEmailData): string {
  const tierLabels = {
    ai_only: 'AI Verified',
    bank_confirmed: 'Bank Confirmed',
    full: 'Fully Verified',
  }

  const tierDescriptions = {
    ai_only: 'Your document has been analyzed by our AI system and passed initial verification.',
    bank_confirmed: 'Your document has been verified against your bank records.',
    full: 'Your document has undergone complete verification including AI analysis and bank confirmation.',
  }

  const formattedDate = data.verifiedAt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const content = `
    <h1>Document Verified Successfully</h1>

    <p>Hi ${data.firstName},</p>

    <p>Great news! Your document has been successfully verified.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #166534; font-weight: 600; margin: 0 0 12px;">
            &#10003; Verification Complete
          </p>
          <p style="margin: 0 0 8px;"><strong>Document:</strong> ${data.documentName}</p>
          <p style="margin: 0 0 8px;"><strong>Type:</strong> ${data.documentType}</p>
          <p style="margin: 0 0 8px;"><strong>Verification Level:</strong> ${tierLabels[data.verificationTier]}</p>
          <p style="margin: 0;"><strong>Verified On:</strong> ${formattedDate}</p>
        </td>
      </tr>
    </table>

    <p>${tierDescriptions[data.verificationTier]}</p>

    <p class="text-center">
      <a href="${data.viewDocumentUrl}" class="button">View Document</a>
    </p>

    <p class="mt-4">You can now use this verified document for your applications and sponsorship requests.</p>

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Your ${data.documentType} has been verified successfully`,
    content,
  })
}
