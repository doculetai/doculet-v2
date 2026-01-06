/**
 * Liveness Check API Route
 *
 * POST /api/v2/identity/liveness - Check liveness of selfie
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CheckLivenessCommand } from '@/application/identity'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  livenessCheckSchema,
} from '../../_shared'

/**
 * POST /api/v2/identity/liveness
 *
 * Check if a selfie image is from a live person.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = validateBody(livenessCheckSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new CheckLivenessCommand(user.id, body.selfieBase64)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

