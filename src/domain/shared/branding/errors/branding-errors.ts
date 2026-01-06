/**
 * Branding Domain Errors
 *
 * Domain-specific error classes for branding operations.
 */

import { DomainError } from '../../types/result'

/**
 * Invalid Logo Specification Error
 */
export class InvalidLogoSpecError extends DomainError {
  readonly code = 'INVALID_LOGO_SPEC'

  constructor(message: string) {
    super(message)
  }
}

/**
 * Invalid Favicon Specification Error
 */
export class InvalidFaviconSpecError extends DomainError {
  readonly code = 'INVALID_FAVICON_SPEC'

  constructor(message: string) {
    super(message)
  }
}

/**
 * Invalid Color Palette Error
 */
export class InvalidColorPaletteError extends DomainError {
  readonly code = 'INVALID_COLOR_PALETTE'

  constructor(message: string) {
    super(message)
  }
}

/**
 * Branding Configuration Not Found Error
 */
export class BrandingConfigNotFoundError extends DomainError {
  readonly code = 'BRANDING_CONFIG_NOT_FOUND'

  constructor() {
    super('Branding configuration not found')
  }
}

