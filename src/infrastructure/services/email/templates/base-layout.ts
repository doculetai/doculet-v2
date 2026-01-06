/**
 * Base Email Layout
 *
 * Responsive HTML email layout following email client best practices.
 * Uses inline styles for maximum email client compatibility.
 */

import type { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'
import type { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'

const BRAND_COLOR = '#053195' // Doculet brand blue from logo (fallback)
const TEXT_COLOR = '#1F2937' // Gray 800
const MUTED_COLOR = '#6B7280' // Gray 500
const BORDER_COLOR = '#E5E7EB' // Gray 200
const BG_COLOR = '#F9FAFB' // Gray 50

/**
 * Wrap email content in the base layout
 */
export function wrapInLayout(
  content: string,
  options?: {
    preheader?: string
    showLogo?: boolean
    showFooter?: boolean
    branding?: EmailBrandingSpec
    colors?: ColorPalette
  }
): string {
  const { preheader = '', showLogo = true, showFooter = true, branding, colors } = options || {}

  // Use branding if provided, otherwise fallback to defaults
  const brandColor = branding?.primaryColor ?? BRAND_COLOR
  const textColor = colors?.text ?? TEXT_COLOR
  const mutedColor = colors?.muted ?? MUTED_COLOR
  const bgColor = colors?.background ?? BG_COLOR
  const fontFamily = branding?.fontFamily ?? "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
  const fontSize = branding?.fontSize ?? '16px'

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>Doculet</title>
  <!--[if mso]>
  <style type="text/css">
    table { border-collapse: collapse; }
    td { font-family: Arial, sans-serif; }
  </style>
  <![endif]-->
  <style>
    @media only screen and (max-width: 600px) {
      .container { width: 100% !important; padding: 10px !important; }
      .content { padding: 20px !important; }
      .button { display: block !important; width: 100% !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; font-family: ${fontFamily}; font-size: ${fontSize}; line-height: 1.6; color: ${textColor}; background-color: ${bgColor};">
  ${preheader ? `<div style="display: none; max-height: 0; overflow: hidden; mso-hide: all;">${preheader}</div>` : ''}

  <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: ${bgColor};">
    <tr>
      <td align="center" style="padding: 40px 10px;">
        <table role="presentation" class="container" style="width: 100%; max-width: 600px; border-collapse: collapse;">

          ${showLogo ? `
          <!-- Logo -->
          <tr>
            <td align="center" style="padding-bottom: 30px;">
              ${branding && branding.headerLogo
                ? `<a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}" style="text-decoration: none;">
                    <img src="${branding.headerLogo.path.startsWith('http') ? branding.headerLogo.path : (process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev') + branding.headerLogo.path}" alt="Doculet" width="${branding.headerLogo.width}" height="${branding.headerLogo.height}" style="display: block; max-width: ${branding.headerLogo.width}px;" />
                  </a>`
                : `<a href="https://doculet.dev" style="text-decoration: none;">
                    <span style="font-size: 28px; font-weight: bold; color: ${brandColor};">Doculet</span>
                  </a>`
              }
            </td>
          </tr>
          ` : ''}

          <!-- Main Content Card -->
          <tr>
            <td>
              <table role="presentation" class="content" style="width: 100%; border-collapse: collapse; background-color: #FFFFFF; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);">
                <tr>
                  <td style="padding: 40px;">
                    ${content}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${showFooter ? `
          <!-- Footer -->
          <tr>
            <td style="padding-top: 30px; text-align: center;">
              ${branding && branding.footerLogo
                ? `<img src="${branding.footerLogo.path.startsWith('http') ? branding.footerLogo.path : (process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev') + branding.footerLogo.path}" alt="Doculet" width="${branding.footerLogo.width}" height="${branding.footerLogo.height}" style="display: block; margin: 0 auto 16px auto; opacity: 0.8;" />`
                : ''
              }
              <p style="margin: 0 0 10px 0; font-size: 14px; color: ${mutedColor};">
                This email was sent by Doculet
              </p>
              <p style="margin: 0; font-size: 12px; color: ${mutedColor};">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}/privacy" style="color: ${brandColor}; text-decoration: underline;">Privacy Policy</a>
                &nbsp;&bull;&nbsp;
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}/terms" style="color: ${brandColor}; text-decoration: underline;">Terms of Service</a>
              </p>
              <p style="margin: 10px 0 0 0; font-size: 12px; color: ${mutedColor};">
                &copy; ${new Date().getFullYear()} Doculet. All rights reserved.
              </p>
            </td>
          </tr>
          ` : ''}

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

/**
 * Create a styled heading
 */
export function heading(text: string, level: 1 | 2 | 3 = 1, _branding?: EmailBrandingSpec, colors?: ColorPalette): string {
  const sizes = {
    1: '24px',
    2: '20px',
    3: '18px',
  }
  const margins = {
    1: '0 0 20px 0',
    2: '0 0 16px 0',
    3: '0 0 12px 0',
  }
  const textColor = colors?.text ?? TEXT_COLOR
  return `<h${level} style="margin: ${margins[level]}; font-size: ${sizes[level]}; font-weight: 600; color: ${textColor};">${text}</h${level}>`
}

/**
 * Create a styled paragraph
 */
export function paragraph(text: string, muted = false, colors?: ColorPalette): string {
  const mutedColor = colors?.muted ?? MUTED_COLOR
  const textColor = colors?.text ?? TEXT_COLOR
  const color = muted ? mutedColor : textColor
  return `<p style="margin: 0 0 16px 0; color: ${color};">${text}</p>`
}

/**
 * Create a primary action button
 */
export function button(text: string, url: string, branding?: EmailBrandingSpec): string {
  const buttonColor = branding?.buttonColor ?? BRAND_COLOR
  const buttonTextColor = branding?.buttonTextColor ?? '#FFFFFF'
  return `<table role="presentation" style="margin: 20px 0;">
  <tr>
    <td>
      <a href="${url}" class="button" style="display: inline-block; padding: 14px 28px; background-color: ${buttonColor}; color: ${buttonTextColor}; text-decoration: none; font-weight: 600; border-radius: 6px; text-align: center;">
        ${text}
      </a>
    </td>
  </tr>
</table>`
}

/**
 * Create a secondary (outline) button
 */
export function buttonSecondary(text: string, url: string, branding?: EmailBrandingSpec): string {
  const brandColor = branding?.primaryColor ?? BRAND_COLOR
  return `<table role="presentation" style="margin: 20px 0;">
  <tr>
    <td>
      <a href="${url}" class="button" style="display: inline-block; padding: 12px 24px; background-color: #FFFFFF; color: ${brandColor}; text-decoration: none; font-weight: 600; border-radius: 6px; text-align: center; border: 2px solid ${brandColor};">
        ${text}
      </a>
    </td>
  </tr>
</table>`
}

/**
 * Create a highlighted info box
 */
export function infoBox(content: string, branding?: EmailBrandingSpec): string {
  const brandColor = branding?.primaryColor ?? BRAND_COLOR
  return `<table role="presentation" style="width: 100%; margin: 20px 0;">
  <tr>
    <td style="padding: 16px 20px; background-color: #EFF6FF; border-left: 4px solid ${brandColor}; border-radius: 4px;">
      ${content}
    </td>
  </tr>
</table>`
}

/**
 * Create a warning/alert box
 */
export function warningBox(content: string): string {
  return `<table role="presentation" style="width: 100%; margin: 20px 0;">
  <tr>
    <td style="padding: 16px 20px; background-color: #FEF3C7; border-left: 4px solid #F59E0B; border-radius: 4px;">
      ${content}
    </td>
  </tr>
</table>`
}

/**
 * Create a success box
 */
export function successBox(content: string): string {
  return `<table role="presentation" style="width: 100%; margin: 20px 0;">
  <tr>
    <td style="padding: 16px 20px; background-color: #D1FAE5; border-left: 4px solid #10B981; border-radius: 4px;">
      ${content}
    </td>
  </tr>
</table>`
}

/**
 * Create a danger/error box
 */
export function dangerBox(content: string): string {
  return `<table role="presentation" style="width: 100%; margin: 20px 0;">
  <tr>
    <td style="padding: 16px 20px; background-color: #FEE2E2; border-left: 4px solid #EF4444; border-radius: 4px;">
      ${content}
    </td>
  </tr>
</table>`
}

/**
 * Create a divider
 */
export function divider(): string {
  return `<hr style="margin: 24px 0; border: none; border-top: 1px solid ${BORDER_COLOR};">`
}

/**
 * Create a key-value pair row
 */
export function keyValue(key: string, value: string, colors?: ColorPalette): string {
  const mutedColor = colors?.muted ?? MUTED_COLOR
  const textColor = colors?.text ?? TEXT_COLOR
  return `<table role="presentation" style="width: 100%; margin-bottom: 8px;">
  <tr>
    <td style="width: 40%; color: ${mutedColor}; font-size: 14px;">${key}</td>
    <td style="color: ${textColor}; font-weight: 500;">${value}</td>
  </tr>
</table>`
}
