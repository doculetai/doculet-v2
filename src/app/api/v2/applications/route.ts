/**
 * Applications API Routes
 *
 * GET  /api/v2/applications - List user's applications
 * POST /api/v2/applications - Create a new application
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetStudentApplicationsQuery,
  CreateApplicationCommand,
} from '@/application/university'
import {
  requireAuth,
  createdResponse,
  handleError,
  paginatedResponse,
  validateBody,
  validateQuery,
  createApplicationSchema,
  listApplicationsQuerySchema,
} from '../_shared'

/**
 * GET /api/v2/applications
 *
 * List all applications for the authenticated student.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listApplicationsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Build filters
    const filters = {
      status: params.status,
      intake: params.intake,
    }

    // Build sort options
    const sort = {
      field: params.sortBy as 'createdAt' | 'submittedAt' | 'status' | 'intake',
      direction: params.sortOrder,
    }

    const query = new GetStudentApplicationsQuery(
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
    const data = result.value as { applications: unknown[]; total: number; hasMore: boolean }

    return paginatedResponse({
      items: data.applications,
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
 * POST /api/v2/applications
 *
 * Create a new university application.
 * Only students can create applications.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(createApplicationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateApplicationCommand(
        user.id, // studentId
        data.universityId,
        data.programId,
        data.intakeSeason,
        data.intakeYear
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
