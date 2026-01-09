/**
 * Sponsorship Detail API Routes
 *
 * GET /api/v2/sponsorships/:id - Get sponsorship details
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorshipByIdQuery } from '@/application/sponsorship'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
  assertCanReadSponsorship,
  AuthorizationError,
  authorizationErrorResponse,
} from '../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * GET /api/v2/sponsorships/:id
 *
 * Get details of a specific sponsorship.
 * User must be either the student or sponsor of the sponsorship.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetSponsorshipByIdQuery(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Resource-level authorization check
    const sponsorship = result.value as {
      id: string
      sponsorId: string
      studentId: string
      status: string
    }
    await assertCanReadSponsorship(
      {
        id: sponsorship.id,
        sponsorId: sponsorship.sponsorId,
        studentId: sponsorship.studentId,
        status: sponsorship.status,
      },
      user
    )

    return successResponse(result.value)
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return authorizationErrorResponse(error)
    }
    return handleError(error)
  }
}
