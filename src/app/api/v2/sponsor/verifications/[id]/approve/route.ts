/**
 * Sponsor Verification Approve API Route
 *
 * POST /api/v2/sponsor/verifications/[id]/approve - Approve a verification for a sponsored student
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  ApproveSponsorVerificationCommand,
  GetVerificationByIdQuery,
} from '@/application/verification'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
  errorResponse,
} from '../../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/sponsor/verifications/[id]/approve
 *
 * Approve a verification for a sponsored student's document.
 * Only accessible to sponsors with active sponsorship.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse(
        'Only sponsors can access this endpoint',
        'FORBIDDEN',
        403
      )
    }

    const { id } = validateParams(paramsSchema, await context.params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new ApproveSponsorVerificationCommand(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Return updated verification
    const verificationResult = await mediator.query(new GetVerificationByIdQuery(id))
    if (Result.isErr(verificationResult)) {
      return handleError(verificationResult.error)
    }

    return successResponse({
      message: 'Verification approved',
      verification: verificationResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}

