/**
 * Sponsorship Attestations API Route
 *
 * GET /api/v2/attestations/sponsorship/:id - Get attestations for a sponsorship
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorshipAttestationsQuery } from '@/application/sponsorship'
import {
  requireAuth,
  paginatedResponse,
  handleError,
  validateParams,
  validateQuery,
  uuidSchema,
  listAttestationsQuerySchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * GET /api/v2/attestations/sponsorship/:id
 *
 * Get all attestations for a specific sponsorship.
 * User must be either the student or sponsor of the sponsorship.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const queryParams = validateQuery(listAttestationsQuerySchema, req.nextUrl.searchParams)

    // Build filter options - only include if status is specified
    const filters = queryParams.status
      ? { status: queryParams.status }
      : undefined
    const sort = {
      field: queryParams.sortBy as 'createdAt' | 'signedAt' | 'status',
      direction: queryParams.sortOrder,
    }

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetSponsorshipAttestationsQuery(
        id,
        user.id,
        filters,
        sort,
        queryParams.page,
        queryParams.limit
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Type assertion for the result value
    const data = result.value as { attestations: unknown[]; total: number; hasMore: boolean }

    return paginatedResponse({
      items: data.attestations,
      total: data.total,
      page: queryParams.page,
      limit: queryParams.limit,
      hasMore: data.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}
