/**
 * Partner Webhook Test API Route
 *
 * POST /api/v2/partner/webhooks/[id]/test - Send a test webhook
 */

import { NextRequest } from 'next/server'
import {
  requireAuth,
  handleError,
  successResponse,
  validateParams,
} from '../../../../_shared'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createHmac } from 'crypto'

// ============================================================================
// Validation Schemas
// ============================================================================

const paramsSchema = z.object({
  id: z.string().min(1, 'Webhook ID is required'),
})

// ============================================================================
// Types
// ============================================================================

interface TestWebhookResponse {
  success: boolean
  status: number | null
  responseTime: number
  body: string | null
  error: string | null
}

// ============================================================================
// Helper Functions
// ============================================================================

function generateSignature(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex')
}

// ============================================================================
// POST /api/v2/partner/webhooks/[id]/test
// ============================================================================

export async function POST(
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

    // Get the webhook
    const { data: webhook, error: webhookError } = await supabase
      .from('webhooks')
      .select('*')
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

    // Check if webhook is active
    if (webhook.status !== 'active') {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Webhook is not active', code: 'WEBHOOK_INACTIVE' },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Create test payload
    const testPayload = {
      id: crypto.randomUUID(),
      type: 'webhook.test',
      created_at: new Date().toISOString(),
      data: {
        message: 'This is a test webhook from Doculet',
        webhook_id: id,
        test: true,
      },
    }

    const payloadString = JSON.stringify(testPayload)
    const signature = generateSignature(payloadString, webhook.secret)

    // Send the webhook
    const startTime = Date.now()
    let responseStatus: number | null = null
    let responseBody: string | null = null
    let success = false
    let error: string | null = null

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Id': id,
          'X-Webhook-Event': 'webhook.test',
          'X-Webhook-Timestamp': new Date().toISOString(),
          'User-Agent': 'Doculet-Webhook/1.0',
        },
        body: payloadString,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      responseStatus = response.status
      responseBody = await response.text()
      success = response.status >= 200 && response.status < 300
    } catch (fetchError) {
      error = fetchError instanceof Error ? fetchError.message : 'Unknown error occurred'
    }

    const responseTime = Date.now() - startTime

    // Log the delivery (cast to any since webhook_deliveries may not be in generated types)
    const { error: deliveryError } = await (supabase as any).from('webhook_deliveries').insert({
      webhook_id: id,
      event_type: 'webhook.test',
      payload: testPayload,
      response_status: responseStatus,
      response_body: responseBody?.substring(0, 10000), // Limit response body size
      latency_ms: responseTime,
      success,
      error_message: error,
    })

    if (deliveryError) {
      console.error('Failed to log webhook delivery:', deliveryError)
    }

    const result: TestWebhookResponse = {
      success,
      status: responseStatus,
      responseTime,
      body: responseBody?.substring(0, 1000) || null, // Limit for response
      error,
    }

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}
