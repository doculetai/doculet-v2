/**
 * Audit Stats API Route
 *
 * GET /api/v2/audit/stats - Get audit log statistics (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { RESOURCE_TYPES } from '@/domain/audit/value-objects/resource-type'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { SupabaseAuditLogRepository } from '@/infrastructure/persistence/supabase/audit-log-repository'
import { GetAuditStatsQuery, GetAuditStatsHandler } from '@/application/audit'
import {
  requireRole,
  handleError,
  successResponse,
  validateQuery,
} from '../../_shared'

// ============================================================================
// Validation Schema
// ============================================================================

const statsQuerySchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  resourceType: z.enum(RESOURCE_TYPES).optional(),
  actorId: z.string().uuid().optional(),
})

// ============================================================================
// Handlers
// ============================================================================

/**
 * GET /api/v2/audit/stats
 *
 * Get audit log statistics with optional date range and filters.
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(statsQuerySchema, req.nextUrl.searchParams)

    // Create repository and handler
    const client = createAdminClient()
    const repository = new SupabaseAuditLogRepository(client)
    const handler = new GetAuditStatsHandler(repository)

    // Execute query
    const result = await handler.execute(
      new GetAuditStatsQuery({
        fromDate: params.fromDate,
        toDate: params.toDate,
        resourceType: params.resourceType,
        actorId: params.actorId,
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
