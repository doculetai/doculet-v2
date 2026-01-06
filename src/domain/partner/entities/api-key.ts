/**
 * API Key Entity
 *
 * Represents an API key issued to a partner for programmatic access.
 */

import { ApiKeyScopeVO, type ApiKeyScope } from '../value-objects/api-key-scope'

export type ApiKeyEnvironment = 'production' | 'sandbox'
export type ApiKeyStatus = 'active' | 'revoked' | 'expired'

export interface ApiKeyProps {
  id: string
  partnerId: string
  name: string
  keyPrefix: string
  keyHash: string
  environment: ApiKeyEnvironment
  status: ApiKeyStatus
  scopes: ApiKeyScope[]
  rateLimitPerMinute: number
  requestCount: number
  lastUsedAt: Date | null
  expiresAt: Date | null
  createdAt: Date
  revokedAt: Date | null
}

export interface CreateApiKeyInput {
  partnerId: string
  name: string
  environment: ApiKeyEnvironment
  scopes?: ApiKeyScope[]
  rateLimitPerMinute?: number
  expiresAt?: Date | null
}

export class ApiKey {
  private constructor(private readonly props: ApiKeyProps) {}

  /**
   * Create a new API Key entity from props
   */
  static create(props: ApiKeyProps): ApiKey {
    return new ApiKey(props)
  }

