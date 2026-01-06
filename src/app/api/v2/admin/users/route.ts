/**
 * Admin Users List API Route
 *
 * GET /api/v2/admin/users - List all users (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ListUsersQuery } from '@/application/user'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import {
  requireRole,
  paginatedResponse,
  handleError,
  validateQuery,
  listUsersQuerySchema,
} from '../../_shared'

/**
 * GET /api/v2/admin/users
 *
 * List all users with pagination, filtering, and sorting.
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
          role: params.role as UserRoleType | undefined,
          status: params.status as ProfileStatusType | undefined,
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

    const paginatedResult = result.value as { items: unknown[]; total: number; page: number; limit: number; hasMore: boolean }
    return paginatedResponse({
      items: paginatedResult.items,
      total: paginatedResult.total,
      page: paginatedResult.page,
      limit: paginatedResult.limit,
      hasMore: paginatedResult.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}
