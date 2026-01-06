/**
 * Use Free Verification API Route
 *
 * POST /api/v2/wallet/use-free-verification - Use a free verification quota
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { UseFreeVerificationCommand } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateBody,
  uuidSchema,
} from '../../_shared'
import { z } from 'zod'

const useFreeVerificationSchema = z.object({
  verificationId: uuidSchema,
})

/**
 * POST /api/v2/wallet/use-free-verification
 *
 * Use one of the user's free verification quota.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(useFreeVerificationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new UseFreeVerificationCommand(
        user.id,
        data.verificationId
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Free verification used successfully' })
  } catch (error) {
    return handleError(error)
  }
}
