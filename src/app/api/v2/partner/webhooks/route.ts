/**
 * Partner Webhooks API Routes
 *
 * GET  /api/v2/partner/webhooks - List partner's webhooks
 * POST /api/v2/partner/webhooks - Create a new webhook
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse, createdResponse, validateBody } from '../../_shared'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// ============================================================================
// Validation Schemas
// ============================================================================

const createWebhookSchema = z.object({
  url: z.string().url('Invalid webhook URL'),
  events: z.array(z.string()).min(1, 'At least one event must be selected'),
  secret: z.string().optional(),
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
// GET /api/v2/partner/webhooks
// ============================================================================

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const supabase = await createClient()

    // For now, use a simple approach - store webhooks in a JSON column or separate table
    // Since we don't have a webhooks table yet, we'll use a simplified approach
    // In production, you'd want a proper webhooks table with proper indexing
    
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

    // Query webhooks from database
    const { data: webhooksData, error: dbError } = await supabase
      .from('webhooks')
      .select('*')
      .eq('partner_id', user.id)
      .order('created_at', { ascending: false })

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to fetch webhooks', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const webhooks: WebhookConfig[] = (webhooksData || []).map((w) => ({
      id: w.id,
      partnerId: w.partner_id,
      url: w.url,
      events: w.events || [],
      status: w.status as 'active' | 'inactive' | 'failed',
      secret: w.secret,
      createdAt: w.created_at,
      updatedAt: w.updated_at,
      lastTriggeredAt: w.last_triggered_at || undefined,
      successCount: w.success_count || 0,
      failureCount: w.failure_count || 0,
    }))

    return successResponse({ webhooks, total: webhooks.length })
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// POST /api/v2/partner/webhooks
// ============================================================================

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(createWebhookSchema, body)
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

    // Validate URL is HTTPS
    if (!data.url.startsWith('https://')) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Webhook URL must use HTTPS', code: 'VALIDATION_ERROR' },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Generate webhook secret if not provided
    const secret = data.secret || generateWebhookSecret()

    // Insert webhook into database
    const { data: webhookData, error: dbError } = await supabase
      .from('webhooks')
      .insert({
        partner_id: user.id,
        url: data.url,
        events: data.events,
        status: 'active',
        secret,
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Failed to create webhook', code: 'DATABASE_ERROR' },
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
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

    return createdResponse(webhook)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

function generateWebhookSecret(): string {
  // Generate a secure random secret
  const array = new Uint8Array(32)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array)
  } else {
    // Fallback for environments without crypto
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256)
    }
  }
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

