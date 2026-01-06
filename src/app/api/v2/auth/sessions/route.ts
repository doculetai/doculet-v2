/**
 * Sessions API Route
 *
 * GET /api/v2/auth/sessions - Get all active sessions
 * DELETE /api/v2/auth/sessions - Revoke all other sessions
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetActiveSessionsQuery } from '@/application/auth/queries/get-active-sessions'
import { LogoutAllSessionsCommand } from '@/application/auth/commands/logout-all-sessions'
import {
  requireAuth,
  successResponse,
  handleError,
} from '../../_shared'
// Note: noContentResponse is available but not used in this route
import { createClient } from '@/lib/supabase/server'

/**
 * GET /api/v2/auth/sessions
 *
 * Get all active sessions for the authenticated user.
 * Returns session list with device info, location, and last activity.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Get current session ID from Supabase
    const supabase = await createClient()
    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession()
    const currentSessionId = currentSession?.access_token

    const mediator = await getMediator()
    const query = new GetActiveSessionsQuery(user.id, currentSessionId)
    const result = await mediator.query(query)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * DELETE /api/v2/auth/sessions
 *
 * Revoke all other sessions for the authenticated user (excluding current session).
 * This is useful for security when a user suspects their account has been compromised.
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Get current session ID from Supabase
    const supabase = await createClient()
    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession()
    const currentSessionId = currentSession?.access_token

    const mediator = await getMediator()
    const command = new LogoutAllSessionsCommand(user.id, currentSessionId, true) // excludeCurrentSession = true
    const result = await mediator.send(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

