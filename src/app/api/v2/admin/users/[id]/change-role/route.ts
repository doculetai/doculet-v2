/**
 * Change User Role API Route
 *
 * POST /api/v2/admin/users/:id/change-role - Change a user's role (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ChangeRoleCommand } from '@/application/user'
import {
  requireRole,
  successWithMessage,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  changeRoleSchema,
} from '../../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/admin/users/:id/change-role
 *
 * Change the role of a user.
 * Requires admin role.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)
    const body = validateBody(changeRoleSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new ChangeRoleCommand(id, body.role, user.id, body.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage(
      { userId: id, newRole: body.role },
      `User role changed to ${body.role}`
    )
  } catch (error) {
    return handleError(error)
  }
}
