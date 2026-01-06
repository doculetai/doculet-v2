/**
 * Sponsorship API Routes
 *
 * GET  /api/v2/sponsorships - List user's sponsorships
 * POST /api/v2/sponsorships - Create a new sponsorship
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetStudentSponsorshipsQuery,
  GetSponsorSponsorshipsQuery,
  CreateSponsorshipCommand,
} from '@/application/sponsorship'
import {
  requireAuth,
  createdResponse,
  handleError,
  paginatedResponse,
  validateBody,
  validateQuery,
  createSponsorshipSchema,
  listSponsorshipsQuerySchema,
} from '../_shared'

/**
 * GET /api/v2/sponsorships
 *
 * List all sponsorships for the authenticated user.
 * Returns sponsorships where user is either student or sponsor.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listSponsorshipsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Determine role based on query param or user's primary role
    const role = params.role ?? (user.role === 'sponsor' ? 'sponsor' : 'student')

    // Build filter and sort options
    const filters = {
      status: params.status,
      relationship: params.relationship,
    }
    const sort = {
      field: params.sortBy as 'createdAt' | 'updatedAt' | 'status',
      direction: params.sortOrder,
    }

    const query = role === 'sponsor'
      ? new GetSponsorSponsorshipsQuery(user.id, filters, sort, params.page, params.limit)
      : new GetStudentSponsorshipsQuery(user.id, filters, sort, params.page, params.limit)

    const result = await mediator.query(query)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Type assertion for the result value
    const data = result.value as { sponsorships: unknown[]; total: number; hasMore: boolean }

    return paginatedResponse({
      items: data.sponsorships,
      total: data.total,
      page: params.page,
      limit: params.limit,
      hasMore: data.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/sponsorships
 *
 * Create a new sponsorship. The sponsor creates a sponsorship offer to a student.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(createSponsorshipSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateSponsorshipCommand(
        data.studentId,
        user.id, // sponsorId
        data.relationship,
        user.id, // createdBy
        data.commitment
          ? {
              amountCents: data.commitment.amountCents,
              currency: data.commitment.currency,
              period: data.commitment.period,
            }
          : undefined,
        data.notes
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ id: result.value })
  } catch (error) {
    return handleError(error)
  }
}
