/**
 * Partner Webhook Detail API Routes
 *
 * GET    /api/v2/partner/webhooks/[id] - Get webhook by ID
 * PATCH  /api/v2/partner/webhooks/[id] - Update webhook
 * DELETE /api/v2/partner/webhooks/[id] - Delete webhook
 */

import { NextRequest } from 'next/server'
import {
  requireAuth,
  handleError,
  successResponse,
  noContentResponse,
  validateParams,
  validateBody,
} from '../../../_shared'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// ============================================================================
// Validation Schemas
// ============================================================================

const paramsSchema = z.object({
  id: z.string().min(1, 'Webhook ID is required'),
})

const updateWebhookSchema = z.object({
  url: z.string().url('Invalid webhook URL').optional(),
  events: z.array(z.string()).optional(),
  status: z.enum(['active', 'inactive']).optional(),
})

// ============================================================================
// Types
// ============================================================================

interface WebhookConfig {
  id: string
  partnerId: string
  url: string
  events: string[]
  status: 'active' | 'inactive' | 'failed'
  secret?: string
  createdAt: string
  updatedAt: string
  lastTriggeredAt?: string
  successCount: number
  failureCount: number
}

// ============================================================================
// GET /api/v2/partner/webhooks/[id]
// ============================================================================

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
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

    // Query webhook from database
    const { data: webhookData, error: dbError } = await supabase
      .from('webhooks')
      .select('*')
      .eq('id', id)
      .eq('partner_id', user.id)
      .single()

    if (dbError || !webhookData) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Webhook not found', code: 'NOT_FOUND' },
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const webhook: WebhookConfig = {
      id: webhookData.id,
      partnerId: webhookData.partner_id,
      url: webhookData.url,
      events: webhookData.events || [],
      status: webhookData.status as 'active' | 'inactive' | 'failed',
      secret: webhookData.secret,
      createdAt: webhookData.created_at,
      updatedAt: webhookData.updated_at,
      lastTriggeredAt: webhookData.last_triggered_at || undefined,
      successCount: webhookData.success_count || 0,
      failureCount: webhookData.failure_count || 0,
    }

    return successResponse(webhook)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// PATCH /api/v2/partner/webhooks/[id]
// ============================================================================

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(updateWebhookSchema, body)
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

    // Validate URL is HTTPS if provided
    if (data.url && !data.url.startsWith('https://')) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Webhook URL must use HTTPS', code: 'VALIDATION_ERROR' },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Update webhook in database
    const updateData: Record<string, unknown> = {}
    if (data.url) updateData.url = data.url
    if (data.events) updateData.events = data.events
    if (data.status) updateData.status = data.status

    const { data: webhookData, error: dbError } = await supabase
      .from('webhooks')
      .update(updateData)
      .eq('id', id)
      .eq('partner_id', user.id)
      .select()
      .single()

    if (dbError || !webhookData) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Webhook not found or update failed', code: 'NOT_FOUND' },
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const updatedWebhook: WebhookConfig = {
      id: webhookData.id,
      partnerId: webhookData.partner_id,
      url: webhookData.url,
      events: webhookData.events || [],
      status: webhookData.status as 'active' | 'inactive' | 'failed',
      secret: webhookData.secret,
      createdAt: webhookData.created_at,
      updatedAt: webhookData.updated_at,
      lastTriggeredAt: webhookData.last_triggered_at || undefined,
      successCount: webhookData.success_count || 0,
      failureCount: webhookData.failure_count || 0,
    }

    return successResponse(updatedWebhook)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// DELETE /api/v2/partner/webhooks/[id]
// ============================================================================

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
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

    // Delete webhook from database
    const { error: dbError } = await supabase
      .from('webhooks')
      .delete()
      .eq('id', id)
      .eq('partner_id', user.id)

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to delete webhook', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}

