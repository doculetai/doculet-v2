/**
 * Partner Sandbox Test API Route
 *
 * POST /api/v2/partner/sandbox/test - Test an API endpoint in sandbox mode
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse, validateBody } from '../../../_shared'
import { z } from 'zod'

// ============================================================================
// Validation Schemas
// ============================================================================

const sandboxTestSchema = z.object({
  endpoint: z.string().min(1, 'Endpoint is required'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.unknown().optional(),
})

// ============================================================================
// POST /api/v2/partner/sandbox/test
// ============================================================================

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req) // Verify user is authenticated
    const body = await req.json()
    const data = validateBody(sandboxTestSchema, body)

    // Validate endpoint is a valid API v2 endpoint
    if (!data.endpoint.startsWith('/api/v2/')) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: 'Endpoint must be a valid API v2 endpoint', code: 'VALIDATION_ERROR' },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Build the full URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const fullUrl = `${baseUrl}${data.endpoint}`

    // Prepare request
    const startTime = Date.now()
    const requestHeaders: HeadersInit = {
      'Content-Type': 'application/json',
      ...data.headers,
    }

    // Make the request
    let response: Response
    let responseBody: unknown
    const responseHeaders: Record<string, string> = {}

    try {
      response = await fetch(fullUrl, {
        method: data.method,
        headers: requestHeaders,
        body: data.body ? JSON.stringify(data.body) : undefined,
      })

      // Extract response headers
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value
      })

      // Parse response body
      const contentType = response.headers.get('content-type')
      if (contentType?.includes('application/json')) {
        responseBody = await response.json()
      } else {
        responseBody = await response.text()
      }
    } catch (fetchError) {
      // Handle fetch errors (network, timeout, etc.)
      const responseTime = Date.now() - startTime
      return successResponse({
        status: 0,
        headers: {},
        body: { error: fetchError instanceof Error ? fetchError.message : 'Network error' },
        responseTime,
        timestamp: new Date().toISOString(),
      })
    }

    const responseTime = Date.now() - startTime

    return successResponse({
      status: response.status,
      headers: responseHeaders,
      body: responseBody,
      responseTime,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return handleError(error)
  }
}

