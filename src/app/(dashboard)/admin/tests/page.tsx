/**
 * Admin Test Dashboard Page (Server Component)
 *
 * Fetches test statistics on the server and passes them to the client component
 */

import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { TestsDashboardClient } from './TestsDashboardClient'

interface TestStats {
  totalRuns: number
  passedRuns: number
  failedRuns: number
  passRate: number
  avgDurationMs: number
  flakyTestsCount: number
  recentRunsCount: number
}

async function fetchTestStats(): Promise<TestStats> {
  const supabase = createAdminClient()

  try {
    // Get total runs and status breakdown (cast to any since test_runs may not be in generated types)
    const { data: runs, error: runsError } = await (supabase as any)
      .from('test_runs')
      .select('status, duration_ms, environment')

    if (runsError) {
      console.error('Failed to fetch test runs:', runsError)
      return {
        totalRuns: 0,
        passedRuns: 0,
        failedRuns: 0,
        passRate: 0,
        avgDurationMs: 0,
        flakyTestsCount: 0,
        recentRunsCount: 0,
      }
    }

    const totalRuns = runs?.length || 0
    const passedRuns = runs?.filter((r: { status: string }) => r.status === 'passed').length || 0
    const failedRuns = runs?.filter((r: { status: string }) => r.status === 'failed').length || 0
    const passRate = totalRuns > 0 ? (passedRuns / totalRuns) * 100 : 0

    const totalDuration = runs?.reduce((sum: number, r: { duration_ms?: number }) => sum + (r.duration_ms || 0), 0) || 0
    const avgDuration = totalRuns > 0 ? totalDuration / totalRuns : 0

    // Get flaky tests count (cast to any since test_flakiness may not be in generated types)
    const { count: flakyCount } = await (supabase as any)
      .from('test_flakiness')
      .select('*', { count: 'exact', head: true })
      .gte('flakiness_score', 0.3)

    // Get recent runs (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const { count: recentRuns } = await (supabase as any)
      .from('test_runs')
      .select('*', { count: 'exact', head: true })
      .gte('started_at', sevenDaysAgo.toISOString())

    return {
      totalRuns,
      passedRuns,
      failedRuns,
      passRate: Math.round(passRate * 100) / 100,
      avgDurationMs: Math.round(avgDuration),
      flakyTestsCount: flakyCount || 0,
      recentRunsCount: recentRuns || 0,
    }
  } catch (error) {
    console.error('Failed to fetch test stats:', error)
    return {
      totalRuns: 0,
      passedRuns: 0,
      failedRuns: 0,
      passRate: 0,
      avgDurationMs: 0,
      flakyTestsCount: 0,
      recentRunsCount: 0,
    }
  }
}

/**
 * Admin Test Dashboard Page
 */
export default async function AdminTestsPage() {
  const initialStats = await fetchTestStats()

  return <TestsDashboardClient initialStats={initialStats} />
}

