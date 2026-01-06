/**
 * NIN Verification API Route
 *
 * POST /api/v2/identity/verify-nin - Verify NIN
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { StartNINVerificationCommand } from '@/application/identity'
import {
  requireAuth,
  createdResponse,
  handleError,
  validateBody,
  verifyNINSchema,
} from '../../_shared'

/**
 * POST /api/v2/identity/verify-nin
 *
 * Start NIN verification process.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = validateBody(verifyNINSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new StartNINVerificationCommand(
        user.id,
        body.nin,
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