  /**
   * Create a new API Key with defaults
   */
  static createNew(input: CreateApiKeyInput, keyPrefix: string, keyHash: string): ApiKey {
    const now = new Date()
    return new ApiKey({
      id: crypto.randomUUID(),
      partnerId: input.partnerId,
      name: input.name,
      keyPrefix,
      keyHash,
      environment: input.environment,
      status: 'active',
      scopes: input.scopes ?? [],
      rateLimitPerMinute: input.rateLimitPerMinute ?? 60,
      requestCount: 0,
      lastUsedAt: null,
      expiresAt: input.expiresAt ?? null,
      createdAt: now,
      revokedAt: null,
    })
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get id(): string {
    return this.props.id
  }

  get partnerId(): string {
    return this.props.partnerId
  }

  get name(): string {
    return this.props.name
  }

  get keyPrefix(): string {
    return this.props.keyPrefix
  }

  get keyHash(): string {
    return this.props.keyHash
  }

  get environment(): ApiKeyEnvironment {
    return this.props.environment
  }

  get status(): ApiKeyStatus {
    return this.props.status
  }

  get scopes(): ApiKeyScopeVO {
    return ApiKeyScopeVO.create(this.props.scopes)
  }

  get scopesArray(): ApiKeyScope[] {
    return [...this.props.scopes]
  }

  get rateLimitPerMinute(): number {
    return this.props.rateLimitPerMinute
  }

  get requestCount(): number {
    return this.props.requestCount
  }

  get lastUsedAt(): Date | null {
    return this.props.lastUsedAt
  }

  get expiresAt(): Date | null {
    return this.props.expiresAt
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt
  }

  // ============================================================================
  // Business Logic
  // ============================================================================

  /**
   * Check if the API key is active and valid
   */
  isActive(): boolean {
    if (this.props.status !== 'active') {
      return false
    }
    if (this.isExpired()) {
      return false
    }
    return true
  }

  /**
   * Check if the API key is expired
   */
  isExpired(): boolean {
    if (!this.props.expiresAt) {
      return false
    }
    return new Date() > this.props.expiresAt
  }

  /**
   * Check if the API key is revoked
   */
  isRevoked(): boolean {
    return this.props.status === 'revoked'
  }

  /**
   * Check if the API key is a production key
   */
  isProduction(): boolean {
    return this.props.environment === 'production'
  }

  /**
   * Check if the API key is a sandbox key
   */
  isSandbox(): boolean {
    return this.props.environment === 'sandbox'
  }

  /**
   * Check if the key has a specific scope
   */
  hasScope(scope: ApiKeyScope): boolean {
    return this.scopes.hasScope(scope)
  }

  /**
   * Check if the key has all required scopes
   */
  hasAllScopes(scopes: ApiKeyScope[]): boolean {
    return this.scopes.hasAllScopes(scopes)
  }

  /**
   * Get days until expiration
   */
  getDaysUntilExpiration(): number | null {
    if (!this.props.expiresAt) {
      return null
    }
    const now = new Date()
    const diffMs = this.props.expiresAt.getTime() - now.getTime()
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  }

  /**
   * Check if expiring soon (within 7 days)
   */
  isExpiringSoon(): boolean {
    const daysRemaining = this.getDaysUntilExpiration()
    return daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0
  }

  /**
   * Get masked key representation
   */
  getMaskedKey(): string {
    // Show prefix and last 4 characters of hash
    const hashEnd = this.props.keyHash.slice(-4)
    return `${this.props.keyPrefix}...${hashEnd}`
  }

  /**
   * Get average requests per day based on age
   */
  getAverageRequestsPerDay(): number {
    const ageInDays = Math.max(
      1,
      Math.ceil((Date.now() - this.props.createdAt.getTime()) / (1000 * 60 * 60 * 24))
    )
    return Math.round(this.props.requestCount / ageInDays)
  }

  // ============================================================================
  // Mutations (return new instances)
  // ============================================================================

  /**
   * Revoke the API key
   */
  revoke(): ApiKey {
    if (this.props.status === 'revoked') {
      return this
    }
    return new ApiKey({
      ...this.props,
      status: 'revoked',
      revokedAt: new Date(),
    })
  }

  /**
   * Mark the key as expired
   */
  expire(): ApiKey {
    return new ApiKey({
      ...this.props,
      status: 'expired',
    })
  }

  /**
   * Update scopes
   */
  updateScopes(scopes: ApiKeyScope[]): ApiKey {
    return new ApiKey({
      ...this.props,
      scopes,
    })
  }

  /**
   * Update rate limit
   */
  updateRateLimit(rateLimitPerMinute: number): ApiKey {
    return new ApiKey({
      ...this.props,
      rateLimitPerMinute,
    })
  }

  /**
   * Update expiration date
   */
  updateExpiration(expiresAt: Date | null): ApiKey {
    return new ApiKey({
      ...this.props,
      expiresAt,
    })
  }

  /**
   * Record a request
   */
  recordRequest(): ApiKey {
    return new ApiKey({
      ...this.props,
      requestCount: this.props.requestCount + 1,
      lastUsedAt: new Date(),
    })
  }

  // ============================================================================
  // Serialization
  // ============================================================================

  /**
   * Convert to plain object
   */
  toPlainObject(): ApiKeyProps {
    return { ...this.props }
  }

  /**
   * Convert to API response format (without sensitive data)
   */
  toResponse(): {
    id: string
    name: string
    keyPrefix: string
    maskedKey: string
    environment: ApiKeyEnvironment
    status: ApiKeyStatus
    scopes: ApiKeyScope[]
    rateLimitPerMinute: number
    requestCount: number
    lastUsedAt: string | null
    expiresAt: string | null
    createdAt: string
    isExpiringSoon: boolean
  } {
    return {
      id: this.props.id,
      name: this.props.name,
      keyPrefix: this.props.keyPrefix,
      maskedKey: this.getMaskedKey(),
      environment: this.props.environment,
      status: this.props.status,
      scopes: [...this.props.scopes],
      rateLimitPerMinute: this.props.rateLimitPerMinute,
      requestCount: this.props.requestCount,
      lastUsedAt: this.props.lastUsedAt?.toISOString() ?? null,
      expiresAt: this.props.expiresAt?.toISOString() ?? null,
      createdAt: this.props.createdAt.toISOString(),
      isExpiringSoon: this.isExpiringSoon(),
    }
  }
}
