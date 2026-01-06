/**
 * Face Match API Route
 *
 * POST /api/v2/identity/face-match - Match selfie against BVN/NIN photo
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { MatchFaceCommand } from '@/application/identity'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  faceMatchSchema,
} from '../../_shared'

/**
 * POST /api/v2/identity/face-match
 *
 * Match a selfie image against BVN or NIN photo.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = validateBody(faceMatchSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new MatchFaceCommand(
        user.id,
        body.selfieBase64,
        body.bvn,
        body.nin
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

