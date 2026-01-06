/**
 * Sponsor Attestations API Routes
 *
 * GET /api/v2/sponsor/attestations - List attestations for a sponsor
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorAttestationsQuery } from '@/application/sponsorship'
import {
  requireAuth,
  handleError,
  validateQuery,
  paginationSchema,
  paginatedResponse,
  errorResponse,
} from '../../_shared'
import { z } from 'zod'

// Local types for filter options (not exported from domain)
type AttestationStatusType = 'pending' | 'signed' | 'approved' | 'rejected' | 'flagged' | 'expired'

interface AttestationFilterOptions {
  status?: AttestationStatusType | AttestationStatusType[]
  sponsorshipId?: string
  documentId?: string
}

// Query schema for listing sponsor attestations
const listSponsorAttestationsSchema = paginationSchema.extend({
  status: z.enum(['pending', 'signed', 'approved', 'rejected', 'flagged', 'expired']).optional(),
  sponsorshipId: z.string().uuid().optional(),
  documentId: z.string().uuid().optional(),
})

/**
 * GET /api/v2/sponsor/attestations
 *
 * List all attestations for the authenticated sponsor.
 * Only accessible to sponsors.
 */
export async function GET(req: NextRequest) {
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

    const params = validateQuery(listSponsorAttestationsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Build filter options
    const filters: AttestationFilterOptions = {}
    
    if (params.status) {
      filters.status = params.status as AttestationStatusType | AttestationStatusType[]
    }
    if (params.sponsorshipId) {
      filters.sponsorshipId = params.sponsorshipId
    }
    if (params.documentId) {
      filters.documentId = params.documentId
    }

    const sort = {
      field: 'createdAt' as const,
      direction: 'desc' as const,
    }

    const result = await mediator.query(
      new GetSponsorAttestationsQuery(
        user.id,
        filters,
        sort,
        params.page,
        params.limit
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const data = result.value
    if (!data || typeof data !== 'object' || !('attestations' in data) || !Array.isArray(data.attestations)) {
      return errorResponse('Invalid response from query', 'INTERNAL_ERROR', 500)
    }
    return paginatedResponse({
      items: data.attestations as unknown[],
      total: 'total' in data && typeof data.total === 'number' ? data.total : 0,
      page: params.page,
      limit: params.limit,
      hasMore: 'hasMore' in data && typeof data.hasMore === 'boolean' ? data.hasMore : false,
    })
  } catch (error) {
    return handleError(error)
  }
}

