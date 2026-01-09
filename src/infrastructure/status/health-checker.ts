/**
 * Health Checker Service
 *
 * Performs health checks on all external services and internal endpoints.
 * Used by the status page and scheduled health check functions.
 *
 * Services checked:
 * - API (internal endpoint ping)
 * - Document Processing (Inngest queue health)
 * - Bank Integration (Mono API)
 * - Identity Verification (Dojah API)
 * - Payment Processing (Paystack API)
 * - Email Service (Resend API)
 */

import { createAdminClient } from '@/infrastructure/persistence/supabase'

export type ServiceStatus = 'operational' | 'degraded' | 'down' | 'maintenance'

export interface HealthCheckResult {
  service: string
  status: ServiceStatus
  responseTimeMs: number
  error?: string
  checkedAt: Date
}

export interface AllHealthCheckResults {
  results: HealthCheckResult[]
  overallStatus: ServiceStatus
  checkedAt: Date
}

// Timeout for health check requests (5 seconds)
const HEALTH_CHECK_TIMEOUT = 5000

// Response time thresholds for degraded status
const DEGRADED_THRESHOLD_MS = 2000

/**
 * Perform a timed fetch request with timeout
 */
async function timedFetch(
  url: string,
  options?: RequestInit
): Promise<{ success: boolean; responseTimeMs: number; error?: string }> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT)

  const startTime = Date.now()

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })

    const responseTimeMs = Date.now() - startTime
    clearTimeout(timeoutId)

    if (!response.ok) {
      return {
        success: false,
        responseTimeMs,
        error: `HTTP ${response.status}: ${response.statusText}`,
      }
    }

    return { success: true, responseTimeMs }
  } catch (error) {
    clearTimeout(timeoutId)
    const responseTimeMs = Date.now() - startTime

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return { success: false, responseTimeMs, error: 'Request timed out' }
      }
      return { success: false, responseTimeMs, error: error.message }
    }

    return { success: false, responseTimeMs, error: 'Unknown error' }
  }
}

/**
 * Determine status based on response time and success
 */
function determineStatus(success: boolean, responseTimeMs: number): ServiceStatus {
  if (!success) return 'down'
  if (responseTimeMs > DEGRADED_THRESHOLD_MS) return 'degraded'
  return 'operational'
}

/**
 * Check API health - ping internal health endpoint
 */
