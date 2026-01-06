/**
 * Admin Test Statistics API Route
 *
 * GET /api/v2/admin/tests/stats - Get test statistics (admin only)
 */

import { NextRequest } from 'next/server'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../../_shared'

/**
 * GET /api/v2/admin/tests/stats
 *
 * Get aggregated test statistics including:
 * - Total runs, pass rate, average duration
 * - Runs by status and environment
 * - Flaky test count
 *
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const supabase = createAdminClient()

    // Get total runs and status breakdown (cast to any since test_runs may not be in generated types)
    const { data: runs, error: runsError } = await (supabase as any)
      .from('test_runs')
      .select('status, duration_ms, environment')

    if (runsError) {
      return handleError(new Error(`Database error: ${runsError.message}`))
    }

    type RunRow = { status: string; duration_ms?: number; environment?: string }
    const totalRuns = runs?.length || 0
    const passedRuns = runs?.filter((r: RunRow) => r.status === 'passed').length || 0
    const failedRuns = runs?.filter((r: RunRow) => r.status === 'failed').length || 0
    const passRate = totalRuns > 0 ? (passedRuns / totalRuns) * 100 : 0

    const totalDuration = runs?.reduce((sum: number, r: RunRow) => sum + (r.duration_ms || 0), 0) || 0
    const avgDuration = totalRuns > 0 ? totalDuration / totalRuns : 0

    // Group by environment
    const byEnvironment = (runs || []).reduce(
      (acc: Record<string, number>, r: RunRow) => {
        const env = r.environment || 'unknown'
        acc[env] = (acc[env] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    // Group by status
    const byStatus = (runs || []).reduce(
      (acc: Record<string, number>, r: RunRow) => {
        acc[r.status] = (acc[r.status] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    // Get flaky tests count (cast to any since test_flakiness may not be in generated types)
    const { count: flakyCount, error: flakyError } = await (supabase as any)
      .from('test_flakiness')
      .select('*', { count: 'exact', head: true })
      .gte('flakiness_score', 0.3)

    if (flakyError) {
      return handleError(new Error(`Database error: ${flakyError.message}`))
    }

    // Get recent runs (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const { count: recentRuns } = await (supabase as any)
      .from('test_runs')
      .select('*', { count: 'exact', head: true })
      .gte('started_at', sevenDaysAgo.toISOString())

    const stats = {
      totalRuns,
      passedRuns,
      failedRuns,
      passRate: Math.round(passRate * 100) / 100,
      avgDurationMs: Math.round(avgDuration),
      flakyTestsCount: flakyCount || 0,
      recentRunsCount: recentRuns || 0,
      byEnvironment,
      byStatus,
    }

    return successResponse(stats)
  } catch (error) {
    return handleError(error)
  }
}

