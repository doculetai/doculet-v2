/**
 * BVN Verification API Route
 *
 * POST /api/v2/identity/verify-bvn - Verify BVN
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { StartBVNVerificationCommand } from '@/application/identity'
import {
  requireAuth,
  createdResponse,
  handleError,
  validateBody,
  verifyBVNSchema,
} from '../../_shared'

/**
 * POST /api/v2/identity/verify-bvn
 *
 * Start BVN verification process.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = validateBody(verifyBVNSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new StartBVNVerificationCommand(
        user.id,
        body.bvn,
        body.providedName
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({
      verificationId: result.value,
      status: 'in_progress',
    })
  } catch (error) {
    return handleError(error)
  }
}

