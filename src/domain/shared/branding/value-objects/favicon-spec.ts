/**
 * Favicon Specification Value Object
 *
 * Immutable value object representing favicon configuration.
 */

import { Result } from '../../types/result'
import { ValidationError } from '../../errors/domain-errors'

export interface FaviconSize {
  width: number
  height: number
  path: string
}

export interface FaviconSpecProps {
  sizes: FaviconSize[]
  appleTouchIcon?: string
  manifestPath?: string
}

export class FaviconSpec {
  private readonly _sizes: readonly FaviconSize[]
  private readonly _appleTouchIcon?: string
  private readonly _manifestPath?: string

  private constructor(props: FaviconSpecProps) {
    this._sizes = Object.freeze([...props.sizes])
    this._appleTouchIcon = props.appleTouchIcon
    this._manifestPath = props.manifestPath
  }

  get sizes(): readonly FaviconSize[] {
    return this._sizes
  }

  get appleTouchIcon(): string | undefined {
    return this._appleTouchIcon
  }

  get manifestPath(): string | undefined {
    return this._manifestPath
  }

  /**
   * Create a FaviconSpec with validation
   */
  static create(props: FaviconSpecProps): Result<FaviconSpec, ValidationError> {
    // Validate sizes
    if (!props.sizes || props.sizes.length === 0) {
      return Result.fail(new ValidationError('At least one favicon size is required', 'sizes'))
    }

    // Validate each size
    for (const size of props.sizes) {
      if (!size.path || size.path.trim().length === 0) {
        return Result.fail(new ValidationError('Favicon size path is required', 'sizes'))
      }

      if (size.width <= 0 || size.height <= 0) {
        return Result.fail(new ValidationError('Favicon dimensions must be greater than 0', 'sizes'))
      }

      // Validate path format
      const pathPattern = /^(\/|https?:\/\/)/
      if (!pathPattern.test(size.path)) {
        return Result.fail(new ValidationError('Favicon path must start with / or be a valid URL', 'sizes'))
      }
    }

    // Validate apple touch icon if provided
    if (props.appleTouchIcon) {
      const pathPattern = /^(\/|https?:\/\/)/
      if (!pathPattern.test(props.appleTouchIcon)) {
        return Result.fail(new ValidationError('Apple touch icon path must start with / or be a valid URL', 'appleTouchIcon'))
      }
    }

    // Validate manifest path if provided
    if (props.manifestPath) {
      const pathPattern = /^(\/|https?:\/\/)/
      if (!pathPattern.test(props.manifestPath)) {
        return Result.fail(new ValidationError('Manifest path must start with / or be a valid URL', 'manifestPath'))
      }
    }

    return Result.ok(new FaviconSpec(props))
  }

  /**
   * Create from trusted source (already validated)
   */
  static fromTrusted(props: FaviconSpecProps): FaviconSpec {
    return new FaviconSpec(props)
  }

  /**
   * Get metadata for Next.js metadata API
   */
  getMetadata(): {
    icons: Array<{ url: string; sizes?: string; type?: string }>
    apple?: Array<{ url: string; sizes: string; type: string }>
    manifest?: string
  } {
    const icons = this._sizes.map((size) => ({
      url: size.path,
      sizes: `${size.width}x${size.height}`,
      type: 'image/png',
    }))

    const metadata: {
      icons: Array<{ url: string; sizes?: string; type?: string }>
      apple?: Array<{ url: string; sizes: string; type: string }>
      manifest?: string
    } = {
      icons,
    }

    if (this._appleTouchIcon) {
      metadata.apple = [
        {
          url: this._appleTouchIcon,
          sizes: '180x180',
          type: 'image/png',
        },
      ]
    }

    if (this._manifestPath) {
      metadata.manifest = this._manifestPath
    }

    return metadata
  }

  /**
   * Get size by dimensions
   */
  getSize(width: number, height: number): FaviconSize | undefined {
    return this._sizes.find((size) => size.width === width && size.height === height)
  }

  /**
   * Check if required sizes are present
   */
  hasRequiredSizes(): boolean {
    const requiredSizes = [
      { width: 16, height: 16 },
      { width: 32, height: 32 },
    ]
    return requiredSizes.every((required) => this.getSize(required.width, required.height) !== undefined)
  }

  equals(other: FaviconSpec): boolean {
    if (this._sizes.length !== other._sizes.length) {
      return false
    }

    for (let i = 0; i < this._sizes.length; i++) {
      const thisSize = this._sizes[i]
      const otherSize = other._sizes[i]
      if (!thisSize || !otherSize) {
        return false
      }
      if (
        thisSize.width !== otherSize.width ||
        thisSize.height !== otherSize.height ||
        thisSize.path !== otherSize.path
      ) {
        return false
      }
    }

    return (
      this._appleTouchIcon === other._appleTouchIcon &&
      this._manifestPath === other._manifestPath
    )
  }

  toJSON(): FaviconSpecProps {
    return {
      sizes: [...this._sizes],
      appleTouchIcon: this._appleTouchIcon,
      manifestPath: this._manifestPath,
    }
  }
}

