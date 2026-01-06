/**
 * Admin Test Run Detail API Route
 *
 * GET /api/v2/admin/tests/runs/[runId] - Get test run details (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import {
  requireRole,
  successResponse,
  handleError,
  validateParams,
} from '../../../../_shared'

const paramsSchema = z.object({
  runId: z.string(),
})

/**
 * GET /api/v2/admin/tests/runs/[runId]
 *
 * Get detailed information about a specific test run including suites and test cases.
 * Requires admin role.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ runId: string }> }
) {
  try {
    await requireRole(req, 'admin')
    const { runId } = validateParams(paramsSchema, await params)

    const supabase = createAdminClient()

    // Get test run by run_id (not UUID) - cast to any since test tables may not be in generated types
    const { data: run, error: runError } = await (supabase as any)
      .from('test_runs')
      .select('*')
      .eq('run_id', runId)
      .single()

    if (runError || !run) {
      return handleError(new Error('Test run not found'))
    }

    // Get suites for this run
    const { data: suites, error: suitesError } = await (supabase as any)
      .from('test_suites')
      .select('*')
      .eq('run_id', run.id)
      .order('created_at', { ascending: true })

    if (suitesError) {
      return handleError(new Error(`Database error: ${suitesError.message}`))
    }

    // Get test cases for each suite
    const suiteIds = (suites || []).map((s: { id: string }) => s.id)
    const { data: testCases, error: testCasesError } = await (supabase as any)
      .from('test_cases')
      .select('*')
      .in('suite_id', suiteIds)
      .order('created_at', { ascending: true })

    if (testCasesError) {
      return handleError(new Error(`Database error: ${testCasesError.message}`))
    }

    // Get artifacts for test cases
    const testCaseIds = (testCases || []).map((tc: { id: string }) => tc.id)
    const { data: artifacts, error: artifactsError } = await (supabase as any)
      .from('test_artifacts')
      .select('*')
      .in('test_case_id', testCaseIds)

    if (artifactsError) {
      return handleError(new Error(`Database error: ${artifactsError.message}`))
    }

    // Group test cases by suite and artifacts by test case
    const suitesWithTests = (suites || []).map((suite: { id: string }) => ({
      ...suite,
      test_cases: (testCases || [])
        .filter((tc: { suite_id: string }) => tc.suite_id === suite.id)
        .map((tc: { id: string }) => ({
          ...tc,
          artifacts: (artifacts || []).filter((a: { test_case_id: string }) => a.test_case_id === tc.id),
        })),
    }))

    return successResponse({
      run,
      suites: suitesWithTests,
    })
  } catch (error) {
    return handleError(error)
  }
}

