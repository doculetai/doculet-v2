/**
 * Admin User Detail API Route
 *
 * GET /api/v2/admin/users/:id - Get user details (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetUserByIdQuery } from '@/application/user'
import {
  requireRole,
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
} from '../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * GET /api/v2/admin/users/:id
 *
 * Get detailed information about a specific user.
 * Requires admin role.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(new GetUserByIdQuery(id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
