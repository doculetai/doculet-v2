/**
 * Individual Verification API Routes
 *
 * GET /api/v2/verifications/[id] - Get verification details
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetVerificationByIdQuery } from '@/application/verification'
import {
  requireAuth,
  successResponse,
  handleError,
  notFoundResponse,
  validateParams,
  uuidSchema,
} from '../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * GET /api/v2/verifications/[id]
 *
 * Get full details for a specific verification.
 */
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await context.params)

    const mediator = await getMediator()
    const result = await mediator.query(new GetVerificationByIdQuery(id, user.id))

    if (Result.isErr(result)) {
      if (result.error.code === 'HANDLER_NOT_FOUND') {
        return notFoundResponse('Verification')
      }
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