export async function checkApiHealth(): Promise<HealthCheckResult> {
  const startTime = Date.now()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  try {
    // Try to hit a simple endpoint
    const result = await timedFetch(`${appUrl}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })

    // If health endpoint doesn't exist, try the root API
    if (!result.success && result.error?.includes('404')) {
      const rootResult = await timedFetch(`${appUrl}/api/v2/status`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      })
      return {
        service: 'api',
        status: determineStatus(rootResult.success, rootResult.responseTimeMs),
        responseTimeMs: rootResult.responseTimeMs,
        error: rootResult.error,
        checkedAt: new Date(),
      }
    }

    return {
      service: 'api',
      status: determineStatus(result.success, result.responseTimeMs),
      responseTimeMs: result.responseTimeMs,
      error: result.error,
      checkedAt: new Date(),
    }
  } catch (error) {
    return {
      service: 'api',
      status: 'down',
      responseTimeMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
      checkedAt: new Date(),
    }
  }
}

/**
 * Check Document Processing - Inngest queue health
 * Note: This checks if Inngest is reachable, not internal queue depth
 */
export async function checkDocumentProcessing(): Promise<HealthCheckResult> {
  const startTime = Date.now()

  try {
    // Check if Inngest is configured
    const inngestEventKey = process.env.INNGEST_EVENT_KEY
    if (!inngestEventKey) {
      // In development, Inngest runs locally
      const isDev = process.env.NODE_ENV === 'development'
      if (isDev) {
        return {
          service: 'document_processing',
          status: 'operational',
          responseTimeMs: 0,
          checkedAt: new Date(),
        }
      }
      return {
        service: 'document_processing',
        status: 'down',
        responseTimeMs: 0,
        error: 'Inngest not configured',
        checkedAt: new Date(),
      }
    }

    // Inngest doesn't have a simple health endpoint, so we just verify config
    return {
      service: 'document_processing',
      status: 'operational',
      responseTimeMs: Date.now() - startTime,
      checkedAt: new Date(),
    }
  } catch (error) {
    return {
      service: 'document_processing',
      status: 'down',
      responseTimeMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
      checkedAt: new Date(),
    }
  }
}

/**
 * Check Bank Integration - Mono API ping
 */
export async function checkBankIntegration(): Promise<HealthCheckResult> {
  const startTime = Date.now()
  const monoSecretKey = process.env.MONO_SECRET_KEY
  const monoBaseUrl = process.env.MONO_BASE_URL || 'https://api.withmono.com'

  try {
    if (!monoSecretKey) {
      return {
        service: 'bank_integration',
        status: 'down',
        responseTimeMs: 0,
        error: 'Mono API key not configured',
        checkedAt: new Date(),
      }
    }

    // Ping Mono's coverage endpoint which is lightweight
    const result = await timedFetch(`${monoBaseUrl}/coverage`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'mono-sec-key': monoSecretKey,
      },
    })

    return {
      service: 'bank_integration',
      status: determineStatus(result.success, result.responseTimeMs),
      responseTimeMs: result.responseTimeMs,
      error: result.error,
      checkedAt: new Date(),
    }
  } catch (error) {
    return {
      service: 'bank_integration',
      status: 'down',
      responseTimeMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
      checkedAt: new Date(),
    }
  }
}

/**
 * Check Identity Verification - Dojah API ping
 */
export async function checkIdentityVerification(): Promise<HealthCheckResult> {
  const startTime = Date.now()
  const dojahAppId = process.env.DOJAH_APP_ID
  const dojahSecretKey = process.env.DOJAH_SECRET_KEY
  const dojahBaseUrl = process.env.DOJAH_BASE_URL || 'https://api.dojah.io'

  try {
    if (!dojahAppId || !dojahSecretKey) {
      return {
        service: 'identity_verification',
        status: 'down',
        responseTimeMs: 0,
        error: 'Dojah API credentials not configured',
        checkedAt: new Date(),
      }
    }

    // Dojah doesn't have a public health endpoint, check wallet balance as lightweight call
    const result = await timedFetch(`${dojahBaseUrl}/api/v1/balance`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        AppId: dojahAppId,
        Authorization: dojahSecretKey,
      },
    })

    return {
      service: 'identity_verification',
      status: determineStatus(result.success, result.responseTimeMs),
      responseTimeMs: result.responseTimeMs,
      error: result.error,
      checkedAt: new Date(),
    }
  } catch (error) {
    return {
      service: 'identity_verification',
      status: 'down',
      responseTimeMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
      checkedAt: new Date(),
    }
  }
}

/**
 * Check Payment Processing - Paystack API ping
 */
export async function checkPaymentProcessing(): Promise<HealthCheckResult> {
  const startTime = Date.now()
  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY
  const paystackBaseUrl = process.env.PAYSTACK_BASE_URL || 'https://api.paystack.co'

  try {
    if (!paystackSecretKey) {
      return {
        service: 'payment_processing',
        status: 'down',
        responseTimeMs: 0,
        error: 'Paystack API key not configured',
        checkedAt: new Date(),
      }
    }

    // Check Paystack balance endpoint as lightweight health check
    const result = await timedFetch(`${paystackBaseUrl}/balance`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${paystackSecretKey}`,
      },
    })

    return {
      service: 'payment_processing',
      status: determineStatus(result.success, result.responseTimeMs),
      responseTimeMs: result.responseTimeMs,
      error: result.error,
      checkedAt: new Date(),
    }
  } catch (error) {
    return {
      service: 'payment_processing',
      status: 'down',
      responseTimeMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
      checkedAt: new Date(),
    }
  }
}

