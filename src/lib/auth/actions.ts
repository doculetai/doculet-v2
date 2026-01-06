'use server'

/**
 * Server Actions for Authentication
 *
 * Provides server-side authentication utilities using the application layer.
 * Uses queries via the clean architecture pattern.
 */

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Result } from '@/domain/shared/types'
import { SupabaseLogoutCommand } from '@/application/auth/commands'
import { SupabaseLogoutHandler } from '@/application/auth/commands/supabase-logout'
import { GetAuthUserQuery, GetUserRoleQuery } from '@/application/auth/queries'
import { GetAuthUserHandler } from '@/application/auth/queries/get-auth-user'
import { GetUserRoleHandler } from '@/application/auth/queries/get-user-role'
import {
  createAuthLogoutService,
  createGetUserService,
  createUserRoleService,
} from '@/infrastructure/auth'
import type { User } from '@supabase/supabase-js'

/**
 * User role type
 */
type UserRole = 'student' | 'sponsor' | 'university' | 'admin' | 'partner'

/**
 * Signs out the current user and redirects to login page
 * Uses the SupabaseLogoutCommand via clean architecture pattern.
 */
export async function signOut(): Promise<never> {
  const supabase = await createClient()
  const authLogoutService = createAuthLogoutService(supabase)

  const handler = new SupabaseLogoutHandler(authLogoutService)
  const command = new SupabaseLogoutCommand()

  // Execute logout (we don't need to check result since we redirect regardless)
  await handler.execute(command)

  redirect('/login')
}

/**
 * Gets the currently authenticated user
 * Returns null if no user is authenticated
 * Uses the GetAuthUserQuery via clean architecture pattern.
 */
export async function getAuthUser(): Promise<User | null> {
  const supabase = await createClient()
  const getUserService = createGetUserService(supabase)

  const handler = new GetAuthUserHandler(getUserService)
  const query = new GetAuthUserQuery()

  const result = await handler.execute(query)

  if (Result.isErr(result) || !result.value) {
    return null
  }

  // Convert AuthUserDTO to Supabase User type for backward compatibility
  const authUser = result.value
  return {
    id: authUser.id,
    email: authUser.email,
    email_confirmed_at: authUser.emailConfirmedAt?.toISOString(),
    phone: authUser.phone,
    created_at: authUser.createdAt.toISOString(),
    updated_at: authUser.updatedAt.toISOString(),
    user_metadata: authUser.userMetadata,
    app_metadata: {},
    aud: 'authenticated',
  } as User
}

/**
 * Requires authentication - redirects to login if not authenticated
 * Returns the authenticated user if successful
 *
 * @param redirectTo - Optional URL to redirect to after login (defaults to current page)
 */
export async function requireAuth(redirectTo?: string): Promise<User> {
  const user = await getAuthUser()

  if (!user) {
    const loginUrl = redirectTo
      ? `/login?callbackUrl=${encodeURIComponent(redirectTo)}`
      : '/login'
    redirect(loginUrl)
  }

  return user
}

/**
 * Gets the user's role from their profile
 * Returns null if not authenticated or no profile exists
 * Uses the GetUserRoleQuery via clean architecture pattern.
 */
export async function getUserRole(): Promise<UserRole | null> {
  const supabase = await createClient()
  const userRoleService = createUserRoleService(supabase)

  const handler = new GetUserRoleHandler(userRoleService)
  const query = new GetUserRoleQuery()

  const result = await handler.execute(query)

  if (Result.isErr(result) || !result.value) {
    return null
  }

  return result.value.role
}

/**
 * Requires a specific role - redirects if user doesn't have the required role
 *
 * @param allowedRoles - Array of roles that are allowed access
 * @param redirectTo - URL to redirect to if unauthorized (defaults to /onboarding for no role, /forbidden for wrong role)
 */
export async function requireRole(
  allowedRoles: Array<UserRole>,
  redirectTo = '/forbidden'
): Promise<{ user: User; role: UserRole }> {
  const user = await requireAuth()
  const role = await getUserRole()

  // If no role, user needs to complete onboarding
  if (!role) {
    redirect('/onboarding')
  }

  // If role doesn't match, redirect to appropriate dashboard or forbidden
  if (!allowedRoles.includes(role)) {
    // Redirect to user's actual dashboard instead of forbidden
    const dashboardPaths: Record<string, string> = {
      student: '/student',
      sponsor: '/sponsor',
      university: '/university',
      admin: '/admin',
      partner: '/partner',
    }
    redirect(dashboardPaths[role] || redirectTo)
  }

  return { user, role }
}
