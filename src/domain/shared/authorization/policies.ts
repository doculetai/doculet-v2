/**
 * Authorization Policies
 *
 * Resource-level authorization policies that determine whether a user
 * can perform specific actions on specific resources.
 *
 * These policies are used in conjunction with role-based access control
 * to provide fine-grained authorization.
 */

// ============================================================================
// Types
// ============================================================================

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin' | 'partner'

export type Action =
  | 'read'
  | 'write'
  | 'create'
  | 'update'
  | 'delete'
  | 'approve'
  | 'reject'
  | 'share'
  | 'transfer'
  | 'verify'

export interface AuthorizationContext {
  userId: string
  userRole: UserRole
  resourceOwnerId?: string
  organizationId?: string
  metadata?: Record<string, unknown>
}

export interface AuthorizationDecision {
  allowed: boolean
  reason?: string
  conditions?: Record<string, unknown>
}

/**
 * Generic authorization policy interface
 */
export interface IAuthorizationPolicy<TResource> {
  /**
   * Check if the user can perform the action on the resource
   */
  canPerform(
    action: Action,
    resource: TResource,
    context: AuthorizationContext
  ): Promise<AuthorizationDecision>

  /**
   * Get the actions a user can perform on a resource
   */
  getAllowedActions(
    resource: TResource,
    context: AuthorizationContext
  ): Promise<Action[]>
}

// ============================================================================
// Authorization Errors
// ============================================================================

export class AuthorizationError extends Error {
  readonly code = 'AUTHORIZATION_ERROR'
  readonly action: Action
  readonly resourceType: string
  readonly resourceId?: string

  constructor(
    action: Action,
    resourceType: string,
    resourceId?: string,
    reason?: string
  ) {
    super(
      reason ||
        `User is not authorized to ${action} ${resourceType}${resourceId ? ` (${resourceId})` : ''}`
    )
    this.name = 'AuthorizationError'
    this.action = action
    this.resourceType = resourceType
    this.resourceId = resourceId
  }
}

// ============================================================================
// Document Authorization Policy
// ============================================================================

export interface DocumentResource {
  id: string
  ownerId: string
  status: string
  sharedWith?: string[]
  organizationId?: string
}

export class DocumentAuthorizationPolicy
  implements IAuthorizationPolicy<DocumentResource>
{
  async canPerform(
    action: Action,
    resource: DocumentResource,
    context: AuthorizationContext
  ): Promise<AuthorizationDecision> {
    // Admin can do anything
    if (context.userRole === 'admin') {
      return { allowed: true, reason: 'Admin access' }
    }

    // Owner can do most things
    const isOwner = resource.ownerId === context.userId
    const isSharedWith = resource.sharedWith?.includes(context.userId) ?? false

    switch (action) {
      case 'read':
        // Owner, shared users, and organization members can read
        if (isOwner || isSharedWith) {
          return { allowed: true }
        }
        // University can read documents from their students
        if (
          context.userRole === 'university' &&
          resource.organizationId === context.organizationId
        ) {
          return { allowed: true, reason: 'University access to student document' }
        }
        // Sponsor can read documents shared with them
        if (context.userRole === 'sponsor' && isSharedWith) {
          return { allowed: true, reason: 'Sponsor access via sharing' }
        }
        return { allowed: false, reason: 'Not authorized to view this document' }

      case 'write':
      case 'update':
        // Only owner can update
        if (isOwner) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Only document owner can update' }

      case 'delete':
        // Only owner can delete, and only if not verified
        if (isOwner && resource.status !== 'verified') {
          return { allowed: true }
        }
        if (isOwner && resource.status === 'verified') {
          return { allowed: false, reason: 'Cannot delete verified documents' }
        }
        return { allowed: false, reason: 'Only document owner can delete' }

      case 'share':
        // Owner can share
        if (isOwner) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Only document owner can share' }

      case 'verify':
        // University can verify (admin already returned early)
        if (context.userRole === 'university') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Only admin or university can verify documents' }

      default:
        return { allowed: false, reason: `Action ${action} not supported` }
    }
  }

  async getAllowedActions(
    resource: DocumentResource,
    context: AuthorizationContext
  ): Promise<Action[]> {
    const actions: Action[] = []
    const allActions: Action[] = ['read', 'write', 'update', 'delete', 'share', 'verify']

    for (const action of allActions) {
      const decision = await this.canPerform(action, resource, context)
      if (decision.allowed) {
        actions.push(action)
      }
    }

    return actions
  }
}

