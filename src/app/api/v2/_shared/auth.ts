/**
 * API Authentication Utilities
 *
 * Provides authentication and authorization helpers for API routes.
 * These utilities integrate with Supabase Auth and enforce role-based access.
 */

import { createClient } from '@/lib/supabase/server'
import { NextRequest } from 'next/server'

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin'

export interface AuthenticatedUser {
  id: string
  email: string
  role: UserRole
  authId: string
  emailVerified: boolean
}

/**
 * Error thrown when authentication fails
 */
export class UnauthorizedError extends Error {
  readonly code = 'UNAUTHORIZED'
  readonly statusCode = 401

  constructor(message: string = 'Authentication required') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

/**
 * Error thrown when authorization fails (authenticated but not allowed)
 */
export class ForbiddenError extends Error {
  readonly code = 'FORBIDDEN'
  readonly statusCode = 403
  readonly requiredRole?: UserRole | UserRole[]

  constructor(message: string = 'Access denied', requiredRole?: UserRole | UserRole[]) {
    super(message)
    this.name = 'ForbiddenError'
    this.requiredRole = requiredRole
  }
}

/**
 * Require authentication for a route
 *
 * @param _req - Next.js request (reserved for future header-based auth)
 * @returns The authenticated user
 * @throws UnauthorizedError if not authenticated
 *
 * @example
 * ```typescript
 * export async function GET(req: NextRequest) {
 *   const user = await requireAuth(req)
 *   // user is guaranteed to be authenticated
 * }
 * ```
 */
export async function requireAuth(_req: NextRequest): Promise<AuthenticatedUser> {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new UnauthorizedError('Invalid or expired session')
  }

  // Get user profile for role
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, email_verified')
    .eq('auth_id', user.id)
    .single<{ id: string; role: UserRole | null; email_verified: boolean | null }>()

  if (!profile) {
    throw new UnauthorizedError('User profile not found')
  }

  return {
    id: profile.id,
    email: user.email ?? '',
    role: profile.role ?? 'student',
    authId: user.id,
    emailVerified: profile.email_verified ?? false,
  }
}

/**
 * Require authentication and specific role(s)
 *
 * @param req - Next.js request
 * @param allowedRoles - Single role or array of allowed roles
 * @returns The authenticated user
 * @throws UnauthorizedError if not authenticated
 * @throws ForbiddenError if role not allowed
 *
 * @example
 * ```typescript
 * // Single role
 * const user = await requireRole(req, 'admin')
 *
 * // Multiple roles
 * const user = await requireRole(req, ['admin', 'university'])
 * ```
 */
export async function requireRole(
  req: NextRequest,
  allowedRoles: UserRole | UserRole[]
): Promise<AuthenticatedUser> {
  const user = await requireAuth(req)

  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles]

  if (!roles.includes(user.role)) {
    throw new ForbiddenError(
      `This action requires ${roles.length > 1 ? 'one of these roles' : 'the role'}: ${roles.join(', ')}`,
      allowedRoles
    )
  }

  return user
}

/**
 * Require verified email for sensitive operations
 *
 * @param req - Next.js request
 * @returns The authenticated user with verified email
 * @throws UnauthorizedError if not authenticated
 * @throws ForbiddenError if email not verified
 */
export async function requireVerifiedEmail(req: NextRequest): Promise<AuthenticatedUser> {
  const user = await requireAuth(req)

  if (!user.emailVerified) {
    throw new ForbiddenError('Email verification required for this action')
  }

  return user
}

/**
 * Optional authentication - returns user if authenticated, null otherwise
 *
 * @param _req - Next.js request
 * @returns The authenticated user or null
 */
export async function optionalAuth(_req: NextRequest): Promise<AuthenticatedUser | null> {
  try {
    return await requireAuth(_req)
  } catch {
    return null
  }
}
