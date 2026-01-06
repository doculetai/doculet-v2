/**
 * Admin Security Stats API Route
 *
 * GET /api/v2/admin/security/stats - Get security statistics (admin only)
 */

import { NextRequest } from 'next/server'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../../_shared'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'

/**
 * GET /api/v2/admin/security/stats
 *
 * Get security statistics.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const client = createAdminClient()

    // Get critical security events count
    const { count: criticalCount } = await client
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .eq('severity', 'critical')
      .gte('occurred_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    // Get users with 2FA enabled
    const { count: totalUsers } = await client
      .from('profiles')
      .select('*', { count: 'exact', head: true })

    const { count: twoFactorUsers } = await client
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .not('two_factor_secret', 'is', null)

    // Calculate security score (simplified)
    const securityScore = Math.max(0, Math.min(100, 100 - (criticalCount || 0) * 5))

    const stats = {
      securityScore,
      activeThreats: criticalCount || 0,
      blockedIPs: 12, // TODO: Implement IP blocking tracking
      twoFactorAdoption: totalUsers && totalUsers > 0
        ? Math.round(((twoFactorUsers || 0) / totalUsers) * 100)
        : 0,
    }

    return successResponse(stats)
  } catch (error) {
    return handleError(error)
  }
}

