/**
 * API Authorization Middleware
 *
 * Provides resource-level authorization for API routes.
 * Integrates with domain authorization policies.
 */

import { NextResponse } from 'next/server'
import type { AuthenticatedUser, UserRole } from './auth'
import {
  type Action,
  type AuthorizationContext,
  type AuthorizationDecision,
  type IAuthorizationPolicy,
  AuthorizationError,
  DocumentAuthorizationPolicy,
  SponsorshipAuthorizationPolicy,
  ApplicationAuthorizationPolicy,
  DisbursementAuthorizationPolicy,
  WalletAuthorizationPolicy,
  type DocumentResource,
  type SponsorshipResource,
  type ApplicationResource,
  type DisbursementResource,
  type WalletResource,
} from '@/domain/shared/authorization/policies'

// ============================================================================
// Types
// ============================================================================

export type ResourceType =
  | 'document'
  | 'sponsorship'
  | 'application'
  | 'disbursement'
  | 'wallet'
  | 'user'
  | 'verification'

// Re-export for convenience
export type { Action, AuthorizationContext, AuthorizationDecision }
export { AuthorizationError }

// ============================================================================
// Policy Registry
// ============================================================================

const policyRegistry: Record<string, IAuthorizationPolicy<unknown>> = {
  document: new DocumentAuthorizationPolicy(),
  sponsorship: new SponsorshipAuthorizationPolicy(),
  application: new ApplicationAuthorizationPolicy(),
  disbursement: new DisbursementAuthorizationPolicy(),
  wallet: new WalletAuthorizationPolicy(),
}

/**
 * Get the authorization policy for a resource type
 */
export function getPolicy<T>(resourceType: ResourceType): IAuthorizationPolicy<T> | null {
  return (policyRegistry[resourceType] as IAuthorizationPolicy<T>) ?? null
}

// ============================================================================
// Authorization Helpers
// ============================================================================

/**
 * Build authorization context from authenticated user
 */
export function buildAuthContext(
  user: AuthenticatedUser,
  organizationId?: string,
  metadata?: Record<string, unknown>
): AuthorizationContext {
  return {
    userId: user.id,
    userRole: user.role as UserRole,
    organizationId,
    metadata,
  }
}

/**
 * Check if user can perform action on resource
 */
export async function authorize<T>(
  resourceType: ResourceType,
  action: Action,
  resource: T,
  context: AuthorizationContext
): Promise<AuthorizationDecision> {
  const policy = getPolicy<T>(resourceType)

  if (!policy) {
    // No policy defined - default to admin-only
    if (context.userRole === 'admin') {
      return { allowed: true, reason: 'Admin access (no policy defined)' }
    }
    return { allowed: false, reason: `No authorization policy for ${resourceType}` }
  }

  return policy.canPerform(action, resource, context)
}

/**
 * Check authorization and throw if not allowed
 */
export async function requireAuthorization<T>(
  resourceType: ResourceType,
  action: Action,
  resource: T & { id?: string },
  context: AuthorizationContext
): Promise<void> {
  const decision = await authorize(resourceType, action, resource, context)

  if (!decision.allowed) {
    throw new AuthorizationError(
      action,
      resourceType,
      resource.id,
      decision.reason
    )
  }
}

/**
 * Authorization error response helper
 */
export function authorizationErrorResponse(error: AuthorizationError): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: error.message,
        action: error.action,
        resourceType: error.resourceType,
        resourceId: error.resourceId,
      },
    },
    { status: 403 }
  )
}

// ============================================================================
// Resource-Specific Authorization Functions
// ============================================================================

/**
 * Authorize document access
 */
export async function authorizeDocument(
  action: Action,
  document: DocumentResource,
  user: AuthenticatedUser,
  organizationId?: string
): Promise<AuthorizationDecision> {
  const context = buildAuthContext(user, organizationId)
  return authorize('document', action, document, context)
}

/**
 * Authorize sponsorship access
 */
