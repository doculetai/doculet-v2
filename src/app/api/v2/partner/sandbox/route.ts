/**
 * Partner Sandbox API Route
 *
 * POST /api/v2/partner/sandbox - Proxy sandbox requests to API endpoints
 *
 * This endpoint allows partners to test API calls in a sandbox environment.
 * All requests are logged but don't affect production data.
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse, validateBody, badRequestResponse } from '../../_shared'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

interface SandboxResponse {
  status: number
  headers: Record<string, string>
  body: unknown
  responseTime: number
  timestamp: string
}

// ============================================================================
// Validation Schema
// ============================================================================

const sandboxRequestSchema = z.object({
  endpoint: z.string().min(1, 'Endpoint is required'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.unknown().optional(),
})

// ============================================================================
// Allowed Endpoints (for security)
// ============================================================================

const ALLOWED_ENDPOINT_PREFIXES = [
  '/api/v2/verifications',
  '/api/v2/documents',
  '/api/v2/identity',
  '/api/v2/partner/webhooks',
  '/api/v2/partner/api-keys',
]

function isAllowedEndpoint(endpoint: string): boolean {
  return ALLOWED_ENDPOINT_PREFIXES.some(prefix => endpoint.startsWith(prefix))
}

// ============================================================================
// POST /api/v2/partner/sandbox
// ============================================================================

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(sandboxRequestSchema, body)

    // Validate endpoint is a valid API v2 endpoint
    if (!data.endpoint.startsWith('/api/v2/')) {
      return badRequestResponse('Endpoint must be a valid API v2 endpoint')
    }

    // Security check: only allow specific endpoints
    if (!isAllowedEndpoint(data.endpoint)) {
      return badRequestResponse('This endpoint is not available in sandbox mode')
    }

    // Build the full URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const fullUrl = `${baseUrl}${data.endpoint}`

    // Prepare request headers
    const requestHeaders: HeadersInit = {
      'Content-Type': 'application/json',
      'X-Sandbox-Mode': 'true',
      'X-Sandbox-User-Id': user.id,
      ...data.headers,
    }

    // Record start time
    const startTime = Date.now()

    // Make the request
    let response: Response
    let responseBody: unknown
    const responseHeaders: Record<string, string> = {}

    try {
      response = await fetch(fullUrl, {
        method: data.method,
        headers: requestHeaders,
        body: ['POST', 'PUT', 'PATCH'].includes(data.method) && data.body
          ? JSON.stringify(data.body)
          : undefined,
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
      const sandboxResponse: SandboxResponse = {
        status: 0,
        headers: {},
        body: { error: fetchError instanceof Error ? fetchError.message : 'Network error' },
        responseTime,
        timestamp: new Date().toISOString(),
      }
      return successResponse(sandboxResponse)
    }

    const responseTime = Date.now() - startTime

    // Log sandbox request (for analytics)
    // In production, this would log to api_request_logs table with sandbox flag
    console.log(`[Sandbox] ${data.method} ${data.endpoint} - ${response.status} (${responseTime}ms)`)

    const sandboxResponse: SandboxResponse = {
      status: response.status,
      headers: responseHeaders,
      body: responseBody,
      responseTime,
      timestamp: new Date().toISOString(),
    }

    return successResponse(sandboxResponse)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// GET /api/v2/partner/sandbox - Get sandbox info
// ============================================================================

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req)

    // Return sandbox configuration info
    return successResponse({
      mode: 'sandbox',
      allowedEndpoints: ALLOWED_ENDPOINT_PREFIXES,
      rateLimits: {
        requestsPerMinute: 120,
        requestsPerHour: 1000,
      },
      features: {
        documentVerification: true,
        identityVerification: true,
        webhooks: true,
        apiKeys: true,
      },
    })
  } catch (error) {
    return handleError(error)
  }
}
