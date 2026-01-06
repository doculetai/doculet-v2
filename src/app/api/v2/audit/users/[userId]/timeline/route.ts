/**
 * User Activity Timeline API Route
 *
 * GET /api/v2/audit/users/:userId/timeline - Get activity timeline for a user (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { SupabaseAuditLogRepository } from '@/infrastructure/persistence/supabase/audit-log-repository'
import { GetActivityTimelineQuery, GetActivityTimelineHandler } from '@/application/audit'
import {
  requireRole,
  handleError,
  successResponse,
  validateParams,
  validateQuery,
  uuidSchema,
} from '../../../../_shared'

// ============================================================================
// Validation Schemas
// ============================================================================

const paramsSchema = z.object({
  userId: uuidSchema,
})

const querySchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

// ============================================================================
// Handlers
// ============================================================================

/**
 * GET /api/v2/audit/users/:userId/timeline
 *
 * Get activity timeline for a specific user.
 * Requires admin role.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    await requireRole(req, 'admin')
    const { userId } = validateParams(paramsSchema, await params)
    const queryParams = validateQuery(querySchema, req.nextUrl.searchParams)

    // Create repository and handler
    const client = createAdminClient()
    const repository = new SupabaseAuditLogRepository(client)
    const handler = new GetActivityTimelineHandler(repository)

    // Execute query
    const result = await handler.execute(
      new GetActivityTimelineQuery(userId, {
        fromDate: queryParams.fromDate,
        toDate: queryParams.toDate,
        limit: queryParams.limit,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