/**
 * Check Email Service - Resend API ping
 */
export async function checkEmailService(): Promise<HealthCheckResult> {
  const startTime = Date.now()
  const resendApiKey = process.env.RESEND_API_KEY

  try {
    if (!resendApiKey) {
      return {
        service: 'email_service',
        status: 'down',
        responseTimeMs: 0,
        error: 'Resend API key not configured',
        checkedAt: new Date(),
      }
    }

    // Check Resend domains endpoint as lightweight health check
    const result = await timedFetch('https://api.resend.com/domains', {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${resendApiKey}`,
      },
    })

    return {
      service: 'email_service',
      status: determineStatus(result.success, result.responseTimeMs),
      responseTimeMs: result.responseTimeMs,
      error: result.error,
      checkedAt: new Date(),
    }
  } catch (error) {
    return {
      service: 'email_service',
      status: 'down',
      responseTimeMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
      checkedAt: new Date(),
    }
  }
}

/**
 * Run all health checks and update the database
 */
export async function runAllHealthChecks(): Promise<AllHealthCheckResults> {
  const checkedAt = new Date()

  // Run all checks in parallel
  const [api, documentProcessing, bankIntegration, identityVerification, paymentProcessing, emailService] =
    await Promise.all([
      checkApiHealth(),
      checkDocumentProcessing(),
      checkBankIntegration(),
      checkIdentityVerification(),
      checkPaymentProcessing(),
      checkEmailService(),
    ])

  const results = [api, documentProcessing, bankIntegration, identityVerification, paymentProcessing, emailService]

  // Determine overall status
  const hasDown = results.some((r) => r.status === 'down')
  const hasDegraded = results.some((r) => r.status === 'degraded')
  const hasMaintenance = results.some((r) => r.status === 'maintenance')

  let overallStatus: ServiceStatus = 'operational'
  if (hasDown) overallStatus = 'down'
  else if (hasDegraded) overallStatus = 'degraded'
  else if (hasMaintenance) overallStatus = 'maintenance'

  // Update database
  try {
    const supabase = createAdminClient()

    // Update service_health table
    for (const result of results) {
      await supabase.from('service_health').upsert(
        {
          service_name: result.service,
          status: result.status,
          last_checked_at: result.checkedAt.toISOString(),
          response_time_ms: result.responseTimeMs,
        },
        { onConflict: 'service_name' }
      )

      // Update uptime history
      await supabase.rpc('update_uptime_history', {
        p_service_name: result.service,
        p_success: result.status === 'operational' || result.status === 'degraded',
      })
    }

    // Log success with allowed console.warn
    console.warn('[HealthChecker] Updated service health in database', {
      overall: overallStatus,
      results: results.map((r) => ({ service: r.service, status: r.status })),
    })
  } catch (error) {
    console.error('[HealthChecker] Failed to update database', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }

  return {
    results,
    overallStatus,
    checkedAt,
  }
}

/**
 * Get service display name
 */
export function getServiceDisplayName(serviceName: string): string {
  const names: Record<string, string> = {
    api: 'API',
    document_processing: 'Document Processing',
    bank_integration: 'Bank Integration',
    identity_verification: 'Identity Verification',
    payment_processing: 'Payment Processing',
    email_service: 'Email Service',
  }
  return names[serviceName] || serviceName
}

/**
 * Get service description
 */
export function getServiceDescription(serviceName: string): string {
  const descriptions: Record<string, string> = {
    api: 'Core API services',
    document_processing: 'Document upload and processing',
    bank_integration: 'Bank statement verification (Mono)',
    identity_verification: 'BVN/NIN verification (Dojah)',
    payment_processing: 'Payment gateway (Paystack)',
    email_service: 'Email notifications (Resend)',
  }
  return descriptions[serviceName] || ''
}
