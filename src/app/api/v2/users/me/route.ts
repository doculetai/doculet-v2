/**
 * Current User API Routes
 *
 * GET /api/v2/users/me - Get current user profile
 * PUT /api/v2/users/me - Update current user profile
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserByIdQuery,
  UpdateProfileCommand,
} from '@/application/user'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  updateProfileSchema,
} from '../../_shared'

/**
 * GET /api/v2/users/me
 *
 * Get the current authenticated user's full profile.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(new GetUserByIdQuery(user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PUT /api/v2/users/me
 *
 * Update the current authenticated user's profile.
 */
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(updateProfileSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(new UpdateProfileCommand(user.id, data))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return updated user
    const userResult = await mediator.query(new GetUserByIdQuery(user.id))
    if (Result.isErr(userResult)) {
      return handleError(userResult.error)
    }

    return successResponse(userResult.value)
  } catch (error) {
    return handleError(error)
  }
}
