/**
 * Email Branding Specification Value Object
 *
 * Immutable value object representing email branding configuration.
 */

import { Result } from '../../types/result'
import { ValidationError } from '../../errors/domain-errors'

export interface EmailBrandingSpecProps {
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

export class EmailBrandingSpec {
  private readonly _headerLogo: { path: string; width: number; height: number }
  private readonly _footerLogo: { path: string; width: number; height: number }
  private readonly _primaryColor: string
  private readonly _buttonColor: string
  private readonly _buttonTextColor: string
  private readonly _fontFamily: string
  private readonly _fontSize: string

  private constructor(props: EmailBrandingSpecProps) {
    this._headerLogo = props.headerLogo
    this._footerLogo = props.footerLogo
    this._primaryColor = props.primaryColor
    this._buttonColor = props.buttonColor
    this._buttonTextColor = props.buttonTextColor
    this._fontFamily = props.fontFamily
    this._fontSize = props.fontSize
  }

  get headerLogo(): { path: string; width: number; height: number } {
    return { ...this._headerLogo }
  }

  get footerLogo(): { path: string; width: number; height: number } {
    return { ...this._footerLogo }
  }

  get primaryColor(): string {
    return this._primaryColor
  }

  get buttonColor(): string {
    return this._buttonColor
  }

  get buttonTextColor(): string {
    return this._buttonTextColor
  }

  get fontFamily(): string {
    return this._fontFamily
  }

  get fontSize(): string {
    return this._fontSize
  }

  /**
   * Create an EmailBrandingSpec with validation
   */
  static create(props: EmailBrandingSpecProps): Result<EmailBrandingSpec, ValidationError> {
    // Validate header logo
    if (!props.headerLogo || !props.headerLogo.path || props.headerLogo.path.trim().length === 0) {
      return Result.fail(new ValidationError('Header logo path is required', 'headerLogo'))
    }

    if (props.headerLogo.width <= 0 || props.headerLogo.height <= 0) {
      return Result.fail(new ValidationError('Header logo dimensions must be greater than 0', 'headerLogo'))
    }

    // Validate footer logo
    if (!props.footerLogo || !props.footerLogo.path || props.footerLogo.path.trim().length === 0) {
      return Result.fail(new ValidationError('Footer logo path is required', 'footerLogo'))
    }

    if (props.footerLogo.width <= 0 || props.footerLogo.height <= 0) {
      return Result.fail(new ValidationError('Footer logo dimensions must be greater than 0', 'footerLogo'))
    }

    // Validate colors (hex format)
    const hexColorPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/

    if (!hexColorPattern.test(props.primaryColor)) {
      return Result.fail(new ValidationError('Primary color must be a valid hex color', 'primaryColor'))
    }

    if (!hexColorPattern.test(props.buttonColor)) {
      return Result.fail(new ValidationError('Button color must be a valid hex color', 'buttonColor'))
    }

    if (!hexColorPattern.test(props.buttonTextColor)) {
      return Result.fail(new ValidationError('Button text color must be a valid hex color', 'buttonTextColor'))
    }

    // Validate font family
    if (!props.fontFamily || props.fontFamily.trim().length === 0) {
      return Result.fail(new ValidationError('Font family is required', 'fontFamily'))
    }

    // Validate font size
    if (!props.fontSize || props.fontSize.trim().length === 0) {
      return Result.fail(new ValidationError('Font size is required', 'fontSize'))
    }

    // Validate font size format (should be like "16px", "1rem", etc.)
    const fontSizePattern = /^\d+(\.\d+)?(px|rem|em|pt)$/
    if (!fontSizePattern.test(props.fontSize)) {
      return Result.fail(new ValidationError('Font size must be a valid CSS size (e.g., 16px, 1rem)', 'fontSize'))
    }

    return Result.ok(new EmailBrandingSpec(props))
  }

  /**
   * Create from trusted source (already validated)
   */
  static fromTrusted(props: EmailBrandingSpecProps): EmailBrandingSpec {
    return new EmailBrandingSpec(props)
  }

  /**
   * Get CSS styles for email
   */
  getEmailStyles(): string {
    return `
      font-family: ${this._fontFamily};
      font-size: ${this._fontSize};
      color: #1A1A1A;
      line-height: 1.6;
    `.trim()
  }

  /**
   * Get CSS styles for email buttons
   */
  getButtonStyles(): string {
    return `
      background-color: ${this._buttonColor};
      color: ${this._buttonTextColor};
      font-family: ${this._fontFamily};
      font-size: ${this._fontSize};
      padding: 12px 24px;
      border-radius: 6px;
      text-decoration: none;
      display: inline-block;
    `.trim()
  }

  /**
   * Get inline styles object for React Email
   */
  getButtonInlineStyles(): Record<string, string> {
    return {
      backgroundColor: this._buttonColor,
      color: this._buttonTextColor,
      fontFamily: this._fontFamily,
      fontSize: this._fontSize,
      padding: '12px 24px',
      borderRadius: '6px',
      textDecoration: 'none',
      display: 'inline-block',
    }
  }

  equals(other: EmailBrandingSpec): boolean {
    return (
      this._headerLogo.path === other._headerLogo.path &&
      this._headerLogo.width === other._headerLogo.width &&
      this._headerLogo.height === other._headerLogo.height &&
      this._footerLogo.path === other._footerLogo.path &&
      this._footerLogo.width === other._footerLogo.width &&
      this._footerLogo.height === other._footerLogo.height &&
      this._primaryColor === other._primaryColor &&
      this._buttonColor === other._buttonColor &&
      this._buttonTextColor === other._buttonTextColor &&
      this._fontFamily === other._fontFamily &&
      this._fontSize === other._fontSize
    )
  }

  toJSON(): EmailBrandingSpecProps {
    return {
      headerLogo: { ...this._headerLogo },
      footerLogo: { ...this._footerLogo },
      primaryColor: this._primaryColor,
      buttonColor: this._buttonColor,
      buttonTextColor: this._buttonTextColor,
      fontFamily: this._fontFamily,
      fontSize: this._fontSize,
    }
  }
}