// ============================================================================
// Sponsorship Authorization Policy
// ============================================================================

export interface SponsorshipResource {
  id: string
  sponsorId: string
  studentId: string
  status: string
  universityId?: string
}

export class SponsorshipAuthorizationPolicy
  implements IAuthorizationPolicy<SponsorshipResource>
{
  async canPerform(
    action: Action,
    resource: SponsorshipResource,
    context: AuthorizationContext
  ): Promise<AuthorizationDecision> {
    // Admin can do anything
    if (context.userRole === 'admin') {
      return { allowed: true, reason: 'Admin access' }
    }

    const isSponsor = resource.sponsorId === context.userId
    const isStudent = resource.studentId === context.userId
    const isUniversity =
      context.userRole === 'university' &&
      resource.universityId === context.organizationId

    switch (action) {
      case 'read':
        // Sponsor, student, and associated university can read
        if (isSponsor || isStudent || isUniversity) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to view this sponsorship' }

      case 'create':
        // Only sponsors can create sponsorships
        if (context.userRole === 'sponsor') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Only sponsors can create sponsorships' }

      case 'update':
        // Sponsor can update pending sponsorships
        if (isSponsor && resource.status === 'pending') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Cannot update this sponsorship' }

      case 'approve':
        // Student can accept, university can approve
        if (isStudent && resource.status === 'pending') {
          return { allowed: true, reason: 'Student can accept pending sponsorship' }
        }
        if (isUniversity && resource.status === 'accepted') {
          return { allowed: true, reason: 'University can approve accepted sponsorship' }
        }
        return { allowed: false, reason: 'Not authorized to approve' }

      case 'reject':
        // Student can reject, university can reject
        if (isStudent && resource.status === 'pending') {
          return { allowed: true }
        }
        if (isUniversity && resource.status === 'accepted') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to reject' }

      case 'delete':
        // Sponsor can cancel pending sponsorships
        if (isSponsor && resource.status === 'pending') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Cannot cancel this sponsorship' }

      default:
        return { allowed: false, reason: `Action ${action} not supported` }
    }
  }

  async getAllowedActions(
    resource: SponsorshipResource,
    context: AuthorizationContext
  ): Promise<Action[]> {
    const actions: Action[] = []
    const allActions: Action[] = [
      'read',
      'create',
      'update',
      'approve',
      'reject',
      'delete',
    ]

    for (const action of allActions) {
      const decision = await this.canPerform(action, resource, context)
      if (decision.allowed) {
        actions.push(action)
      }
    }

    return actions
  }
}

// ============================================================================
// Application Authorization Policy
// ============================================================================

export interface ApplicationResource {
  id: string
  studentId: string
  universityId: string
  programId: string
  status: string
}

export class ApplicationAuthorizationPolicy
  implements IAuthorizationPolicy<ApplicationResource>
{
  async canPerform(
    action: Action,
    resource: ApplicationResource,
    context: AuthorizationContext
  ): Promise<AuthorizationDecision> {
    // Admin can do anything
    if (context.userRole === 'admin') {
      return { allowed: true, reason: 'Admin access' }
    }

    const isStudent = resource.studentId === context.userId
    const isUniversity =
      context.userRole === 'university' &&
      resource.universityId === context.organizationId

    switch (action) {
      case 'read':
        if (isStudent || isUniversity) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to view this application' }

      case 'create':
        if (context.userRole === 'student') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Only students can create applications' }

      case 'update':
        // Student can update draft applications
        if (isStudent && resource.status === 'draft') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Cannot update this application' }

      case 'approve':
        // University can approve submitted applications
        if (isUniversity && resource.status === 'submitted') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to approve' }

      case 'reject':
        // University can reject submitted applications
        if (isUniversity && resource.status === 'submitted') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to reject' }

      case 'delete':
        // Student can withdraw draft or submitted applications
        if (isStudent && ['draft', 'submitted'].includes(resource.status)) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Cannot withdraw this application' }

      default:
        return { allowed: false, reason: `Action ${action} not supported` }
    }
  }

  async getAllowedActions(
    resource: ApplicationResource,
    context: AuthorizationContext
  ): Promise<Action[]> {
    const actions: Action[] = []
    const allActions: Action[] = [
      'read',
      'create',
      'update',
      'approve',
      'reject',
      'delete',
    ]

    for (const action of allActions) {
      const decision = await this.canPerform(action, resource, context)
      if (decision.allowed) {
        actions.push(action)
      }
    }

    return actions
  }
}

