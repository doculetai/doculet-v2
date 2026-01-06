/**
 * Logo Specification Value Object
 *
 * Immutable value object representing logo configuration.
 */

import { Result } from '../../types/result'
import { ValidationError } from '../../errors/domain-errors'
import type { BrandingContext } from './branding-context'

export enum LogoVariant {
  DEFAULT = 'default',
  INVERTED = 'inverted',
  ICON_ONLY = 'icon-only',
}

export interface LogoSpecProps {
  path: string
  width: number
  height: number
  altText: string
  variant: LogoVariant
}

export class LogoSpec {
  private readonly _path: string
  private readonly _width: number
  private readonly _height: number
  private readonly _altText: string
  private readonly _variant: LogoVariant

  private constructor(props: LogoSpecProps) {
    this._path = props.path
    this._width = props.width
    this._height = props.height
    this._altText = props.altText
    this._variant = props.variant
  }

  get path(): string {
    return this._path
  }

  get width(): number {
    return this._width
  }

  get height(): number {
    return this._height
  }

  get altText(): string {
    return this._altText
  }

  get variant(): LogoVariant {
    return this._variant
  }

  /**
   * Create a LogoSpec with validation
   */
  static create(props: LogoSpecProps): Result<LogoSpec, ValidationError> {
    // Validate path
    if (!props.path || props.path.trim().length === 0) {
      return Result.fail(new ValidationError('Logo path is required', 'path'))
    }

    // Validate path format (must start with / or be a valid URL)
    const pathPattern = /^(\/|https?:\/\/)/
    if (!pathPattern.test(props.path)) {
      return Result.fail(new ValidationError('Logo path must start with / or be a valid URL', 'path'))
    }

    // Validate dimensions
    if (props.width <= 0) {
      return Result.fail(new ValidationError('Logo width must be greater than 0', 'width'))
    }

    if (props.height <= 0) {
      return Result.fail(new ValidationError('Logo height must be greater than 0', 'height'))
    }

    // Validate alt text
    if (!props.altText || props.altText.trim().length === 0) {
      return Result.fail(new ValidationError('Logo alt text is required', 'altText'))
    }

    return Result.ok(new LogoSpec(props))
  }

  /**
   * Create from trusted source (already validated)
   */
  static fromTrusted(props: LogoSpecProps): LogoSpec {
    return new LogoSpec(props)
  }

  /**
   * Create a logo spec for a specific context
   */
  static forContext(
    basePath: string,
    context: BrandingContext,
    location: 'header' | 'footer' | 'sidebar'
  ): Result<LogoSpec, ValidationError> {
    // Determine size based on context and location
    let width: number
    let height: number
    let variant: LogoVariant = LogoVariant.DEFAULT

    if (context.value === 'marketing') {
      if (location === 'header') {
        width = 32
        height = 32
      } else {
        // footer
        width = 32
        height = 32
      }
    } else if (context.value === 'auth') {
      width = 40
      height = 40
      variant = LogoVariant.INVERTED // Auth pages have dark backgrounds
    } else if (context.value === 'dashboard') {
      if (location === 'sidebar') {
        width = 32
        height = 32
      } else {
        width = 32
        height = 32
      }
    } else {
      // onboarding, error, public
      width = 32
      height = 32
    }

    return LogoSpec.create({
      path: basePath,
      width,
      height,
      altText: 'Doculet',
      variant,
    })
  }

  /**
   * Get variant for specific background
   */
  getVariant(background: 'light' | 'dark'): LogoVariant {
    if (background === 'dark') {
      return LogoVariant.INVERTED
    }
    return LogoVariant.DEFAULT
  }

  /**
   * Create a new LogoSpec with updated variant
   */
  withVariant(variant: LogoVariant): Result<LogoSpec, ValidationError> {
    return LogoSpec.create({
      path: this._path,
      width: this._width,
      height: this._height,
      altText: this._altText,
      variant,
    })
  }

  equals(other: LogoSpec): boolean {
    return (
      this._path === other._path &&
      this._width === other._width &&
      this._height === other._height &&
      this._variant === other._variant
    )
  }

  toJSON(): LogoSpecProps {
    return {
      path: this._path,
      width: this._width,
      height: this._height,
      altText: this._altText,
      variant: this._variant,
    }
  }
}

