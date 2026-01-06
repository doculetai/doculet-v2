/**
 * Color Palette Value Object
 *
 * Immutable value object representing brand color configuration.
 */

import { Result } from '../../types/result'
import { ValidationError } from '../../errors/domain-errors'

export interface ColorPaletteProps {
  primary: string
  secondary?: string
  accent?: string
  background: string
  text: string
  muted: string
}

export class ColorPalette {
  private readonly _primary: string
  private readonly _secondary?: string
  private readonly _accent?: string
  private readonly _background: string
  private readonly _text: string
  private readonly _muted: string

  private constructor(props: ColorPaletteProps) {
    this._primary = props.primary
    this._secondary = props.secondary
    this._accent = props.accent
    this._background = props.background
    this._text = props.text
    this._muted = props.muted
  }

  get primary(): string {
    return this._primary
  }

  get secondary(): string | undefined {
    return this._secondary
  }

  get accent(): string | undefined {
    return this._accent
  }

  get background(): string {
    return this._background
  }

  get text(): string {
    return this._text
  }

  get muted(): string {
    return this._muted
  }

  /**
   * Create a ColorPalette with validation
   */
  static create(props: ColorPaletteProps): Result<ColorPalette, ValidationError> {
    // Validate hex color format
    const hexColorPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/

    const validateColor = (color: string, fieldName: string): Result<void, ValidationError> => {
      if (!color || color.trim().length === 0) {
        return Result.fail(new ValidationError(`${fieldName} color is required`, fieldName))
      }
      if (!hexColorPattern.test(color)) {
        return Result.fail(new ValidationError(`${fieldName} must be a valid hex color (e.g., #FF5733)`, fieldName))
      }
      return Result.ok(undefined)
    }

    // Validate required colors
    const primaryResult = validateColor(props.primary, 'primary')
    if (!Result.isOk(primaryResult)) {
      return primaryResult
    }

    const backgroundResult = validateColor(props.background, 'background')
    if (!Result.isOk(backgroundResult)) {
      return backgroundResult
    }

    const textResult = validateColor(props.text, 'text')
    if (!Result.isOk(textResult)) {
      return textResult
    }

    const mutedResult = validateColor(props.muted, 'muted')
    if (!Result.isOk(mutedResult)) {
      return mutedResult
    }

    // Validate optional colors if provided
    if (props.secondary) {
      const secondaryResult = validateColor(props.secondary, 'secondary')
      if (!Result.isOk(secondaryResult)) {
        return secondaryResult
      }
    }

    if (props.accent) {
      const accentResult = validateColor(props.accent, 'accent')
      if (!Result.isOk(accentResult)) {
        return accentResult
      }
    }

    return Result.ok(new ColorPalette(props))
  }

  /**
   * Create from trusted source (already validated)
   */
  static fromTrusted(props: ColorPaletteProps): ColorPalette {
    return new ColorPalette(props)
  }

  /**
   * Get CSS variables object
   */
  getCSSVariables(): Record<string, string> {
    const variables: Record<string, string> = {
      '--brand-primary': this._primary,
      '--brand-background': this._background,
      '--brand-text': this._text,
      '--brand-muted': this._muted,
    }

    if (this._secondary) {
      variables['--brand-secondary'] = this._secondary
    }

    if (this._accent) {
      variables['--brand-accent'] = this._accent
    }

    return variables
  }

  /**
   * Get CSS variables as string
   */
  getCSSVariablesString(): string {
    const variables = this.getCSSVariables()
    return Object.entries(variables)
      .map(([key, value]) => `${key}: ${value};`)
      .join(' ')
  }

  equals(other: ColorPalette): boolean {
    return (
      this._primary === other._primary &&
      this._secondary === other._secondary &&
      this._accent === other._accent &&
      this._background === other._background &&
      this._text === other._text &&
      this._muted === other._muted
    )
  }

  toJSON(): ColorPaletteProps {
    return {
      primary: this._primary,
      secondary: this._secondary,
      accent: this._accent,
      background: this._background,
      text: this._text,
      muted: this._muted,
    }
  }
}

