/**
 * Suspend User API Route
 *
 * POST /api/v2/admin/users/:id/suspend - Suspend a user (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SuspendUserCommand } from '@/application/user'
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
  reason: z.string().min(1).max(500),
  suspendedUntil: z.string().datetime().optional(),
})

/**
 * POST /api/v2/admin/users/:id/suspend
 *
 * Suspend an active user.
 * Requires admin role.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)
    const body = validateBody(bodySchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new SuspendUserCommand(
        id,
        user.id,
        body.reason,
        body.suspendedUntil ? new Date(body.suspendedUntil) : undefined
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage(
      { userId: id },
      'User suspended successfully'
    )
  } catch (error) {
    return handleError(error)
  }
}

