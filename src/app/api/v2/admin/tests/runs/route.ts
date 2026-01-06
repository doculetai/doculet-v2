/**
 * Admin Test Runs API Route
 *
 * GET /api/v2/admin/tests/runs - List test runs (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import {
  requireRole,
  paginatedResponse,
  handleError,
  validateQuery,
  paginationSchema,
} from '../../../_shared'

const listTestRunsSchema = paginationSchema.extend({
  status: z.enum(['passed', 'failed', 'skipped', 'timedout', 'interrupted']).optional(),
  environment: z.enum(['local', 'ci', 'staging', 'production']).optional(),
  branch: z.string().optional(),
  sortBy: z.enum(['started_at', 'duration_ms', 'total_tests']).default('started_at'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * GET /api/v2/admin/tests/runs
 *
 * List test runs with pagination, filtering, and sorting.
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(listTestRunsSchema, req.nextUrl.searchParams)

    const supabase = createAdminClient()

    // Build query (cast to any since test_runs may not be in generated types)
    let query = (supabase as any)
      .from('test_runs')
      .select('*', { count: 'exact' })
      .order(params.sortBy, { ascending: params.sortOrder === 'asc' })

    // Apply filters
    if (params.status) {
      query = query.eq('status', params.status)
    }
    if (params.environment) {
      query = query.eq('environment', params.environment)
    }
    if (params.branch) {
      query = query.eq('branch', params.branch)
    }

    // Apply pagination
    const page = params.page ?? 1
    const limit = params.limit ?? 50
    const from = (page - 1) * limit
    const to = from + limit - 1

    query = query.range(from, to)

    const { data, error, count } = await query

    if (error) {
      return handleError(new Error(`Database error: ${error.message}`))
    }

    const total = count ?? 0
    const hasMore = to < total - 1

    return paginatedResponse({
      items: data || [],
      total,
      page,
      limit,
      hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

