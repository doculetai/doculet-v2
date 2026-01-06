/**
 * User Role Management API Route
 *
 * PUT /api/v2/users/[id]/role - Change user role (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ChangeRoleCommand, GetUserByIdQuery } from '@/application/user'
import {
  requireRole,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  changeRoleSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * PUT /api/v2/users/[id]/role
 *
 * Change a user's role.
 * Requires admin role. Cannot change own role.
 */
export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const admin = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await context.params)
    const body = await req.json()
    const data = validateBody(changeRoleSchema, body)

    // Prevent admin from changing their own role
    if (id === admin.id) {
      return handleError({
        code: 'FORBIDDEN',
        message: 'Cannot change your own role',
      })
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new ChangeRoleCommand(id, data.role, admin.id, data.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return updated user
    const userResult = await mediator.query(new GetUserByIdQuery(id))
    if (Result.isErr(userResult)) {
      return handleError(userResult.error)
    }

    return successResponse({
      message: `User role changed to ${data.role}`,
      user: userResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}
