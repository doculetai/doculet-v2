/**
 * Programs API Routes
 *
 * GET  /api/v2/programs - List and search programs
 * POST /api/v2/programs - Create a new program (university admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetProgramsQuery } from '@/application/university/queries'
import { CreateProgramCommand } from '@/application/university/commands'
import {
  requireRole,
  handleError,
  createdResponse,
  paginatedResponse,
  validateBody,
  validateQuery,
  listProgramsQuerySchema,
  createProgramSchema,
  withCacheHeaders,
} from '../_shared'

/**
 * GET /api/v2/programs
 *
 * List and search university programs.
 * This is a public endpoint - no authentication required.
 */
export async function GET(req: NextRequest) {
  try {
    const params = validateQuery(listProgramsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Build filters
    const filters = {
      universityId: params.universityId,
      type: params.type,
      department: params.department,
      isActive: params.isActive,
      hasIntake: params.hasIntake,
      searchQuery: params.search,
    }

    // Build sort options
    const sort = {
      field: params.sortBy as 'name' | 'code' | 'department' | 'createdAt' | 'tuition',
      direction: params.sortOrder,
    }

    const query = new GetProgramsQuery(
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
    const data = result.value as { programs: unknown[]; total: number; hasMore: boolean }

    const response = paginatedResponse({
      items: data.programs,
      total: data.total,
      page: params.page,
      limit: params.limit,
      hasMore: data.hasMore,
    })
    // Add cache headers for public programs endpoint (5min cache)
    return withCacheHeaders(response, {
      maxAge: 300,
      staleWhileRevalidate: 600,
      public: true, // Public cache (programs are public data)
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/programs
 *
 * Create a new university program.
 * Requires university admin role.
 */
export async function POST(req: NextRequest) {
  try {
    // Authenticate and authorize (user has university role)
    await requireRole(req, 'university')

    const body = await req.json()
    const data = validateBody(createProgramSchema, body)

    const mediator = await getMediator()

    // universityId is validated by the schema as required
    const result = await mediator.send(
      new CreateProgramCommand(
        data.universityId,
        data.name,
        data.code,
        data.type,
        data.department,
        data.funding,
        data.intakes,
        data.description,
        data.applicationDeadlines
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
