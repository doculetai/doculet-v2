/**
 * Sponsor Documents API Routes
 *
 * GET /api/v2/sponsor/documents - List documents shared with a sponsor
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorDocumentsQuery } from '@/application/document'
import {
  requireAuth,
  handleError,
  validateQuery,
  paginationSchema,
  paginatedResponse,
  errorResponse,
} from '../../_shared'
import { z } from 'zod'

// Query schema for listing sponsor documents
const listSponsorDocumentsSchema = paginationSchema.extend({
  studentId: z.string().uuid().optional(),
  documentType: z.string().optional(),
  verificationStatus: z.enum(['pending', 'verified', 'rejected', 'expired']).optional(),
  search: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
})

/**
 * GET /api/v2/sponsor/documents
 *
 * List all documents shared with the authenticated sponsor.
 * Only accessible to sponsors.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse('Only sponsors can access this endpoint', 'FORBIDDEN', 403)
    }

    const params = validateQuery(listSponsorDocumentsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Build filter options
    const filters: {
      studentId?: string
      documentType?: string
      verificationStatus?: 'pending' | 'verified' | 'rejected' | 'expired'
      search?: string
      dateFrom?: string
      dateTo?: string
    } = {}
    
    if (params.studentId) filters.studentId = params.studentId
    if (params.documentType) filters.documentType = params.documentType
    if (params.verificationStatus) filters.verificationStatus = params.verificationStatus
    if (params.search) filters.search = params.search
    if (params.dateFrom) filters.dateFrom = params.dateFrom
    if (params.dateTo) filters.dateTo = params.dateTo

    const result = await mediator.query(
      new GetSponsorDocumentsQuery(
        user.id,
        filters,
        params.page,
        params.limit
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const data = result.value as { items: unknown[]; total: number; hasMore: boolean }
    return paginatedResponse({
      items: data.items,
      total: data.total,
      page: params.page,
      limit: params.limit,
      hasMore: data.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

