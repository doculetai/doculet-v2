/**
 * Session Management API Route
 *
 * DELETE /api/v2/auth/sessions/[id] - Revoke a specific session
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { LogoutCommand } from '@/application/auth/commands/logout'
import {
  requireAuth,
  successResponse,
  handleError,
  errorResponse,
} from '../../../_shared'

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * DELETE /api/v2/auth/sessions/[id]
 *
 * Revoke a specific session by ID.
 * Users can only revoke their own sessions.
 */
export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = await context.params

    if (!id) {
      return errorResponse('Session ID is required', 'VALIDATION_ERROR', 400)
    }

    const mediator = await getMediator()
    const command = new LogoutCommand(id, user.id)
    const result = await mediator.send(command)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

