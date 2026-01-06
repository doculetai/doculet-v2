/**
 * Admin Audit Stats API Route
 *
 * GET /api/v2/admin/audit/stats - Get audit statistics (admin only)
 */

import { NextRequest } from 'next/server'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../../_shared'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'

/**
 * GET /api/v2/admin/audit/stats
 *
 * Get audit statistics.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const client = createAdminClient()

    // Get total events
    const { count: totalEvents } = await client
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })

    // Get critical events
    const { count: criticalEvents } = await client
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .eq('severity', 'critical')
      .gte('occurred_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

    // Get unique actors
    const { data: uniqueActorsData } = await client
      .from('audit_logs')
      .select('actor_id')
      .not('actor_id', 'is', null)

    const uniqueActors = new Set((uniqueActorsData || []).map((a: any) => a.actor_id)).size

    // Get impersonations
    const { count: impersonations } = await client
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .eq('is_impersonated', true)
      .gte('occurred_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

    const stats = {
      totalEvents: totalEvents || 0,
      criticalEvents: criticalEvents || 0,
      uniqueActors,
      impersonations: impersonations || 0,
    }

    return successResponse(stats)
  } catch (error) {
    return handleError(error)
  }
}

