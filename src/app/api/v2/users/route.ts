/**
 * Users List API Route
 *
 * GET /api/v2/users - List users (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ListUsersQuery } from '@/application/user'
import {
  requireRole,
  handleError,
  paginatedResponse,
  validateQuery,
  listUsersQuerySchema,
} from '../_shared'

/**
 * GET /api/v2/users
 *
 * List all users with filtering, sorting, and pagination.
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(listUsersQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new ListUsersQuery(
        {
          role: params.role,
          status: params.status,
          searchTerm: params.search,
        },
        {
          field: params.sortBy,
          direction: params.sortOrder,
        },
        {
          page: params.page,
          limit: params.limit,
        }
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const paginatedResult = result.value as { items: unknown[]; total: number; hasMore: boolean }
    return paginatedResponse({
      items: paginatedResult.items,
      total: paginatedResult.total,
      page: params.page,
      limit: params.limit,
      hasMore: paginatedResult.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}