// ============================================================================
// Disbursement Authorization Policy
// ============================================================================

export interface DisbursementResource {
  id: string
  sponsorId: string
  recipientId: string
  sponsorshipId: string
  status: string
  requiresApproval: boolean
}

export class DisbursementAuthorizationPolicy
  implements IAuthorizationPolicy<DisbursementResource>
{
  async canPerform(
    action: Action,
    resource: DisbursementResource,
    context: AuthorizationContext
  ): Promise<AuthorizationDecision> {
    // Admin can do anything
    if (context.userRole === 'admin') {
      return { allowed: true, reason: 'Admin access' }
    }

    const isSponsor = resource.sponsorId === context.userId
    const isRecipient = resource.recipientId === context.userId

    switch (action) {
      case 'read':
        if (isSponsor || isRecipient) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to view this disbursement' }

      case 'create':
        // Only sponsors can create disbursements
        if (context.userRole === 'sponsor') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Only sponsors can create disbursements' }

      case 'approve':
        // Sponsor can approve if requires approval
        if (isSponsor && resource.status === 'pending' && resource.requiresApproval) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to approve' }

      case 'reject':
        // Sponsor can reject pending disbursements
        if (isSponsor && resource.status === 'pending') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to reject' }

      case 'delete':
        // Sponsor can cancel pending disbursements
        if (isSponsor && resource.status === 'pending') {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Cannot cancel this disbursement' }

      default:
        return { allowed: false, reason: `Action ${action} not supported` }
    }
  }

  async getAllowedActions(
    resource: DisbursementResource,
    context: AuthorizationContext
  ): Promise<Action[]> {
    const actions: Action[] = []
    const allActions: Action[] = ['read', 'create', 'approve', 'reject', 'delete']

    for (const action of allActions) {
      const decision = await this.canPerform(action, resource, context)
      if (decision.allowed) {
        actions.push(action)
      }
    }

    return actions
  }
}

// ============================================================================
// Wallet Authorization Policy
// ============================================================================

export interface WalletResource {
  id: string
  ownerId: string
  status: string
}

export class WalletAuthorizationPolicy
  implements IAuthorizationPolicy<WalletResource>
{
  async canPerform(
    action: Action,
    resource: WalletResource,
    context: AuthorizationContext
  ): Promise<AuthorizationDecision> {
    // Admin can do anything
    if (context.userRole === 'admin') {
      return { allowed: true, reason: 'Admin access' }
    }

    const isOwner = resource.ownerId === context.userId

    switch (action) {
      case 'read':
        if (isOwner) {
          return { allowed: true }
        }
        return { allowed: false, reason: 'Not authorized to view this wallet' }

      case 'write':
      case 'update':
        // Only owner can update wallet settings
        if (isOwner && resource.status !== 'frozen') {
          return { allowed: true }
        }
        if (resource.status === 'frozen') {
          return { allowed: false, reason: 'Wallet is frozen' }
        }
        return { allowed: false, reason: 'Not authorized to modify this wallet' }

      case 'transfer':
        // Owner can transfer if wallet is active
        if (isOwner && resource.status === 'active') {
          return { allowed: true }
        }
        if (resource.status !== 'active') {
          return { allowed: false, reason: 'Wallet is not active' }
        }
        return { allowed: false, reason: 'Not authorized to transfer from this wallet' }

      default:
        return { allowed: false, reason: `Action ${action} not supported` }
    }
  }

  async getAllowedActions(
    resource: WalletResource,
    context: AuthorizationContext
  ): Promise<Action[]> {
    const actions: Action[] = []
    const allActions: Action[] = ['read', 'write', 'update', 'transfer']

    for (const action of allActions) {
      const decision = await this.canPerform(action, resource, context)
      if (decision.allowed) {
        actions.push(action)
      }
    }

    return actions
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

export function createDocumentPolicy(): DocumentAuthorizationPolicy {
  return new DocumentAuthorizationPolicy()
}

export function createSponsorshipPolicy(): SponsorshipAuthorizationPolicy {
  return new SponsorshipAuthorizationPolicy()
}

export function createApplicationPolicy(): ApplicationAuthorizationPolicy {
  return new ApplicationAuthorizationPolicy()
}

export function createDisbursementPolicy(): DisbursementAuthorizationPolicy {
  return new DisbursementAuthorizationPolicy()
}

export function createWalletPolicy(): WalletAuthorizationPolicy {
  return new WalletAuthorizationPolicy()
}
