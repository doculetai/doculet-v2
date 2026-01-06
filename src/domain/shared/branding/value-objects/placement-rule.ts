/**
 * Placement Rule Value Object
 *
 * Immutable value object representing logo placement rules for different contexts.
 */

import { Result } from '../../types/result'
import { ValidationError } from '../../errors/domain-errors'
import type { BrandingContext } from './branding-context'
import { BrandingContextType } from './branding-context'
import { LogoSpec, LogoVariant } from './logo-spec'

export type PlacementLocation = 'header' | 'footer' | 'sidebar'

export interface PlacementRuleProps {
  context: BrandingContextType
  location: PlacementLocation
  size: { width: number; height: number }
  variant: LogoVariant
  showText: boolean
}

export class PlacementRule {
  private readonly _context: BrandingContextType
  private readonly _location: PlacementLocation
  private readonly _size: { width: number; height: number }
  private readonly _variant: LogoVariant
  private readonly _showText: boolean

  private constructor(props: PlacementRuleProps) {
    this._context = props.context
    this._location = props.location
    this._size = props.size
    this._variant = props.variant
    this._showText = props.showText
  }

  get context(): BrandingContextType {
    return this._context
  }

  get location(): PlacementLocation {
    return this._location
  }

  get size(): { width: number; height: number } {
    return { ...this._size }
  }

  get variant(): LogoVariant {
    return this._variant
  }

  get showText(): boolean {
    return this._showText
  }

  /**
   * Create a PlacementRule with validation
   */
  static create(props: PlacementRuleProps): Result<PlacementRule, ValidationError> {
    // Validate context
    const validContexts = Object.values(BrandingContextType)
    if (!validContexts.includes(props.context)) {
      return Result.fail(new ValidationError(`Invalid branding context: ${props.context}`, 'context'))
    }

    // Validate location
    const validLocations: PlacementLocation[] = ['header', 'footer', 'sidebar']
    if (!validLocations.includes(props.location)) {
      return Result.fail(new ValidationError(`Invalid placement location: ${props.location}`, 'location'))
    }

    // Validate size
    if (props.size.width <= 0 || props.size.height <= 0) {
      return Result.fail(new ValidationError('Size dimensions must be greater than 0', 'size'))
    }

    // Validate variant
    const validVariants = Object.values(LogoVariant)
    if (!validVariants.includes(props.variant)) {
      return Result.fail(new ValidationError(`Invalid logo variant: ${props.variant}`, 'variant'))
    }

    return Result.ok(new PlacementRule(props))
  }

  /**
   * Create from trusted source (already validated)
   */
  static fromTrusted(props: PlacementRuleProps): PlacementRule {
    return new PlacementRule(props)
  }

  /**
   * Check if this rule matches the given context and location
   */
  matches(context: BrandingContext, location: PlacementLocation): boolean {
    return this._context === context.value && this._location === location
  }

  /**
   * Get LogoSpec from this placement rule
   */
  getLogoSpec(basePath: string): Result<LogoSpec, ValidationError> {
    return LogoSpec.create({
      path: basePath,
      width: this._size.width,
      height: this._size.height,
      altText: 'Doculet',
      variant: this._variant,
    })
  }

  equals(other: PlacementRule): boolean {
    return (
      this._context === other._context &&
      this._location === other._location &&
      this._size.width === other._size.width &&
      this._size.height === other._size.height &&
      this._variant === other._variant &&
      this._showText === other._showText
    )
  }

  toJSON(): PlacementRuleProps {
    return {
      context: this._context,
      location: this._location,
      size: { ...this._size },
      variant: this._variant,
      showText: this._showText,
    }
  }
}

