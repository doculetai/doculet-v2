/**
 * Audit Log Detail API Route
 *
 * GET /api/v2/audit/:id - Get a single audit log by ID (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { SupabaseAuditLogRepository } from '@/infrastructure/persistence/supabase/audit-log-repository'
import { GetAuditLogByIdQuery, GetAuditLogByIdHandler } from '@/application/audit'
import {
  requireRole,
  handleError,
  successResponse,
  notFoundResponse,
  validateParams,
  uuidSchema,
} from '../../_shared'
import { z } from 'zod'

// ============================================================================
// Validation Schema
// ============================================================================

const paramsSchema = z.object({
  id: uuidSchema,
})

// ============================================================================
// Handlers
// ============================================================================

/**
 * GET /api/v2/audit/:id
 *
 * Retrieve a single audit log by its ID.
 * Requires admin role.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)

    // Create repository and handler
    const client = createAdminClient()
    const repository = new SupabaseAuditLogRepository(client)
    const handler = new GetAuditLogByIdHandler(repository)

    // Execute query
    const result = await handler.execute(new GetAuditLogByIdQuery(id))

    if (Result.isErr(result)) {
      if (result.error.code === 'NOT_FOUND') {
        return notFoundResponse('Audit log')
      }
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
