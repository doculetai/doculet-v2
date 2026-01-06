/**
 * Font Configuration Value Object
 *
 * Immutable value object representing font family configuration.
 */

import { Result } from '../../types/result'
import { ValidationError } from '../../errors/domain-errors'

export interface FontConfigProps {
  primary: string
  secondary?: string
  mono?: string
}

export class FontConfig {
  private readonly _primary: string
  private readonly _secondary?: string
  private readonly _mono?: string

  private constructor(props: FontConfigProps) {
    this._primary = props.primary
    this._secondary = props.secondary
    this._mono = props.mono
  }

  get primary(): string {
    return this._primary
  }

  get secondary(): string | undefined {
    return this._secondary
  }

  get mono(): string | undefined {
    return this._mono
  }

  /**
   * Create a FontConfig with validation
   */
  static create(props: FontConfigProps): Result<FontConfig, ValidationError> {
    // Validate primary font
    if (!props.primary || props.primary.trim().length === 0) {
      return Result.fail(new ValidationError('Primary font is required', 'primary'))
    }

    // Font names should not be empty and should be reasonable length
    if (props.primary.length > 100) {
      return Result.fail(new ValidationError('Primary font name is too long', 'primary'))
    }

    // Validate optional fonts if provided
    if (props.secondary) {
      if (props.secondary.trim().length === 0) {
        return Result.fail(new ValidationError('Secondary font cannot be empty', 'secondary'))
      }
      if (props.secondary.length > 100) {
        return Result.fail(new ValidationError('Secondary font name is too long', 'secondary'))
      }
    }

    if (props.mono) {
      if (props.mono.trim().length === 0) {
        return Result.fail(new ValidationError('Mono font cannot be empty', 'mono'))
      }
      if (props.mono.length > 100) {
        return Result.fail(new ValidationError('Mono font name is too long', 'mono'))
      }
    }

    return Result.ok(new FontConfig(props))
  }

  /**
   * Create from trusted source (already validated)
   */
  static fromTrusted(props: FontConfigProps): FontConfig {
    return new FontConfig(props)
  }

  /**
   * Get font imports for Next.js font optimization
   */
  getFontImports(): Array<{ name: string; source: 'google' | 'local' }> {
    const imports: Array<{ name: string; source: 'google' | 'local' }> = [
      {
        name: this._primary,
        source: this._isGoogleFont(this._primary) ? 'google' : 'local',
      },
    ]

    if (this._secondary) {
      imports.push({
        name: this._secondary,
        source: this._isGoogleFont(this._secondary) ? 'google' : 'local',
      })
    }

    if (this._mono) {
      imports.push({
        name: this._mono,
        source: this._isGoogleFont(this._mono) ? 'google' : 'local',
      })
    }

    return imports
  }

  /**
   * Check if font is a Google Font (simple heuristic)
   */
  private _isGoogleFont(fontName: string): boolean {
    // Common Google Fonts - this is a simple heuristic
    const googleFonts = [
      'Inter',
      'Roboto',
      'Open Sans',
      'Lato',
      'Montserrat',
      'Poppins',
      'Source Sans Pro',
      'Raleway',
      'Oswald',
      'Merriweather',
      'Playfair Display',
      'IBM Plex Mono',
      'Fira Code',
    ]
    return googleFonts.some((font) => fontName.toLowerCase().includes(font.toLowerCase()))
  }

  /**
   * Get CSS font-family string
   */
  getFontFamilyString(): string {
    const families: string[] = [this._primary]

    if (this._secondary) {
      families.push(this._secondary)
    }

    // Add fallback fonts
    families.push('sans-serif')

    return families.join(', ')
  }

  /**
   * Get mono font-family string
   */
  getMonoFontFamilyString(): string {
    if (this._mono) {
      return `${this._mono}, monospace`
    }
    return 'monospace'
  }

  equals(other: FontConfig): boolean {
    return (
      this._primary === other._primary &&
      this._secondary === other._secondary &&
      this._mono === other._mono
    )
  }

  toJSON(): FontConfigProps {
    return {
      primary: this._primary,
      secondary: this._secondary,
      mono: this._mono,
    }
  }
}

