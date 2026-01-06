/**
 * Email Signature Generator
 *
 * Generates branded HTML email signatures.
 */

import 'server-only'

import type { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'

export interface EmailSignatureData {
  userName: string
  userTitle?: string
  userEmail?: string
  userPhone?: string
  userWebsite?: string
}

export class EmailSignatureGenerator {
  /**
   * Generate HTML email signature
   */
  generate(data: EmailSignatureData, branding: EmailBrandingSpec): string {
    const logoUrl = branding.footerLogo.path.startsWith('http')
      ? branding.footerLogo.path
      : `${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}${branding.footerLogo.path}`

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'

    return `
      <table cellpadding="0" cellspacing="0" border="0" style="font-family: ${branding.fontFamily}; font-size: ${branding.fontSize}; color: #1A1A1A; max-width: 500px;">
        <tr>
          <td style="padding-right: 16px; vertical-align: top;">
            <img src="${logoUrl}" alt="Doculet" width="${branding.footerLogo.width}" height="${branding.footerLogo.height}" style="display: block;" />
          </td>
          <td style="vertical-align: top; border-left: 2px solid ${branding.primaryColor}; padding-left: 16px;">
            <div style="font-weight: 600; color: ${branding.primaryColor}; margin-bottom: 4px; font-size: 16px;">${data.userName}</div>
            ${data.userTitle ? `<div style="color: #6B7280; margin-bottom: 8px; font-size: 14px;">${data.userTitle}</div>` : ''}
            ${data.userEmail ? `<div style="margin-bottom: 2px; font-size: 13px;"><a href="mailto:${data.userEmail}" style="color: ${branding.primaryColor}; text-decoration: none;">${data.userEmail}</a></div>` : ''}
            ${data.userPhone ? `<div style="margin-bottom: 2px; font-size: 13px;"><a href="tel:${data.userPhone}" style="color: ${branding.primaryColor}; text-decoration: none;">${data.userPhone}</a></div>` : ''}
            ${data.userWebsite ? `<div style="margin-bottom: 2px; font-size: 13px;"><a href="${data.userWebsite}" style="color: ${branding.primaryColor}; text-decoration: none;">${data.userWebsite}</a></div>` : ''}
            <div style="margin-top: 8px; font-size: 11px; color: #6B7280;">
              <a href="${appUrl}" style="color: ${branding.primaryColor}; text-decoration: none;">doculet.dev</a>
            </div>
          </td>
        </tr>
      </table>
    `.trim()
  }

  /**
   * Generate plain text email signature
   */
  generatePlainText(data: EmailSignatureData): string {
    const lines: string[] = [data.userName]

    if (data.userTitle) {
      lines.push(data.userTitle)
    }

    if (data.userEmail) {
      lines.push(data.userEmail)
    }

    if (data.userPhone) {
      lines.push(data.userPhone)
    }

    if (data.userWebsite) {
      lines.push(data.userWebsite)
    }

    lines.push('')
    lines.push('doculet.dev')

    return lines.join('\n')
  }
}

