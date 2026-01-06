/**
 * User Settings API Routes
 *
 * GET /api/v2/users/me/settings - Get user settings
 * PUT /api/v2/users/me/settings - Update user settings
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserSettingsQuery,
  UpdateSettingsCommand,
} from '@/application/user'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  updateSettingsSchema,
} from '../../../_shared'

/**
 * GET /api/v2/users/me/settings
 *
 * Get the current user's settings (notifications, 2FA, etc.)
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(new GetUserSettingsQuery(user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PUT /api/v2/users/me/settings
 *
 * Update the current user's settings.
 */
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(updateSettingsSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(new UpdateSettingsCommand(user.id, data))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return updated settings
    const settingsResult = await mediator.query(new GetUserSettingsQuery(user.id))
    if (Result.isErr(settingsResult)) {
      return handleError(settingsResult.error)
    }

    return successResponse(settingsResult.value)
  } catch (error) {
    return handleError(error)
  }
}
