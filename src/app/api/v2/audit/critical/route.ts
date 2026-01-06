/**
 * Critical Audit Logs API Route
 *
 * GET /api/v2/audit/critical - Get critical audit logs (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { RESOURCE_TYPES } from '@/domain/audit/value-objects/resource-type'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { SupabaseAuditLogRepository } from '@/infrastructure/persistence/supabase/audit-log-repository'
import { GetCriticalAuditLogsQuery, GetCriticalAuditLogsHandler } from '@/application/audit'
import {
  requireRole,
  handleError,
  paginatedResponse,
  validateQuery,
} from '../../_shared'

// ============================================================================
// Validation Schema
// ============================================================================

const criticalQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  actorId: z.string().uuid().optional(),
  resourceType: z.enum(RESOURCE_TYPES).optional(),
  isImpersonated: z.coerce.boolean().optional(),
  sortDirection: z.enum(['asc', 'desc']).default('desc'),
})

// ============================================================================
// Handlers
// ============================================================================

/**
 * GET /api/v2/audit/critical
 *
 * Get critical audit logs (fraud, security events, admin actions).
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(criticalQuerySchema, req.nextUrl.searchParams)

    // Create repository and handler
    const client = createAdminClient()
    const repository = new SupabaseAuditLogRepository(client)
    const handler = new GetCriticalAuditLogsHandler(repository)

    // Execute query
    // Note: isImpersonated and sortDirection are validated but not passed to query
    // as they're not part of GetCriticalOptions interface
    const result = await handler.execute(
      new GetCriticalAuditLogsQuery({
        fromDate: params.fromDate,
        toDate: params.toDate,
        actorId: params.actorId,
        resourceType: params.resourceType,
        page: params.page,
        limit: params.limit,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return paginatedResponse({
      items: result.value.auditLogs,
      total: result.value.total,
      page: result.value.page,
      limit: result.value.limit,
      hasMore: result.value.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}
