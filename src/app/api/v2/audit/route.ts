/**
 * Audit Logs API Route
 *
 * GET /api/v2/audit - Search and list audit logs (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { AUDIT_ACTIONS, AUDIT_SEVERITIES, RESOURCE_TYPES } from '@/domain/audit'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { SupabaseAuditLogRepository } from '@/infrastructure/persistence/supabase/audit-log-repository'
import { SearchAuditLogsQuery, SearchAuditLogsHandler } from '@/application/audit'
import type { AuditActionType, AuditSeverityType, ResourceTypeValue } from '@/domain/audit'
import {
  requireRole,
  handleError,
  paginatedResponse,
  validateQuery,
} from '../_shared'

// ============================================================================
// Validation Schema
// ============================================================================

const searchAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().optional(),
  severity: z.enum(AUDIT_SEVERITIES).optional(),
  resourceType: z.string().optional(),
  resourceId: z.string().uuid().optional(),
  actorId: z.string().uuid().optional(),
  isImpersonated: z.coerce.boolean().optional(),
  correlationId: z.string().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  includeExpired: z.coerce.boolean().default(false),
  sortField: z.enum(['occurredAt', 'severity', 'action', 'resourceType']).default('occurredAt'),
  sortDirection: z.enum(['asc', 'desc']).default('desc'),
})

// ============================================================================
// Handlers
// ============================================================================

/**
 * GET /api/v2/audit
 *
 * Search and list audit logs with filtering, sorting, and pagination.
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(searchAuditLogsQuerySchema, req.nextUrl.searchParams)

    // Validate action if provided
    let validatedAction: AuditActionType | undefined
    if (params.action) {
      if (!AUDIT_ACTIONS.includes(params.action as AuditActionType)) {
        return handleError(new Error(`Invalid action: ${params.action}`))
      }
      validatedAction = params.action as AuditActionType
    }

    // Validate resource type if provided
    let validatedResourceType: ResourceTypeValue | undefined
    if (params.resourceType) {
      if (!RESOURCE_TYPES.includes(params.resourceType as ResourceTypeValue)) {
        return handleError(new Error(`Invalid resource type: ${params.resourceType}`))
      }
      validatedResourceType = params.resourceType as ResourceTypeValue
    }

    // Create repository and handler
    const client = createAdminClient()
    const repository = new SupabaseAuditLogRepository(client)
    const handler = new SearchAuditLogsHandler(repository)

    // Execute query
    const result = await handler.execute(
      new SearchAuditLogsQuery({
        action: validatedAction,
        severity: params.severity as AuditSeverityType | undefined,
        resourceType: validatedResourceType,
        resourceId: params.resourceId,
        actorId: params.actorId,
        isImpersonated: params.isImpersonated,
        correlationId: params.correlationId,
        fromDate: params.fromDate,
        toDate: params.toDate,
        includeExpired: params.includeExpired,
        sortField: params.sortField,
        sortDirection: params.sortDirection,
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
