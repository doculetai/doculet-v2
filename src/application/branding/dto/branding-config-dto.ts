/**
 * Branding Configuration DTOs
 *
 * Data Transfer Objects for branding API responses.
 */

import type { LogoVariant } from '@/domain/shared/branding/value-objects/logo-spec'
import type { BrandingContextType } from '@/domain/shared/branding/value-objects/branding-context'
import type { PlacementLocation } from '@/domain/shared/branding/value-objects/placement-rule'

/**
 * Color Palette DTO
 */
export interface ColorPaletteDTO {
  primary: string
  secondary?: string
  accent?: string
  background: string
  text: string
  muted: string
}

/**
 * Font Configuration DTO
 */
export interface FontConfigDTO {
  primary: string
  secondary?: string
  mono?: string
}

/**
 * Favicon Size DTO
 */
export interface FaviconSizeDTO {
  width: number
  height: number
  path: string
}

/**
 * Favicon Specification DTO
 */
export interface FaviconSpecDTO {
  sizes: FaviconSizeDTO[]
  appleTouchIcon?: string
  manifestPath?: string
}

/**
 * Logo Configuration DTO
 */
export interface LogoConfigDTO {
  path: string
  width: number
  height: number
  altText: string
  variant: LogoVariant
  context?: BrandingContextType
  location?: PlacementLocation
}

/**
 * Placement Rule DTO
 */
export interface PlacementRuleDTO {
  context: BrandingContextType
  location: PlacementLocation
  size: { width: number; height: number }
  variant: LogoVariant
  showText: boolean
}

/**
 * Full Branding Configuration DTO
 */
export interface BrandingConfigDTO {
  colors: ColorPaletteDTO
  fonts: FontConfigDTO
  logoBasePath: string
  favicon: FaviconSpecDTO
  placementRules: PlacementRuleDTO[]
}

/**
 * Favicon Metadata DTO for Next.js metadata API
 */
export interface FaviconMetadataDTO {
  icons: Array<{ url: string; sizes?: string; type?: string }>
  apple?: Array<{ url: string; sizes: string; type: string }>
  manifest?: string
}

/**
 * Favicon Configuration DTO (alias for FaviconSpecDTO)
 */
export type FaviconConfigDTO = FaviconSpecDTO

/**
 * Email Branding DTO
 */
export interface EmailBrandingDTO {
  headerLogo: {
    path: string
    width: number
    height: number
  }
  footerLogo: {
    path: string
    width: number
    height: number
  }
  primaryColor: string
  buttonColor: string
  buttonTextColor: string
  fontFamily: string
  fontSize: string
}

/**
 * PDF Branding DTO
 */
export interface PDFBrandingDTO {
  header: {
    enabled: boolean
    logo: {
      path: string
      width: number
      height: number
    }
  }
  footer: {
    enabled: boolean
    text: string
  }
  watermark: {
    enabled: boolean
    text: string
    opacity: number
  }
  primaryColor: string
  secondaryColor: string
  fontFamily: string
}

/**
 * Email Signature DTO
 */
export interface EmailSignatureDTO {
  html: string
  text: string
}

