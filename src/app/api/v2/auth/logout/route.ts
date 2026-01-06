/**
 * Logout API Route
 *
 * POST /api/v2/auth/logout - Logout current session
 *
 * Uses the SupabaseLogoutCommand via clean architecture pattern.
 */

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { Result } from '@/domain/shared/types'
import { SupabaseLogoutCommand } from '@/application/auth/commands'
import { SupabaseLogoutHandler } from '@/application/auth/commands/supabase-logout'
import { createAuthLogoutService } from '@/infrastructure/auth'
import {
  noContentResponse,
  handleError,
} from '../../_shared'

/**
 * POST /api/v2/auth/logout
 *
 * Sign out the currently authenticated user.
 * Uses the SupabaseLogoutCommand via clean architecture pattern.
 * Invalidates the current session and clears cookies.
 */
export async function POST(_req: NextRequest) {
  try {
    // Create dependencies
    const supabase = await createClient()

    // Create service adapter
    const authLogoutService = createAuthLogoutService(supabase)

    // Create handler and execute command
    const handler = new SupabaseLogoutHandler(authLogoutService)
    const command = new SupabaseLogoutCommand()

    const result = await handler.execute(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
