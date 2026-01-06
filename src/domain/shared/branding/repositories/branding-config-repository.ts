/**
 * Branding Configuration Repository Interface
 *
 * Repository interface for branding configuration persistence.
 * Implementation belongs in infrastructure layer.
 */

import type { BrandingContext } from '../value-objects/branding-context'
import type { LogoSpec } from '../value-objects/logo-spec'
import type { FaviconSpec } from '../value-objects/favicon-spec'
import type { ColorPalette } from '../value-objects/color-palette'
import type { FontConfig } from '../value-objects/font-config'
import type { PlacementRule } from '../value-objects/placement-rule'
import type { EmailBrandingSpec } from '../value-objects/email-branding'
import type { PDFBrandingSpec } from '../value-objects/pdf-branding'

/**
 * Branding Configuration Aggregate
 */
export interface BrandingConfig {
  colors: ColorPalette
  fonts: FontConfig
  logoBasePath: string
  faviconSpec: FaviconSpec
  placementRules: PlacementRule[]
  emailBranding: EmailBrandingSpec
  pdfBranding: PDFBrandingSpec
  errorPageBranding: {
    logo: LogoSpec
    primaryColor: string
    secondaryColor: string
  }
}

/**
 * Repository interface for branding configuration
 */
export interface IBrandingConfigRepository {
  /**
   * Get full branding configuration
   */
  getConfig(): Promise<BrandingConfig | null>

  /**
   * Save branding configuration
   */
  saveConfig(config: BrandingConfig): Promise<void>

  /**
   * Get logo spec for a specific context and location
   */
  getLogoSpec(context: BrandingContext, location: 'header' | 'footer' | 'sidebar'): Promise<LogoSpec | null>

  /**
   * Get favicon specification
   */
  getFaviconSpec(): Promise<FaviconSpec | null>
}