export async function authorizeSponsorship(
  action: Action,
  sponsorship: SponsorshipResource,
  user: AuthenticatedUser,
  organizationId?: string
): Promise<AuthorizationDecision> {
  const context = buildAuthContext(user, organizationId)
  return authorize('sponsorship', action, sponsorship, context)
}

/**
 * Authorize application access
 */
export async function authorizeApplication(
  action: Action,
  application: ApplicationResource,
  user: AuthenticatedUser,
  organizationId?: string
): Promise<AuthorizationDecision> {
  const context = buildAuthContext(user, organizationId)
  return authorize('application', action, application, context)
}

/**
 * Authorize disbursement access
 */
export async function authorizeDisbursement(
  action: Action,
  disbursement: DisbursementResource,
  user: AuthenticatedUser
): Promise<AuthorizationDecision> {
  const context = buildAuthContext(user)
  return authorize('disbursement', action, disbursement, context)
}

/**
 * Authorize wallet access
 */
export async function authorizeWallet(
  action: Action,
  wallet: WalletResource,
  user: AuthenticatedUser
): Promise<AuthorizationDecision> {
  const context = buildAuthContext(user)
  return authorize('wallet', action, wallet, context)
}

// ============================================================================
// Convenience Assertions
// ============================================================================

/**
 * Assert user can read document
 */
export async function assertCanReadDocument(
  document: DocumentResource,
  user: AuthenticatedUser,
  organizationId?: string
): Promise<void> {
  const decision = await authorizeDocument('read', document, user, organizationId)
  if (!decision.allowed) {
    throw new AuthorizationError('read', 'document', document.id, decision.reason)
  }
}

/**
 * Assert user can update document
 */
export async function assertCanUpdateDocument(
  document: DocumentResource,
  user: AuthenticatedUser
): Promise<void> {
  const decision = await authorizeDocument('update', document, user)
  if (!decision.allowed) {
    throw new AuthorizationError('update', 'document', document.id, decision.reason)
  }
}

/**
 * Assert user can delete document
 */
export async function assertCanDeleteDocument(
  document: DocumentResource,
  user: AuthenticatedUser
): Promise<void> {
  const decision = await authorizeDocument('delete', document, user)
  if (!decision.allowed) {
    throw new AuthorizationError('delete', 'document', document.id, decision.reason)
  }
}

/**
 * Assert user can read sponsorship
 */
export async function assertCanReadSponsorship(
  sponsorship: SponsorshipResource,
  user: AuthenticatedUser,
  organizationId?: string
): Promise<void> {
  const decision = await authorizeSponsorship('read', sponsorship, user, organizationId)
  if (!decision.allowed) {
    throw new AuthorizationError('read', 'sponsorship', sponsorship.id, decision.reason)
  }
}

/**
 * Assert user can approve sponsorship
 */
export async function assertCanApproveSponsorship(
  sponsorship: SponsorshipResource,
  user: AuthenticatedUser,
  organizationId?: string
): Promise<void> {
  const decision = await authorizeSponsorship('approve', sponsorship, user, organizationId)
  if (!decision.allowed) {
    throw new AuthorizationError('approve', 'sponsorship', sponsorship.id, decision.reason)
  }
}

/**
 * Assert user can read disbursement
 */
export async function assertCanReadDisbursement(
  disbursement: DisbursementResource,
  user: AuthenticatedUser
): Promise<void> {
  const decision = await authorizeDisbursement('read', disbursement, user)
  if (!decision.allowed) {
    throw new AuthorizationError('read', 'disbursement', disbursement.id, decision.reason)
  }
}

/**
 * Assert user can transfer from wallet
 */
export async function assertCanTransferFromWallet(
  wallet: WalletResource,
  user: AuthenticatedUser
): Promise<void> {
  const decision = await authorizeWallet('transfer', wallet, user)
  if (!decision.allowed) {
    throw new AuthorizationError('transfer', 'wallet', wallet.id, decision.reason)
  }
}
