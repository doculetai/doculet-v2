/**
 * API Key Scope Value Object
 *
 * Defines the available permission scopes for partner API keys.
 */

export const API_KEY_SCOPES = [
  'verifications:read',
  'verifications:write',
  'documents:read',
  'documents:write',
  'webhooks:manage',
  'analytics:read',
  'sandbox:full'
] as const

export type ApiKeyScope = typeof API_KEY_SCOPES[number]

/**
 * Human-readable labels for API key scopes
 */
export const API_KEY_SCOPE_LABELS: Record<ApiKeyScope, string> = {
  'verifications:read': 'Read Verifications',
  'verifications:write': 'Create/Update Verifications',
  'documents:read': 'Read Documents',
  'documents:write': 'Upload/Update Documents',
  'webhooks:manage': 'Manage Webhooks',
  'analytics:read': 'Read Analytics',
  'sandbox:full': 'Full Sandbox Access',
}

/**
 * Descriptions for API key scopes
 */
export const API_KEY_SCOPE_DESCRIPTIONS: Record<ApiKeyScope, string> = {
  'verifications:read': 'View verification requests and their status',
  'verifications:write': 'Create new verification requests and update existing ones',
  'documents:read': 'Access and download user documents',
  'documents:write': 'Upload and modify documents',
  'webhooks:manage': 'Create, update, and delete webhook endpoints',
  'analytics:read': 'Access analytics and reporting data',
  'sandbox:full': 'Full access to sandbox testing environment',
}

/**
 * API Key Scope value object class
 */
export class ApiKeyScopeVO {
  private constructor(private readonly scopes: ApiKeyScope[]) {}

  static create(scopes: string[]): ApiKeyScopeVO {
    const validScopes = scopes.filter((scope): scope is ApiKeyScope =>
      API_KEY_SCOPES.includes(scope as ApiKeyScope)
    )
    return new ApiKeyScopeVO(validScopes)
  }

  static all(): ApiKeyScopeVO {
    return new ApiKeyScopeVO([...API_KEY_SCOPES])
  }

  static empty(): ApiKeyScopeVO {
    return new ApiKeyScopeVO([])
  }

  static sandbox(): ApiKeyScopeVO {
    return new ApiKeyScopeVO(['sandbox:full'])
  }

  static production(): ApiKeyScopeVO {
    return new ApiKeyScopeVO([
      'verifications:read',
      'verifications:write',
      'documents:read',
      'documents:write',
      'analytics:read',
    ])
  }

  getScopes(): ApiKeyScope[] {
    return [...this.scopes]
  }

  hasScope(scope: ApiKeyScope): boolean {
    return this.scopes.includes(scope)
  }

  hasAnyScope(scopes: ApiKeyScope[]): boolean {
    return scopes.some(scope => this.scopes.includes(scope))
  }

  hasAllScopes(scopes: ApiKeyScope[]): boolean {
    return scopes.every(scope => this.scopes.includes(scope))
  }

  canRead(resource: 'verifications' | 'documents' | 'analytics'): boolean {
    const scope = `${resource}:read` as ApiKeyScope
    return this.hasScope(scope) || this.hasScope('sandbox:full')
  }

  canWrite(resource: 'verifications' | 'documents' | 'webhooks'): boolean {
    const scope = `${resource}:${resource === 'webhooks' ? 'manage' : 'write'}` as ApiKeyScope
    return this.hasScope(scope) || this.hasScope('sandbox:full')
  }

  addScope(scope: ApiKeyScope): ApiKeyScopeVO {
    if (this.scopes.includes(scope)) {
      return this
    }
    return new ApiKeyScopeVO([...this.scopes, scope])
  }

  removeScope(scope: ApiKeyScope): ApiKeyScopeVO {
    return new ApiKeyScopeVO(this.scopes.filter(s => s !== scope))
  }

  isEmpty(): boolean {
    return this.scopes.length === 0
  }

  count(): number {
    return this.scopes.length
  }

  equals(other: ApiKeyScopeVO): boolean {
    if (this.scopes.length !== other.scopes.length) {
      return false
    }
    return this.scopes.every(scope => other.scopes.includes(scope))
  }

  toArray(): string[] {
    return [...this.scopes]
  }

  toString(): string {
    return this.scopes.join(', ')
  }
}
