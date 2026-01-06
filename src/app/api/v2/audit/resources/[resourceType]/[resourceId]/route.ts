/**
 * Resource History API Route
 *
 * GET /api/v2/audit/resources/:resourceType/:resourceId - Get audit history for a resource (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { RESOURCE_TYPES, type ResourceTypeValue } from '@/domain/audit'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { SupabaseAuditLogRepository } from '@/infrastructure/persistence/supabase/audit-log-repository'
import { GetResourceHistoryQuery, GetResourceHistoryHandler } from '@/application/audit'
import {
  requireRole,
  handleError,
  successResponse,
  badRequestResponse,
  validateParams,
  validateQuery,
  uuidSchema,
} from '../../../../_shared'

// ============================================================================
// Validation Schemas
// ============================================================================

const paramsSchema = z.object({
  resourceType: z.string(),
  resourceId: uuidSchema,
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
 * GET /api/v2/audit/resources/:resourceType/:resourceId
 *
 * Get audit history for a specific resource.
 * Requires admin role.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ resourceType: string; resourceId: string }> }
) {
  try {
    await requireRole(req, 'admin')
    const { resourceType, resourceId } = validateParams(paramsSchema, await params)
    const queryParams = validateQuery(querySchema, req.nextUrl.searchParams)

    // Validate resource type
    if (!RESOURCE_TYPES.includes(resourceType as ResourceTypeValue)) {
      return badRequestResponse(`Invalid resource type: ${resourceType}. Valid types: ${RESOURCE_TYPES.join(', ')}`)
    }

    // Create repository and handler
    const client = createAdminClient()
    const repository = new SupabaseAuditLogRepository(client)
    const handler = new GetResourceHistoryHandler(repository)

    // Execute query
    const result = await handler.execute(
      new GetResourceHistoryQuery(
        resourceType as ResourceTypeValue,
        resourceId,
        {
          fromDate: queryParams.fromDate,
          toDate: queryParams.toDate,
          limit: queryParams.limit,
        }
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
