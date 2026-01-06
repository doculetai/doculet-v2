/**
 * Admin Test Flakiness API Route
 *
 * GET /api/v2/admin/tests/flakiness - Get flaky tests (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import {
  requireRole,
  successResponse,
  handleError,
  validateQuery,
} from '../../../_shared'

const flakinessQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(20),
  minScore: z.coerce.number().min(0).max(1).default(0.1),
})

/**
 * GET /api/v2/admin/tests/flakiness
 *
 * Get list of flaky tests sorted by flakiness score.
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(flakinessQuerySchema, req.nextUrl.searchParams)

    const supabase = createAdminClient()

    const { data, error } = await (supabase as any)
      .from('test_flakiness')
      .select('*')
      .gte('flakiness_score', params.minScore)
      .order('flakiness_score', { ascending: false })
      .limit(params.limit)

    if (error) {
      return handleError(new Error(`Database error: ${error.message}`))
    }

    return successResponse({
      data: data || [],
      count: data?.length || 0,
    })
  } catch (error) {
    return handleError(error)
  }
}

