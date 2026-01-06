/**
 * Email Branding Service
 *
 * Infrastructure service for generating branded email components.
 */

import type { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'
import type { LogoSpec } from '@/domain/shared/branding/value-objects/logo-spec'
import type { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'
import type { FontConfig } from '@/domain/shared/branding/value-objects/font-config'

export interface SocialLink {
  name: string
  url: string
  icon?: string
}

export class EmailBrandingService {
  /**
   * Get branded email header HTML
   */
  getBrandedHeader(logo: LogoSpec, _branding: EmailBrandingSpec): string {
    const logoUrl = logo.path.startsWith('http')
      ? logo.path
      : `${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}${logo.path}`

    return `
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; padding: 24px 0;">
        <tr>
          <td align="center">
            <table cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%;">
              <tr>
                <td align="left">
                  <img src="${logoUrl}" alt="${logo.altText}" width="${logo.width}" height="${logo.height}" style="display: block; max-width: ${logo.width}px;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `.trim()
  }

  /**
   * Get branded email footer HTML
   */
  getBrandedFooter(
    branding: EmailBrandingSpec,
    colors: ColorPalette,
    socialLinks?: SocialLink[]
  ): string {
    const logoUrl = branding.footerLogo.path.startsWith('http')
      ? branding.footerLogo.path
      : `${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}${branding.footerLogo.path}`

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'
    const currentYear = new Date().getFullYear()

    const socialLinksHtml = socialLinks && socialLinks.length > 0
      ? `
        <tr>
          <td align="center" style="padding: 16px 0 8px 0;">
            ${socialLinks
              .map(
                (link) => `
              <a href="${link.url}" style="display: inline-block; margin: 0 8px; color: ${branding.primaryColor}; text-decoration: none;">
                ${link.icon || link.name}
              </a>
            `
              )
              .join('')}
          </td>
        </tr>
      `
      : ''

    return `
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${colors.background}; padding: 32px 0; margin-top: 32px; border-top: 1px solid ${colors.muted}20;">
        <tr>
          <td align="center">
            <table cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%;">
              ${socialLinksHtml}
              <tr>
                <td align="center" style="padding: 16px 0;">
                  <img src="${logoUrl}" alt="Doculet" width="${branding.footerLogo.width}" height="${branding.footerLogo.height}" style="display: block; margin: 0 auto; opacity: 0.8;" />
                </td>
              </tr>
              <tr>
                <td align="center" style="padding: 8px 0; font-family: ${branding.fontFamily}; font-size: 14px; color: ${colors.muted};">
                  <p style="margin: 0 0 4px 0;">&copy; ${currentYear} Doculet. All rights reserved.</p>
                  <p style="margin: 0;">
                    <a href="${appUrl}" style="color: ${branding.primaryColor}; text-decoration: none;">Visit our website</a> |
                    <a href="${appUrl}/privacy" style="color: ${branding.primaryColor}; text-decoration: none;">Privacy Policy</a> |
                    <a href="${appUrl}/terms" style="color: ${branding.primaryColor}; text-decoration: none;">Terms of Service</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `.trim()
  }

  /**
   * Get branded email button HTML
   */
  getBrandedButton(text: string, url: string, branding: EmailBrandingSpec): string {
    return `
      <table cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0;">
        <tr>
          <td align="center">
            <a href="${url}" style="${this.getButtonStyles(branding)}">
              ${text}
            </a>
          </td>
        </tr>
      </table>
    `.trim()
  }

  /**
   * Get button inline styles
   */
  private getButtonStyles(branding: EmailBrandingSpec): string {
    return `
      background-color: ${branding.buttonColor};
      color: ${branding.buttonTextColor};
      font-family: ${branding.fontFamily};
      font-size: ${branding.fontSize};
      font-weight: 600;
      padding: 12px 24px;
      border-radius: 6px;
      text-decoration: none;
      display: inline-block;
      line-height: 1.5;
    `.trim()
  }

  /**
   * Get email styles CSS
   */
  getEmailStyles(colors: ColorPalette, _fonts: FontConfig, branding: EmailBrandingSpec): string {
    return `
      body {
        font-family: ${branding.fontFamily};
        font-size: ${branding.fontSize};
        line-height: 1.6;
        color: ${colors.text};
        background-color: ${colors.background};
        margin: 0;
        padding: 0;
      }
      a {
        color: ${branding.primaryColor};
        text-decoration: none;
      }
      a:hover {
        text-decoration: underline;
      }
      .button {
        background-color: ${branding.buttonColor};
        color: ${branding.buttonTextColor};
        padding: 12px 24px;
        border-radius: 6px;
        text-decoration: none;
        display: inline-block;
        font-weight: 600;
      }
    `.trim()
  }
}

