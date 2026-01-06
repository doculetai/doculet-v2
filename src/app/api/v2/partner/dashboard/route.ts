/**
 * Partner Dashboard API Route
 *
 * GET /api/v2/partner/dashboard - Get partner dashboard stats
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse } from '../../_shared'
import { createClient } from '@/lib/supabase/server'

// ============================================================================
// Types
// ============================================================================

interface PartnerDashboardStats {
  totalRequests: number
  successRate: number
  averageLatency: number
  activeKeys: number
  activeWebhooks: number
  recentActivity: PartnerActivity[]
}

interface PartnerActivity {
  id: string
  type: 'api' | 'webhook' | 'key'
  title: string
  description: string
  timestamp: string
  status: 'success' | 'error'
}

// ============================================================================
// GET /api/v2/partner/dashboard
// ============================================================================

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const supabase = await createClient()

    // Check if user is a partner
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', user.id)
      .single()

    if (!profile || (profile.role !== 'partner' && profile.role !== 'admin')) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Unauthorized. Partner access required.', code: 'UNAUTHORIZED' },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Count active API keys (cast to any since api_keys may not be in generated types)
    const { count: activeKeysCount } = await (supabase as any)
      .from('api_keys')
      .select('*', { count: 'exact', head: true })
      .eq('partner_id', user.id)
      .eq('status', 'active')

    // Count active webhooks
    const { count: activeWebhooksCount } = await supabase
      .from('webhooks')
      .select('*', { count: 'exact', head: true })
      .eq('partner_id', user.id)
      .eq('status', 'active')

    // TODO: Get actual API usage stats from logs/analytics table
    // For now, return mock data structure
    const stats: PartnerDashboardStats = {
      totalRequests: 0,
      successRate: 0,
      averageLatency: 0,
      activeKeys: activeKeysCount || 0,
      activeWebhooks: activeWebhooksCount || 0,
      recentActivity: [],
    }

    return successResponse(stats)
  } catch (error) {
    return handleError(error)
  }
}

