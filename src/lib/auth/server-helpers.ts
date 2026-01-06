/**
 * Server-Side Authentication Helpers
 *
 * Utilities for getting authenticated user information in server components.
 * Uses the application layer via clean architecture pattern.
 */

import { createClient } from '@/lib/supabase/server'
import { Result } from '@/domain/shared/types'
import { GetAuthUserQuery, GetUserRoleQuery } from '@/application/auth/queries'
import { GetAuthUserHandler } from '@/application/auth/queries/get-auth-user'
import { GetUserRoleHandler } from '@/application/auth/queries/get-user-role'
import { createGetUserService, createUserRoleService } from '@/infrastructure/auth'
import type { User } from '@supabase/supabase-js'

/**
 * Get the current authenticated user ID from server component
 * Returns null if not authenticated
 * Uses the GetUserRoleQuery to get the profile ID.
 */
export async function getServerUserId(): Promise<string | null> {
  const supabase = await createClient()
  const userRoleService = createUserRoleService(supabase)

  const handler = new GetUserRoleHandler(userRoleService)
  const query = new GetUserRoleQuery()

  const result = await handler.execute(query)

  if (Result.isErr(result) || !result.value) {
    return null
  }

  return result.value.profileId
}

/**
 * Get the current authenticated user with profile
 * Returns null if not authenticated
 * Uses application layer queries via clean architecture pattern.
 */
export async function getServerUser(): Promise<{ user: User; userId: string; role: string } | null> {
  const supabase = await createClient()

  // Get auth user
  const getUserService = createGetUserService(supabase)
  const authHandler = new GetAuthUserHandler(getUserService)
  const authQuery = new GetAuthUserQuery()

  const authResult = await authHandler.execute(authQuery)

  if (Result.isErr(authResult) || !authResult.value) {
    return null
  }

  // Get user role and profile ID
  const userRoleService = createUserRoleService(supabase)
  const roleHandler = new GetUserRoleHandler(userRoleService)
  const roleQuery = new GetUserRoleQuery()

  const roleResult = await roleHandler.execute(roleQuery)

  if (Result.isErr(roleResult) || !roleResult.value) {
    return null
  }

  const authUser = authResult.value
  const userRole = roleResult.value

  // Convert AuthUserDTO to Supabase User type for backward compatibility
  const user: User = {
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

  return {
    user,
    userId: userRole.profileId,
    role: userRole.role,
  }
}

