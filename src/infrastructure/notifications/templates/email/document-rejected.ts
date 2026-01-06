/**
 * Document Rejected Email Template
 *
 * Sent when a document has been rejected during verification.
 */

import { baseLayout } from './base-layout'

export interface DocumentRejectedEmailData {
  readonly firstName: string
  readonly documentName: string
  readonly documentType: string
  readonly rejectionReason: string
  readonly canResubmit: boolean
  readonly supportUrl: string
}

/**
 * Generate document rejected email HTML
 */
export function documentRejectedEmail(data: DocumentRejectedEmailData): string {
  const resubmitSection = data.canResubmit
    ? `
    <p class="mt-4">
      <a href="${data.supportUrl.replace('/support', '/documents')}" class="button">Resubmit Document</a>
    </p>
    <p style="color: #6B7280; font-size: 14px; margin-top: 16px;">
      Please review the rejection reason above and upload a new document that addresses the issue.
    </p>
    `
    : `
    <p style="color: #6B7280; font-size: 14px; margin-top: 16px;">
      Unfortunately, this document cannot be resubmitted. Please contact our support team for assistance.
    </p>
    <p class="mt-4">
      <a href="${data.supportUrl}" class="button-secondary">Contact Support</a>
    </p>
    `

  const content = `
    <h1>Document Verification Unsuccessful</h1>

    <p>Hi ${data.firstName},</p>

    <p>We regret to inform you that your document could not be verified.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: #991b1b; font-weight: 600; margin: 0 0 12px;">
            &#10007; Verification Failed
          </p>
          <p style="margin: 0 0 8px;"><strong>Document:</strong> ${data.documentName}</p>
          <p style="margin: 0 0 8px;"><strong>Type:</strong> ${data.documentType}</p>
          <p style="margin: 0 0 8px;"><strong>Reason:</strong> ${data.rejectionReason}</p>
          <p style="margin: 0;"><strong>Can Resubmit:</strong> ${data.canResubmit ? 'Yes' : 'No'}</p>
        </td>
      </tr>
    </table>

    ${resubmitSection}

    <p>Best regards,<br>The Doculet Team</p>
  `

  return baseLayout({
    previewText: `Your ${data.documentType} verification was unsuccessful`,
    content,
  })
}
