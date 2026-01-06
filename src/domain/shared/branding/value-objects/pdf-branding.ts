/**
 * PDF Branding Specification Value Object
 *
 * Immutable value object representing PDF branding configuration.
 */

import { Result } from '../../types/result'
import { ValidationError } from '../../errors/domain-errors'

export interface PDFHeaderConfig {
  enabled: boolean
  logo: {
    path: string
    width: number
    height: number
  }
}

export interface PDFFooterConfig {
  enabled: boolean
  text: string
}

export interface PDFWatermarkConfig {
  enabled: boolean
  text: string
  opacity: number
}

export interface PDFBrandingSpecProps {
  header: PDFHeaderConfig
  footer: PDFFooterConfig
  watermark: PDFWatermarkConfig
  primaryColor: string
  secondaryColor: string
  fontFamily: string
}

export class PDFBrandingSpec {
  private readonly _header: PDFHeaderConfig
  private readonly _footer: PDFFooterConfig
  private readonly _watermark: PDFWatermarkConfig
  private readonly _primaryColor: string
  private readonly _secondaryColor: string
  private readonly _fontFamily: string

  private constructor(props: PDFBrandingSpecProps) {
    this._header = { ...props.header, logo: { ...props.header.logo } }
    this._footer = { ...props.footer }
    this._watermark = { ...props.watermark }
    this._primaryColor = props.primaryColor
    this._secondaryColor = props.secondaryColor
    this._fontFamily = props.fontFamily
  }

  get header(): PDFHeaderConfig {
    return { ...this._header, logo: { ...this._header.logo } }
  }

  get footer(): PDFFooterConfig {
    return { ...this._footer }
  }

  get watermark(): PDFWatermarkConfig {
    return { ...this._watermark }
  }

  get primaryColor(): string {
    return this._primaryColor
  }

  get secondaryColor(): string {
    return this._secondaryColor
  }

  get fontFamily(): string {
    return this._fontFamily
  }

  /**
   * Create a PDFBrandingSpec with validation
   */
  static create(props: PDFBrandingSpecProps): Result<PDFBrandingSpec, ValidationError> {
    // Validate header logo if enabled
    if (props.header.enabled) {
      if (!props.header.logo || !props.header.logo.path || props.header.logo.path.trim().length === 0) {
        return Result.fail(new ValidationError('Header logo path is required when header is enabled', 'header'))
      }

      if (props.header.logo.width <= 0 || props.header.logo.height <= 0) {
        return Result.fail(new ValidationError('Header logo dimensions must be greater than 0', 'header'))
      }
    }

    // Validate footer text if enabled
    if (props.footer.enabled) {
      if (!props.footer.text || props.footer.text.trim().length === 0) {
        return Result.fail(new ValidationError('Footer text is required when footer is enabled', 'footer'))
      }
    }

    // Validate watermark if enabled
    if (props.watermark.enabled) {
      if (!props.watermark.text || props.watermark.text.trim().length === 0) {
        return Result.fail(new ValidationError('Watermark text is required when watermark is enabled', 'watermark'))
      }

      if (props.watermark.opacity < 0 || props.watermark.opacity > 1) {
        return Result.fail(new ValidationError('Watermark opacity must be between 0 and 1', 'watermark'))
      }
    }

    // Validate colors (hex format)
    const hexColorPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/

    if (!hexColorPattern.test(props.primaryColor)) {
      return Result.fail(new ValidationError('Primary color must be a valid hex color', 'primaryColor'))
    }

    if (!hexColorPattern.test(props.secondaryColor)) {
      return Result.fail(new ValidationError('Secondary color must be a valid hex color', 'secondaryColor'))
    }

    // Validate font family
    if (!props.fontFamily || props.fontFamily.trim().length === 0) {
      return Result.fail(new ValidationError('Font family is required', 'fontFamily'))
    }

    return Result.ok(new PDFBrandingSpec(props))
  }

  /**
   * Create from trusted source (already validated)
   */
  static fromTrusted(props: PDFBrandingSpecProps): PDFBrandingSpec {
    return new PDFBrandingSpec(props)
  }

  /**
   * Get RGB color values for PDF (pdf-lib uses RGB 0-1 range)
   */
  getPrimaryColorRGB(): { r: number; g: number; b: number } {
    return this.hexToRgb(this._primaryColor)
  }

  /**
   * Get RGB color values for PDF (pdf-lib uses RGB 0-1 range)
   */
  getSecondaryColorRGB(): { r: number; g: number; b: number } {
    return this.hexToRgb(this._secondaryColor)
  }

  /**
   * Convert hex color to RGB (0-1 range for pdf-lib)
   */
  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    // Remove # if present
    const cleanHex = hex.replace('#', '')

    // Handle 3-digit hex
    const r = cleanHex.length === 3 ? (cleanHex[0] ?? '0') + (cleanHex[0] ?? '0') : cleanHex.substring(0, 2)
    const g = cleanHex.length === 3 ? (cleanHex[1] ?? '0') + (cleanHex[1] ?? '0') : cleanHex.substring(2, 4)
    const b = cleanHex.length === 3 ? (cleanHex[2] ?? '0') + (cleanHex[2] ?? '0') : cleanHex.substring(4, 6)

    return {
      r: parseInt(r, 16) / 255,
      g: parseInt(g, 16) / 255,
      b: parseInt(b, 16) / 255,
    }
  }

  equals(other: PDFBrandingSpec): boolean {
    return (
      this._header.enabled === other._header.enabled &&
      this._header.logo.path === other._header.logo.path &&
      this._header.logo.width === other._header.logo.width &&
      this._header.logo.height === other._header.logo.height &&
      this._footer.enabled === other._footer.enabled &&
      this._footer.text === other._footer.text &&
      this._watermark.enabled === other._watermark.enabled &&
      this._watermark.text === other._watermark.text &&
      this._watermark.opacity === other._watermark.opacity &&
      this._primaryColor === other._primaryColor &&
      this._secondaryColor === other._secondaryColor &&
      this._fontFamily === other._fontFamily
    )
  }

  toJSON(): PDFBrandingSpecProps {
    return {
      header: { ...this._header, logo: { ...this._header.logo } },
      footer: { ...this._footer },
      watermark: { ...this._watermark },
      primaryColor: this._primaryColor,
      secondaryColor: this._secondaryColor,
      fontFamily: this._fontFamily,
    }
  }
}

