/**
 * Branding Configuration Mapper
 *
 * Converts between domain, persistence, and DTO layers for branding configuration.
 */

import type { BrandingConfig } from '@/domain/shared/branding/repositories/branding-config-repository'
import { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'
import { FontConfig } from '@/domain/shared/branding/value-objects/font-config'
import { FaviconSpec } from '@/domain/shared/branding/value-objects/favicon-spec'
import { PlacementRule, type PlacementLocation } from '@/domain/shared/branding/value-objects/placement-rule'
import { LogoSpec, LogoVariant } from '@/domain/shared/branding/value-objects/logo-spec'
import { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'
import { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'
import { Result } from '@/domain/shared/types/result'

/**
 * Persistence data structure (matches database schema)
 */
export interface BrandingConfigPersistenceData {
  id: string
  colors: {
    primary: string
    secondary?: string
    accent?: string
    background: string
    text: string
    muted: string
  }
  fonts: {
    primary: string
    secondary?: string
    mono?: string
  }
  logo_base_path: string
  favicon_config: {
    sizes: Array<{ width: number; height: number; path: string }>
    appleTouchIcon?: string
    manifestPath?: string
  }
  placement_rules: Array<{
    context: string
    location: string
    size: { width: number; height: number }
    variant: string
    showText: boolean
  }>
  email_branding?: {
    headerLogo: { path: string; width: number; height: number }
    footerLogo: { path: string; width: number; height: number }
    primaryColor: string
    buttonColor: string
    buttonTextColor: string
    fontFamily: string
    fontSize: string
  }
  pdf_branding?: {
    header: { enabled: boolean; logo: { path: string; width: number; height: number } }
    footer: { enabled: boolean; text: string }
    watermark: { enabled: boolean; text: string; opacity: number }
    primaryColor: string
    secondaryColor: string
    fontFamily: string
  }
  error_page_branding?: {
    logo: { path: string; width: number; height: number; altText: string; variant: string }
    primaryColor: string
    secondaryColor: string
  }
  created_at: string
  updated_at: string
}

/**
 * Mapper for branding configuration
 */
export class BrandingConfigMapper {
  /**
   * Convert persistence data to domain model
   */
  static toDomain(data: BrandingConfigPersistenceData): BrandingConfig {
    // Map colors
    const colorResult = ColorPalette.create({
      primary: data.colors.primary,
      secondary: data.colors.secondary,
      accent: data.colors.accent,
      background: data.colors.background,
      text: data.colors.text,
      muted: data.colors.muted,
    })
    if (!Result.isOk(colorResult)) {
      throw new Error(`Invalid color palette: ${colorResult.error.message}`)
    }

    // Map fonts
    const fontResult = FontConfig.create({
      primary: data.fonts.primary,
      secondary: data.fonts.secondary,
      mono: data.fonts.mono,
    })
    if (!Result.isOk(fontResult)) {
      throw new Error(`Invalid font config: ${fontResult.error.message}`)
    }

    // Map favicon
    const faviconResult = FaviconSpec.create({
      sizes: data.favicon_config.sizes,
      appleTouchIcon: data.favicon_config.appleTouchIcon,
      manifestPath: data.favicon_config.manifestPath,
    })
    if (!Result.isOk(faviconResult)) {
      throw new Error(`Invalid favicon spec: ${faviconResult.error.message}`)
    }

    // Map placement rules
    const placementRules = data.placement_rules.map((rule) => {
      // Type assertions needed because data comes from database
      // Validate and assert types from database strings
      const context = rule.context as BrandingContextType
      const location = rule.location as PlacementLocation
      const variant = rule.variant as LogoVariant
      
      const ruleResult = PlacementRule.create({
        context,
        location,
        size: rule.size,
        variant,
        showText: rule.showText,
      })
      if (!Result.isOk(ruleResult)) {
        throw new Error(`Invalid placement rule: ${ruleResult.error.message}`)
      }
      return ruleResult.value
    })

    // Map email branding
    let emailBranding: EmailBrandingSpec
    if (data.email_branding) {
      const emailResult = EmailBrandingSpec.create(data.email_branding)
      if (!Result.isOk(emailResult)) {
        throw new Error(`Invalid email branding: ${emailResult.error.message}`)
      }
      emailBranding = emailResult.value
    } else {
      // Use defaults if not provided
      emailBranding = EmailBrandingSpec.fromTrusted({
        headerLogo: { path: '/logo.svg', width: 120, height: 40 },
        footerLogo: { path: '/logo.svg', width: 100, height: 33 },
        primaryColor: '#053195',
        buttonColor: '#053195',
        buttonTextColor: '#FFFFFF',
        fontFamily: 'Inter, sans-serif',
        fontSize: '16px',
      })
    }

    // Map PDF branding
    let pdfBranding: PDFBrandingSpec
    if (data.pdf_branding) {
      const pdfResult = PDFBrandingSpec.create(data.pdf_branding)
      if (!Result.isOk(pdfResult)) {
        throw new Error(`Invalid PDF branding: ${pdfResult.error.message}`)
      }
      pdfBranding = pdfResult.value
    } else {
      // Use defaults if not provided
      pdfBranding = PDFBrandingSpec.fromTrusted({
        header: { enabled: true, logo: { path: '/logo.svg', width: 80, height: 26 } },
        footer: { enabled: true, text: 'Doculet - Document Verification Platform' },
        watermark: { enabled: false, text: 'DOCULET', opacity: 0.1 },
        primaryColor: '#053195',
        secondaryColor: '#6B7280',
        fontFamily: 'Inter',
      })
    }

    // Map error page branding
    let errorPageBranding: { logo: LogoSpec; primaryColor: string; secondaryColor: string }
    if (data.error_page_branding) {
      const logoResult = LogoSpec.create({
        path: data.error_page_branding.logo.path,
        width: data.error_page_branding.logo.width,
        height: data.error_page_branding.logo.height,
        altText: data.error_page_branding.logo.altText,
        variant: data.error_page_branding.logo.variant as LogoVariant,
      })
      if (!Result.isOk(logoResult)) {
        throw new Error(`Invalid error page logo: ${logoResult.error.message}`)
      }
      errorPageBranding = {
        logo: logoResult.value,
        primaryColor: data.error_page_branding.primaryColor,
        secondaryColor: data.error_page_branding.secondaryColor,
      }
    } else {
      // Use defaults if not provided
      const defaultLogo = LogoSpec.fromTrusted({
        path: '/logo.svg',
        width: 120,
        height: 40,
        altText: 'Doculet',
        variant: LogoVariant.DEFAULT,
      })
      errorPageBranding = {
        logo: defaultLogo,
        primaryColor: '#053195',
        secondaryColor: '#6B7280',
      }
    }

    return {
      colors: colorResult.value,
      fonts: fontResult.value,
      logoBasePath: data.logo_base_path,
      faviconSpec: faviconResult.value,
      placementRules,
      emailBranding,
      pdfBranding,
      errorPageBranding,
    }
  }

  /**
   * Convert domain model to persistence data
   */
  static toPersistence(config: BrandingConfig): Omit<BrandingConfigPersistenceData, 'id' | 'created_at' | 'updated_at'> {
    return {
      colors: {
        primary: config.colors.primary,
        secondary: config.colors.secondary,
        accent: config.colors.accent,
        background: config.colors.background,
        text: config.colors.text,
        muted: config.colors.muted,
      },
      fonts: {
        primary: config.fonts.primary,
        secondary: config.fonts.secondary,
        mono: config.fonts.mono,
      },
      logo_base_path: config.logoBasePath,
      favicon_config: {
        sizes: config.faviconSpec.sizes.map((size) => ({
          width: size.width,
          height: size.height,
          path: size.path,
        })),
        appleTouchIcon: config.faviconSpec.appleTouchIcon,
        manifestPath: config.faviconSpec.manifestPath,
      },
      placement_rules: config.placementRules.map((rule) => ({
        context: rule.context,
        location: rule.location,
        size: { ...rule.size },
        variant: rule.variant,
        showText: rule.showText,
      })),
      email_branding: {
        headerLogo: { ...config.emailBranding.headerLogo },
        footerLogo: { ...config.emailBranding.footerLogo },
        primaryColor: config.emailBranding.primaryColor,
        buttonColor: config.emailBranding.buttonColor,
        buttonTextColor: config.emailBranding.buttonTextColor,
        fontFamily: config.emailBranding.fontFamily,
        fontSize: config.emailBranding.fontSize,
      },
      pdf_branding: {
        header: {
          enabled: config.pdfBranding.header.enabled,
          logo: { ...config.pdfBranding.header.logo },
        },
        footer: {
          enabled: config.pdfBranding.footer.enabled,
          text: config.pdfBranding.footer.text,
        },
        watermark: {
          enabled: config.pdfBranding.watermark.enabled,
          text: config.pdfBranding.watermark.text,
          opacity: config.pdfBranding.watermark.opacity,
        },
        primaryColor: config.pdfBranding.primaryColor,
        secondaryColor: config.pdfBranding.secondaryColor,
        fontFamily: config.pdfBranding.fontFamily,
      },
      error_page_branding: {
        logo: {
          path: config.errorPageBranding.logo.path,
          width: config.errorPageBranding.logo.width,
          height: config.errorPageBranding.logo.height,
          altText: config.errorPageBranding.logo.altText,
          variant: config.errorPageBranding.logo.variant,
        },
        primaryColor: config.errorPageBranding.primaryColor,
        secondaryColor: config.errorPageBranding.secondaryColor,
      },
    }
  }
}

