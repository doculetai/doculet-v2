/**
 * Admin Security Events API Route
 *
 * GET /api/v2/admin/security/events - Get security events (admin only)
 */

import { NextRequest } from 'next/server'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../../_shared'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'

/**
 * GET /api/v2/admin/security/events
 *
 * Get recent security events.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const client = createAdminClient()

    // Fetch recent audit logs that are security-related
    const { data: auditLogs, error } = await client
      .from('audit_logs')
      .select('id, action, description, severity, occurred_at, actor_id, ip_address, metadata')
      .or('action.ilike.%login%,action.ilike.%password%,action.ilike.%security%,action.ilike.%breach%')
      .order('occurred_at', { ascending: false })
      .limit(50)

    if (error) {
      throw new Error(`Failed to fetch security events: ${error.message}`)
    }

    // Transform to SecurityEvent format
    const events = (auditLogs || []).map((log: any) => ({
      id: log.id,
      type: log.action.includes('login') ? 'login_attempt' as const
        : log.action.includes('password') ? 'password_change' as const
        : log.action.includes('breach') ? 'data_breach' as const
        : 'suspicious_activity' as const,
      description: log.description || log.action,
      severity: (log.severity || 'info') === 'critical' ? 'critical' as const
        : (log.severity || 'info') === 'warning' ? 'high' as const
        : 'low' as const,
      timestamp: log.occurred_at,
      user: log.actor_id,
      ipAddress: log.ip_address,
    }))

    return successResponse(events)
  } catch (error) {
    return handleError(error)
  }
}

