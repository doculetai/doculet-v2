/**
 * ShareSettings Value Object
 *
 * Configuration for document share links.
 * Encapsulates access permissions, expiry, and viewing restrictions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * What information is visible in the share
 */
export interface ShareVisibility {
  readonly showAmount: boolean
  readonly showBankName: boolean
  readonly showAccountHolder: boolean
  readonly showVerificationStatus: boolean
  readonly showTrustScore: boolean
  readonly showDateRange: boolean
}

/**
 * Access restrictions
 */
export interface ShareAccess {
  readonly maxViews: number | null       // null = unlimited
  readonly expiresAt: Date | null        // null = never expires
  readonly requiresEmail: boolean        // Viewer must provide email
  readonly allowedDomains: string[]      // Empty = all domains allowed (e.g., ['harvard.edu'])
  readonly requiresPassword: boolean
}

/**
 * Default share settings
 */
const DEFAULT_VISIBILITY: ShareVisibility = {
  showAmount: true,
  showBankName: false, // Privacy by default
  showAccountHolder: true,
  showVerificationStatus: true,
  showTrustScore: true,
  showDateRange: true,
}

const DEFAULT_ACCESS: ShareAccess = {
  maxViews: null,
  expiresAt: null,
  requiresEmail: false,
  allowedDomains: [],
  requiresPassword: false,
}

interface ShareSettingsProps {
  visibility?: Partial<ShareVisibility>
  access?: Partial<ShareAccess>
  password?: string // Hashed password if requiresPassword is true
}

export class ShareSettings {
  private readonly _visibility: ShareVisibility
  private readonly _access: ShareAccess
  private readonly _passwordHash: string | null

  private constructor(
    visibility: ShareVisibility,
    access: ShareAccess,
    passwordHash: string | null
  ) {
    this._visibility = visibility
    this._access = access
    this._passwordHash = passwordHash
  }

  get visibility(): ShareVisibility {
    return { ...this._visibility }
  }

  get access(): ShareAccess {
    return {
      ...this._access,
      expiresAt: this._access.expiresAt ? new Date(this._access.expiresAt) : null,
      allowedDomains: [...this._access.allowedDomains],
    }
  }

  get hasPassword(): boolean {
    return this._access.requiresPassword && this._passwordHash !== null
  }

  /**
   * Display settings for share link presentation
   */
  get display(): {
    showVerificationBadge: boolean
    showTrustScore: boolean
    showDocumentDetails: boolean
  } {
    return {
      showVerificationBadge: this._visibility.showVerificationStatus,
      showTrustScore: this._visibility.showTrustScore,
      showDocumentDetails: this._visibility.showDateRange,
    }
  }

  get passwordHash(): string | null {
    return this._passwordHash
  }

  /**
   * Create share settings with validation
   */
  static create(props: ShareSettingsProps = {}): Result<ShareSettings, ValidationError> {
    const visibility: ShareVisibility = {
      ...DEFAULT_VISIBILITY,
      ...props.visibility,
    }

    const access: ShareAccess = {
      ...DEFAULT_ACCESS,
      ...props.access,
    }

    // Validate max views
    if (access.maxViews !== null && access.maxViews < 1) {
      return Result.fail(
        new ValidationError('Max views must be at least 1', 'maxViews')
      )
    }

    // Validate expiry date
    if (access.expiresAt !== null && access.expiresAt <= new Date()) {
      return Result.fail(
        new ValidationError('Expiry date must be in the future', 'expiresAt')
      )
    }

    // Validate domain format
    const domainRegex = /^[a-z0-9]+([\-.][a-z0-9]+)*\.[a-z]{2,}$/i
    for (const domain of access.allowedDomains) {
      if (!domainRegex.test(domain)) {
        return Result.fail(
          new ValidationError(
            `Invalid domain format: ${domain}`,
            'allowedDomains'
          )
        )
      }
    }

    // Validate password requirement
    if (access.requiresPassword && !props.password) {
      return Result.fail(
        new ValidationError(
          'Password is required when requiresPassword is true',
          'password'
        )
      )
    }

    return Result.ok(new ShareSettings(visibility, access, props.password ?? null))
  }

  /**
   * Create default settings (most permissive for sharing)
   */
  static default(): ShareSettings {
    return new ShareSettings(DEFAULT_VISIBILITY, DEFAULT_ACCESS, null)
  }

  /**
   * Create restricted settings (for university viewing)
   */
  static forUniversity(expiryDays: number = 30): ShareSettings {
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + expiryDays)

    return new ShareSettings(
      {
        ...DEFAULT_VISIBILITY,
        showBankName: false,
      },
      {
        ...DEFAULT_ACCESS,
        expiresAt,
        requiresEmail: true,
      },
      null
    )
  }

  /**
   * Check if the share link has expired
   */
  isExpired(): boolean {
    if (this._access.expiresAt === null) return false
    return new Date() > this._access.expiresAt
  }

  /**
   * Check if view count limit has been reached
   */
  hasReachedViewLimit(currentViews: number): boolean {
    if (this._access.maxViews === null) return false
    return currentViews >= this._access.maxViews
  }

  /**
   * Check if an email domain is allowed
   */
  isDomainAllowed(email: string): boolean {
    if (this._access.allowedDomains.length === 0) return true

    const domain = email.split('@')[1]?.toLowerCase()
    if (!domain) return false

    return this._access.allowedDomains.some(
      (allowed) => domain === allowed.toLowerCase() || domain.endsWith(`.${allowed.toLowerCase()}`)
    )
  }

  /**
   * Create a copy with updated settings
   */
  with(updates: ShareSettingsProps): Result<ShareSettings, ValidationError> {
    return ShareSettings.create({
      visibility: { ...this._visibility, ...updates.visibility },
      access: { ...this._access, ...updates.access },
      password: updates.password ?? this._passwordHash ?? undefined,
    })
  }

  equals(other: ShareSettings): boolean {
    return (
      JSON.stringify(this._visibility) === JSON.stringify(other._visibility) &&
      JSON.stringify(this._access) === JSON.stringify(other._access)
    )
  }

  toJSON(): {
    visibility: ShareVisibility
    access: Omit<ShareAccess, 'expiresAt'> & { expiresAt: string | null }
  } {
    return {
      visibility: this._visibility,
      access: {
        ...this._access,
        expiresAt: this._access.expiresAt?.toISOString() ?? null,
      },
    }
  }
}
