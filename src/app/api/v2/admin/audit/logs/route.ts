/**
 * Admin Audit Logs API Route
 *
 * GET /api/v2/admin/audit/logs - Get audit logs (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import {
  requireRole,
  successResponse,
  handleError,
  validateQuery,
  paginationSchema,
} from '../../../_shared'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'

const auditLogsQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
  category: z.enum(['user', 'document', 'verification', 'payment', 'admin', 'system']).optional(),
  dateRange: z.enum(['today', 'week', 'month', 'all']).default('all'),
})

/**
 * GET /api/v2/admin/audit/logs
 *
 * Get audit logs with filtering.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(auditLogsQuerySchema, req.nextUrl.searchParams)

    const client = createAdminClient()

    // Calculate date range
    let startDate: Date | null = null
    if (params.dateRange !== 'all') {
      const now = new Date()
      switch (params.dateRange) {
        case 'today':
          startDate = new Date(now.setHours(0, 0, 0, 0))
          break
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case 'month':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          break
      }
    }

    // Build query
    let query = client
      .from('audit_logs')
      .select('*', { count: 'exact' })
      .order('occurred_at', { ascending: false })

    if (startDate) {
      query = query.gte('occurred_at', startDate.toISOString())
    }

    if (params.severity) {
      query = query.eq('severity', params.severity)
    }

    if (params.category) {
      query = query.eq('category', params.category)
    }

    if (params.search) {
      query = query.or(`action.ilike.%${params.search}%,description.ilike.%${params.search}%`)
    }

    const page = params.page
    const limit = params.limit
    const offset = (page - 1) * limit

    const { data: logs, count, error } = await query.range(offset, offset + limit - 1)

    if (error) {
      throw new Error(`Failed to fetch audit logs: ${error.message}`)
    }

    // Transform to AuditLog format
    const items = (logs || []).map((log: any) => ({
      id: log.id,
      action: log.action,
      actionLabel: log.action.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
      category: log.category || 'system',
      severity: log.severity || 'info',
      actor: {
        id: log.actor_id || 'system',
        name: log.actor_name || 'System',
        role: log.actor_role || 'system',
        isImpersonated: log.is_impersonated || false,
        impersonatedBy: log.impersonated_by || undefined,
      },
      resourceType: log.resource_type || 'Unknown',
      resourceId: log.resource_id || '',
      resourceName: log.resource_name || null,
      description: log.description || log.action,
      occurredAt: log.occurred_at,
      ipAddress: log.ip_address || null,
      isCritical: log.severity === 'critical',
    }))

    return successResponse({
      items,
      total: count || 0,
      page,
      limit,
      hasMore: (count || 0) > offset + items.length,
    })
  } catch (error) {
    return handleError(error)
  }
}

