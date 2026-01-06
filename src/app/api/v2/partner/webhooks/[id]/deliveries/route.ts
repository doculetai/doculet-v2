/**
 * Partner Webhook Deliveries API Route
 *
 * GET /api/v2/partner/webhooks/[id]/deliveries - Get webhook delivery logs
 */

import { NextRequest } from 'next/server'
import {
  requireAuth,
  handleError,
  successResponse,
  validateParams,
  validateQuery,
} from '../../../../_shared'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// ============================================================================
// Validation Schemas
// ============================================================================

const paramsSchema = z.object({
  id: z.string().min(1, 'Webhook ID is required'),
})

const querySchema = z.object({
  limit: z.string().optional().default('50'),
  offset: z.string().optional().default('0'),
  success: z.enum(['true', 'false']).optional(),
  event_type: z.string().optional(),
})

// ============================================================================
// Types
// ============================================================================

interface WebhookDelivery {
  id: string
  eventType: string
  payload: Record<string, unknown>
  responseStatus: number | null
  responseBody: string | null
  deliveredAt: string
  success: boolean
  latencyMs: number | null
  errorMessage: string | null
  retryCount: number
}

interface DeliveriesResponse {
  deliveries: WebhookDelivery[]
  total: number
  limit: number
  offset: number
}

// ============================================================================
// GET /api/v2/partner/webhooks/[id]/deliveries
// ============================================================================

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const query = validateQuery(querySchema, req.nextUrl.searchParams)
    const supabase = await createClient()

    const limit = Math.min(parseInt(query.limit, 10), 100)
    const offset = parseInt(query.offset, 10)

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

    // Verify webhook belongs to user
    const { data: webhook, error: webhookError } = await supabase
      .from('webhooks')
      .select('id')
      .eq('id', id)
      .eq('partner_id', user.id)
      .single()

    if (webhookError || !webhook) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Webhook not found', code: 'NOT_FOUND' },
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Build query (cast to any since webhook_deliveries may not be in generated types)
    let deliveriesQuery = (supabase as any)
      .from('webhook_deliveries')
      .select('*', { count: 'exact' })
      .eq('webhook_id', id)
      .order('delivered_at', { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (query.success !== undefined) {
      deliveriesQuery = deliveriesQuery.eq('success', query.success === 'true')
    }

    if (query.event_type) {
      deliveriesQuery = deliveriesQuery.eq('event_type', query.event_type)
    }

    const { data: deliveriesData, error: dbError, count } = await deliveriesQuery

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to fetch deliveries', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const deliveries: WebhookDelivery[] = (deliveriesData || []).map((d: any) => ({
      id: d.id,
      eventType: d.event_type,
      payload: d.payload || {},
      responseStatus: d.response_status,
      responseBody: d.response_body,
      deliveredAt: d.delivered_at,
      success: d.success,
      latencyMs: d.latency_ms,
      errorMessage: d.error_message,
      retryCount: d.retry_count || 0,
    }))

    const response: DeliveriesResponse = {
      deliveries,
      total: count || 0,
      limit,
      offset,
    }

    return successResponse(response)
  } catch (error) {
    return handleError(error)
  }
}
