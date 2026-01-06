/**
 * Sponsor Verification Reject API Route
 *
 * POST /api/v2/sponsor/verifications/[id]/reject - Reject a verification for a sponsored student
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  RejectSponsorVerificationCommand,
  GetVerificationByIdQuery,
} from '@/application/verification'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  errorResponse,
} from '../../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const rejectSchema = z.object({
  reason: z.string().min(10).max(1000),
})

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/sponsor/verifications/[id]/reject
 *
 * Reject a verification for a sponsored student's document with a reason.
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
    const body = await req.json()
    const data = validateBody(rejectSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RejectSponsorVerificationCommand(id, user.id, data.reason)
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
      message: 'Verification rejected',
      verification: verificationResult.value,
    })
  } catch (error) {
    return handleError(error)
  }
}

