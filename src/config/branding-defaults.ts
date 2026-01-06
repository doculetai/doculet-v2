/**
 * Branding Defaults Configuration
 *
 * Default branding configuration used when database config doesn't exist.
 * This ensures the app works without requiring database setup.
 */

import type { BrandingConfig } from '@/domain/shared/branding/repositories/branding-config-repository'
import { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'
import { FontConfig } from '@/domain/shared/branding/value-objects/font-config'
import { FaviconSpec } from '@/domain/shared/branding/value-objects/favicon-spec'
import { PlacementRule } from '@/domain/shared/branding/value-objects/placement-rule'
import { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import { LogoVariant, LogoSpec } from '@/domain/shared/branding/value-objects/logo-spec'
import { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'
import { PDFBrandingSpec } from '@/domain/shared/branding/value-objects/pdf-branding'

/**
 * Get default branding configuration
 */
export function getDefaultBrandingConfig(): BrandingConfig {
  const colors = ColorPalette.fromTrusted({
    primary: '#053195',
    background: '#FFFFFF',
    text: '#1A1A1A',
    muted: '#6B7280',
  })

  const fonts = FontConfig.fromTrusted({
    primary: 'Inter',
    mono: 'IBM Plex Mono',
  })

  const favicon = FaviconSpec.fromTrusted({
    sizes: [
      { width: 16, height: 16, path: '/favicon-16x16.png' },
      { width: 32, height: 32, path: '/favicon-32x32.png' },
      { width: 192, height: 192, path: '/favicon-192x192.png' },
      { width: 512, height: 512, path: '/favicon-512x512.png' },
    ],
    appleTouchIcon: '/apple-touch-icon.png',
    manifestPath: '/manifest.json',
  })

  const placementRules = [
    // Marketing
    PlacementRule.fromTrusted({
      context: BrandingContextType.MARKETING,
      location: 'header',
      size: { width: 32, height: 32 },
      variant: LogoVariant.DEFAULT,
      showText: true,
    }),
    PlacementRule.fromTrusted({
      context: BrandingContextType.MARKETING,
      location: 'footer',
      size: { width: 32, height: 32 },
      variant: LogoVariant.DEFAULT,
      showText: true,
    }),
    // Auth
    PlacementRule.fromTrusted({
      context: BrandingContextType.AUTH,
      location: 'header',
      size: { width: 32, height: 32 },
      variant: LogoVariant.INVERTED,
      showText: true,
    }),
    // Dashboard
    PlacementRule.fromTrusted({
      context: BrandingContextType.DASHBOARD,
      location: 'sidebar',
      size: { width: 32, height: 32 },
      variant: LogoVariant.DEFAULT,
      showText: true,
    }),
    // Onboarding
    PlacementRule.fromTrusted({
      context: BrandingContextType.ONBOARDING,
      location: 'header',
      size: { width: 32, height: 32 },
      variant: LogoVariant.DEFAULT,
      showText: true,
    }),
    // Public
    PlacementRule.fromTrusted({
      context: BrandingContextType.PUBLIC,
      location: 'header',
      size: { width: 32, height: 32 },
      variant: LogoVariant.DEFAULT,
      showText: true,
    }),
    // Error
    PlacementRule.fromTrusted({
      context: BrandingContextType.ERROR,
      location: 'header',
      size: { width: 32, height: 32 },
      variant: LogoVariant.DEFAULT,
      showText: true,
    }),
  ]

  const emailBranding = EmailBrandingSpec.fromTrusted({
    headerLogo: {
      path: '/logo.svg',
      width: 120,
      height: 40,
    },
    footerLogo: {
      path: '/logo.svg',
      width: 100,
      height: 33,
    },
    primaryColor: '#053195',
    buttonColor: '#053195',
    buttonTextColor: '#FFFFFF',
    fontFamily: 'Inter, sans-serif',
    fontSize: '16px',
  })

  const pdfBranding = PDFBrandingSpec.fromTrusted({
    header: {
      enabled: true,
      logo: {
        path: '/logo.svg',
        width: 80,
        height: 26,
      },
    },
    footer: {
      enabled: true,
      text: 'Doculet - Document Verification Platform',
    },
    watermark: {
      enabled: false,
      text: 'DOCULET',
      opacity: 0.1,
    },
    primaryColor: '#053195',
    secondaryColor: '#6B7280',
    fontFamily: 'Inter',
  })

  const errorPageLogo = LogoSpec.fromTrusted({
    path: '/logo.svg',
    width: 120,
    height: 40,
    altText: 'Doculet',
    variant: LogoVariant.DEFAULT,
  })

  return {
    colors,
    fonts,
    logoBasePath: '/logo.svg',
    faviconSpec: favicon,
    placementRules,
    emailBranding,
    pdfBranding,
    errorPageBranding: {
      logo: errorPageLogo,
      primaryColor: '#053195',
      secondaryColor: '#6B7280',
    },
  }
}

