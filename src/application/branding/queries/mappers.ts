/**
 * Branding Mappers
 *
 * Maps domain entities to DTOs for the application layer.
 */

import type { BrandingConfig } from '@/domain/shared/branding/repositories/branding-config-repository'
import type { LogoSpec } from '@/domain/shared/branding/value-objects/logo-spec'
import type { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import type { PlacementRule, PlacementLocation } from '@/domain/shared/branding/value-objects/placement-rule'
import type { FaviconSpec } from '@/domain/shared/branding/value-objects/favicon-spec'
import type { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'
import type { FontConfig } from '@/domain/shared/branding/value-objects/font-config'
import type { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'
import type { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'
import type {
  BrandingConfigDTO,
  ColorPaletteDTO,
  FontConfigDTO,
  FaviconSpecDTO,
  LogoConfigDTO,
  PlacementRuleDTO,
  FaviconMetadataDTO,
  EmailBrandingDTO,
  PDFBrandingDTO,
  EmailSignatureDTO,
} from '../dto'

/**
 * Map ColorPalette to DTO
 */
export function mapColorPaletteToDTO(palette: ColorPalette): ColorPaletteDTO {
  return {
    primary: palette.primary,
    secondary: palette.secondary,
    accent: palette.accent,
    background: palette.background,
    text: palette.text,
    muted: palette.muted,
  }
}

/**
 * Map FontConfig to DTO
 */
export function mapFontConfigToDTO(fonts: FontConfig): FontConfigDTO {
  return {
    primary: fonts.primary,
    secondary: fonts.secondary,
    mono: fonts.mono,
  }
}

/**
 * Map FaviconSpec to DTO
 */
export function mapFaviconSpecToDTO(favicon: FaviconSpec): FaviconSpecDTO {
  return {
    sizes: favicon.sizes.map((size) => ({
      width: size.width,
      height: size.height,
      path: size.path,
    })),
    appleTouchIcon: favicon.appleTouchIcon,
    manifestPath: favicon.manifestPath,
  }
}

/**
 * Map LogoSpec to DTO
 */
export function mapLogoSpecToDTO(
  logo: LogoSpec,
  context?: BrandingContextType,
  location?: PlacementLocation
): LogoConfigDTO {
  return {
    path: logo.path,
    width: logo.width,
    height: logo.height,
    altText: logo.altText,
    variant: logo.variant,
    context,
    location,
  }
}

/**
 * Map PlacementRule to DTO
 */
export function mapPlacementRuleToDTO(rule: PlacementRule): PlacementRuleDTO {
  return {
    context: rule.context,
    location: rule.location,
    size: { ...rule.size },
    variant: rule.variant,
    showText: rule.showText,
  }
}

/**
 * Map BrandingConfig to DTO
 */
export function mapBrandingConfigToDTO(config: BrandingConfig): BrandingConfigDTO {
  return {
    colors: mapColorPaletteToDTO(config.colors),
    fonts: mapFontConfigToDTO(config.fonts),
    logoBasePath: config.logoBasePath,
    favicon: mapFaviconSpecToDTO(config.faviconSpec),
    placementRules: config.placementRules.map(mapPlacementRuleToDTO),
  }
}

/**
 * Map FaviconSpec to Next.js metadata format
 */
export function mapFaviconSpecToMetadata(favicon: FaviconSpec): FaviconMetadataDTO {
  return favicon.getMetadata()
}

/**
 * Map EmailBrandingSpec to DTO
 */
export function mapEmailBrandingToDTO(branding: EmailBrandingSpec): EmailBrandingDTO {
  return {
    headerLogo: { ...branding.headerLogo },
    footerLogo: { ...branding.footerLogo },
    primaryColor: branding.primaryColor,
    buttonColor: branding.buttonColor,
    buttonTextColor: branding.buttonTextColor,
    fontFamily: branding.fontFamily,
    fontSize: branding.fontSize,
  }
}

/**
 * Map PDFBrandingSpec to DTO
 */
export function mapPDFBrandingToDTO(branding: PDFBrandingSpec): PDFBrandingDTO {
  return {
    header: {
      enabled: branding.header.enabled,
      logo: { ...branding.header.logo },
    },
    footer: {
      enabled: branding.footer.enabled,
      text: branding.footer.text,
    },
    watermark: {
      enabled: branding.watermark.enabled,
      text: branding.watermark.text,
      opacity: branding.watermark.opacity,
    },
    primaryColor: branding.primaryColor,
    secondaryColor: branding.secondaryColor,
    fontFamily: branding.fontFamily,
  }
}

/**
 * Generate email signature HTML
 */
export function generateEmailSignature(
  branding: EmailBrandingSpec,
  userName: string,
  userTitle?: string,
  userEmail?: string,
  userPhone?: string
): EmailSignatureDTO {
  const logoUrl = branding.footerLogo.path.startsWith('http')
    ? branding.footerLogo.path
    : `${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}${branding.footerLogo.path}`

  const html = `
    <table cellpadding="0" cellspacing="0" border="0" style="font-family: ${branding.fontFamily}; font-size: ${branding.fontSize}; color: #1A1A1A;">
      <tr>
        <td style="padding-right: 16px; vertical-align: top;">
          <img src="${logoUrl}" alt="Doculet" width="${branding.footerLogo.width}" height="${branding.footerLogo.height}" style="display: block;" />
        </td>
        <td style="vertical-align: top; border-left: 2px solid ${branding.primaryColor}; padding-left: 16px;">
          <div style="font-weight: 600; color: ${branding.primaryColor}; margin-bottom: 4px;">${userName}</div>
          ${userTitle ? `<div style="color: #6B7280; margin-bottom: 8px;">${userTitle}</div>` : ''}
          ${userEmail ? `<div style="margin-bottom: 2px;"><a href="mailto:${userEmail}" style="color: ${branding.primaryColor}; text-decoration: none;">${userEmail}</a></div>` : ''}
          ${userPhone ? `<div style="margin-bottom: 2px;"><a href="tel:${userPhone}" style="color: ${branding.primaryColor}; text-decoration: none;">${userPhone}</a></div>` : ''}
          <div style="margin-top: 8px; font-size: 12px; color: #6B7280;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.dev'}" style="color: ${branding.primaryColor}; text-decoration: none;">doculet.dev</a>
          </div>
        </td>
      </tr>
    </table>
  `.trim()

  // Plain text version
  const text = [
    userName,
    userTitle,
    userEmail,
    userPhone,
    'doculet.dev',
  ]
    .filter(Boolean)
    .join('\n')

  return { html, text }
}

