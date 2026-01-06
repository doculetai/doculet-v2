/**
 * Activate User API Route
 *
 * POST /api/v2/admin/users/:id/activate - Activate a user (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ActivateUserCommand } from '@/application/user'
import {
  requireRole,
  successWithMessage,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

const bodySchema = z.object({
  reason: z.string().max(500).optional(),
})

/**
 * POST /api/v2/admin/users/:id/activate
 *
 * Activate a deactivated or suspended user.
 * Requires admin role.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)
    const body = validateBody(bodySchema, await req.json().catch(() => ({})))

    const mediator = await getMediator()
    const result = await mediator.send(
      new ActivateUserCommand(id, user.id, body.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage(
      { userId: id },
      'User activated successfully'
    )
  } catch (error) {
    return handleError(error)
  }
}
