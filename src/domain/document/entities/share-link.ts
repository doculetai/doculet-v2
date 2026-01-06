/**
 * ShareLink Entity
 *
 * Represents a shareable link to a document.
 * Tracks access settings, view counts, and viewer activity.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError, GenericDomainError } from '@/domain/shared/errors'
import { ShareToken } from '../value-objects/share-token'
import { ShareSettings } from '../value-objects/share-settings'

/**
 * Record of who viewed the share link
 */
export interface ShareLinkView {
  readonly viewedAt: Date
  readonly viewerEmail?: string
  readonly viewerIp?: string
  readonly userAgent?: string
}

/**
 * Share link status
 */
export type ShareLinkStatus = 'active' | 'expired' | 'revoked' | 'exhausted'

interface ShareLinkProps {
  id?: EntityId
  documentId: string
  token: ShareToken
  settings: ShareSettings
  createdBy: string
  createdAt?: Date
  name?: string
  viewCount?: number
  views?: ShareLinkView[]
  revokedAt?: Date
  revokedBy?: string
}

export class ShareLink extends Entity<EntityId> {
  private readonly _documentId: string
  private readonly _token: ShareToken
  private _settings: ShareSettings
  private readonly _createdBy: string
  private readonly _createdAt: Date
  private readonly _name: string | null
  private _viewCount: number
  private readonly _views: ShareLinkView[]
  private _revokedAt: Date | null
  private _revokedBy: string | null

  private constructor(props: ShareLinkProps) {
    super(props.id ?? EntityId.generate())
    this._documentId = props.documentId
    this._token = props.token
    this._settings = props.settings
    this._createdBy = props.createdBy
    this._createdAt = props.createdAt ?? new Date()
    this._name = props.name ?? null
    this._viewCount = props.viewCount ?? 0
    this._views = props.views ?? []
    this._revokedAt = props.revokedAt ?? null
    this._revokedBy = props.revokedBy ?? null
  }

  // Getters
  get documentId(): string {
    return this._documentId
  }

  get token(): ShareToken {
    return this._token
  }

  get settings(): ShareSettings {
    return this._settings
  }

  get createdBy(): string {
    return this._createdBy
  }

  get createdAt(): Date {
    return new Date(this._createdAt)
  }

  get name(): string | null {
    return this._name
  }

  get viewCount(): number {
    return this._viewCount
  }

  get views(): readonly ShareLinkView[] {
    return this._views
  }

  get revokedAt(): Date | null {
    return this._revokedAt ? new Date(this._revokedAt) : null
  }

  get revokedBy(): string | null {
    return this._revokedBy
  }

  /**
   * Get the current status of the share link
   */
  get status(): ShareLinkStatus {
    if (this._revokedAt) return 'revoked'
    if (this._settings.isExpired()) return 'expired'
    if (this._settings.hasReachedViewLimit(this._viewCount)) return 'exhausted'
    return 'active'
  }

  /**
   * Check if link is still usable
   */
  get isActive(): boolean {
    return this.status === 'active'
  }

  /**
   * Check if the link has expired
   */
  get isExpired(): boolean {
    return this._settings.isExpired() || this.status === 'expired'
  }

  /**
   * Get the last accessed timestamp
   */
  get lastAccessedAt(): Date | null {
    if (this._views.length === 0) return null
    const lastView = this._views[this._views.length - 1]
    return lastView ? new Date(lastView.viewedAt) : null
  }

  /**
   * Factory method to create a new share link
   */
  static create(
    props: Omit<ShareLinkProps, 'id' | 'token' | 'viewCount' | 'views' | 'revokedAt' | 'revokedBy'>
  ): Result<ShareLink, ValidationError> {
    if (!props.documentId) {
      return Result.fail(new ValidationError('Document ID is required', 'documentId'))
    }

    if (!props.createdBy) {
      return Result.fail(new ValidationError('Creator user ID is required', 'createdBy'))
    }

    return Result.ok(
      new ShareLink({
        ...props,
        id: EntityId.generate(),
        token: ShareToken.generate(),
        viewCount: 0,
        views: [],
      })
    )
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(
    props: Omit<ShareLinkProps, 'id' | 'token'> & { id: string; token: string }
  ): Result<ShareLink, ValidationError> {
    const tokenResult = ShareToken.create(props.token)
    if (!Result.isOk(tokenResult)) {
      return Result.fail(tokenResult.error)
    }

    return Result.ok(
      new ShareLink({
        ...props,
        id: EntityId.fromString(props.id),
        token: tokenResult.value,
      })
    )
  }

  /**
   * Record a view of this share link
   */
  recordView(view: Omit<ShareLinkView, 'viewedAt'>): Result<void, GenericDomainError> {
    if (!this.isActive) {
      return Result.fail(
        new GenericDomainError('ShareLink', `Cannot record view on ${this.status} link`)
      )
    }

    // Check email domain if viewer provided email
    if (view.viewerEmail && !this._settings.isDomainAllowed(view.viewerEmail)) {
      return Result.fail(
        new GenericDomainError(
          'ShareLink',
          'Viewer email domain is not in the allowed list'
        )
      )
    }

    this._views.push({
      ...view,
      viewedAt: new Date(),
    })
    this._viewCount++

    return Result.ok(undefined)
  }

  /**
   * Revoke this share link
   */
  revoke(userId: string): Result<void, GenericDomainError> {
    if (this._revokedAt) {
      return Result.fail(new GenericDomainError('ShareLink', 'Share link is already revoked'))
    }

    this._revokedAt = new Date()
    this._revokedBy = userId

    return Result.ok(undefined)
  }

  /**
   * Update share settings
   */
  updateSettings(newSettings: ShareSettings): Result<void, GenericDomainError> {
    if (this._revokedAt) {
      return Result.fail(new GenericDomainError('ShareLink', 'Cannot update revoked share link'))
    }

    this._settings = newSettings
    return Result.ok(undefined)
  }

  /**
   * Validate access for a viewer
   */
  validateAccess(viewerEmail?: string, _password?: string): Result<void, GenericDomainError> {
    // Check status
    if (!this.isActive) {
      return Result.fail(new GenericDomainError('ShareLink', `Share link is ${this.status}`))
    }

    // Check email requirement
    if (this._settings.access.requiresEmail && !viewerEmail) {
      return Result.fail(new GenericDomainError('ShareLink', 'Email is required to view this document'))
    }

    // Check domain restriction
    if (viewerEmail && !this._settings.isDomainAllowed(viewerEmail)) {
      return Result.fail(
        new GenericDomainError(
          'ShareLink',
          'Your email domain is not authorized to view this document'
        )
      )
    }

    // Check password requirement (actual verification done in application layer)
    if (this._settings.access.requiresPassword && !_password) {
      return Result.fail(new GenericDomainError('ShareLink', 'Password is required'))
    }

    return Result.ok(undefined)
  }

  /**
   * Get URL for this share link
   */
  getUrl(baseUrl: string): string {
    return this._token.toUrl(baseUrl)
  }

  /**
   * Get remaining views (null if unlimited)
   */
  getRemainingViews(): number | null {
    const maxViews = this._settings.access.maxViews
    if (maxViews === null) return null
    return Math.max(0, maxViews - this._viewCount)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      documentId: this._documentId,
      token: this._token.value,
      settings: this._settings.toJSON(),
      createdBy: this._createdBy,
      createdAt: this._createdAt.toISOString(),
      name: this._name,
      viewCount: this._viewCount,
      status: this.status,
      revokedAt: this._revokedAt?.toISOString() ?? null,
      revokedBy: this._revokedBy,
    }
  }
}
