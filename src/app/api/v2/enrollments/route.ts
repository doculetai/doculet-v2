/**
 * Enrollments API Routes
 *
 * GET  /api/v2/enrollments - List user's enrollments
 * POST /api/v2/enrollments - Create enrollment (accept offer)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetStudentEnrollmentsQuery } from '@/application/university/queries'
import { CreateEnrollmentCommand } from '@/application/university/commands'
import {
  requireAuth,
  handleError,
  createdResponse,
  paginatedResponse,
  validateBody,
  validateQuery,
  listEnrollmentsQuerySchema,
  createEnrollmentSchema,
} from '../_shared'

/**
 * GET /api/v2/enrollments
 *
 * List all enrollments for the authenticated student.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listEnrollmentsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Build filters
    const filters = {
      status: params.status,
      isActive: params.isActive,
    }

    // Build sort options
    const sort = {
      field: params.sortBy as 'createdAt' | 'activatedAt' | 'status',
      direction: params.sortOrder,
    }

    const query = new GetStudentEnrollmentsQuery(
      user.id,
      filters,
      sort,
      params.page,
      params.limit
    )

    const result = await mediator.query(query)

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Type assertion for the result value
    const data = result.value as { enrollments: unknown[]; total: number; hasMore: boolean }

    return paginatedResponse({
      items: data.enrollments,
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
 * POST /api/v2/enrollments
 *
 * Create a new enrollment by accepting an offer.
 * The student must have an accepted application.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(createEnrollmentSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateEnrollmentCommand(
        data.applicationId,
        user.id,
        data.expectedGraduationDate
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
