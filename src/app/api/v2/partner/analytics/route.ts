/**
 * Partner Analytics API Route
 *
 * GET /api/v2/partner/analytics - Get partner analytics data
 */

import { NextRequest } from 'next/server'
import { requireAuth, handleError, successResponse, badRequestResponse } from '../../_shared'
import { createClient } from '@/lib/supabase/server'
import { subDays, format, eachDayOfInterval, parseISO, startOfDay, endOfDay } from 'date-fns'

// ============================================================================
// Types
// ============================================================================

interface PartnerAnalytics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageLatency: number
  p95Latency: number
  p99Latency: number
  requestsByEndpoint: EndpointUsage[]
  requestsOverTime: TimeSeriesData[]
  errorDistribution: ErrorDistribution[]
}

interface EndpointUsage {
  endpoint: string
  count: number
  success: number
}

interface TimeSeriesData {
  date: string
  requests: number
  successful: number
  failed: number
}

interface ErrorDistribution {
  statusCode: string
  count: number
}

// ============================================================================
// Helper Functions
// ============================================================================

function getTimeRangeDays(timeRange: string): number {
  switch (timeRange) {
    case '7d':
      return 7
    case '30d':
      return 30
    case '90d':
      return 90
    case '1y':
      return 365
    default:
      return 30
  }
}

function calculatePercentile(values: number[], percentile: number): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.ceil((percentile / 100) * sorted.length) - 1
  return sorted[Math.max(0, index)] || 0
}

// ============================================================================
// GET /api/v2/partner/analytics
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

    // Get time range from query params
    const { searchParams } = new URL(req.url)
    const timeRange = searchParams.get('timeRange') || '30d'
    const validTimeRanges = ['7d', '30d', '90d', '1y']

    if (!validTimeRanges.includes(timeRange)) {
      return badRequestResponse('Invalid time range. Must be one of: 7d, 30d, 90d, 1y')
    }

    const days = getTimeRangeDays(timeRange)
    const startDate = startOfDay(subDays(new Date(), days))
    const endDate = endOfDay(new Date())

    // Type for log entries
    interface LogEntry {
      endpoint: string
      method: string
      status_code: number
      response_time_ms: number | null
      created_at: string
    }

    // Query API request logs
    // Note: api_request_logs table is defined in migration 20260112000001_partner_team.sql
    // Using raw query since the table may not be in generated Supabase types yet
    let logs: LogEntry[] = []

    try {
      // Cast to any to bypass type checking since RPC may not be in generated types yet
      const { data: logsData, error: logsError } = await (supabase as any)
        .rpc('get_api_request_logs', {
          p_partner_id: user.id,
          p_start_date: startDate.toISOString(),
          p_end_date: endDate.toISOString(),
        })

      if (logsError) {
        // Table might not exist yet, return empty analytics
        console.error('Database error fetching logs:', logsError)
        return successResponse(getEmptyAnalytics(startDate, endDate))
      }

      logs = (logsData || []) as LogEntry[]
    } catch {
      // Fallback: return empty analytics if RPC doesn't exist
      return successResponse(getEmptyAnalytics(startDate, endDate))
    }

    // Calculate metrics
    const totalRequests = logs.length
    const successfulRequests = logs.filter(l => l.status_code >= 200 && l.status_code < 400).length
    const failedRequests = logs.filter(l => l.status_code >= 400).length

    // Response times
    const responseTimes = logs
      .filter(l => l.response_time_ms !== null)
      .map(l => l.response_time_ms as number)

    const averageLatency = responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0

    const p95Latency = calculatePercentile(responseTimes, 95)
    const p99Latency = calculatePercentile(responseTimes, 99)

    // Requests by endpoint
    const endpointMap = new Map<string, { count: number; success: number }>()
    logs.forEach(log => {
      const endpoint = log.endpoint || 'unknown'
      const current = endpointMap.get(endpoint) || { count: 0, success: 0 }
      current.count++
      if (log.status_code >= 200 && log.status_code < 400) {
        current.success++
      }
      endpointMap.set(endpoint, current)
    })

    const requestsByEndpoint: EndpointUsage[] = Array.from(endpointMap.entries())
      .map(([endpoint, stats]) => ({
        endpoint,
        count: stats.count,
        success: stats.count > 0 ? Math.round((stats.success / stats.count) * 100 * 10) / 10 : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    // Requests over time (daily)
    const dateInterval = eachDayOfInterval({ start: startDate, end: endDate })
    const dailyMap = new Map<string, { requests: number; successful: number; failed: number }>()

    // Initialize all dates with zeros
    dateInterval.forEach(date => {
      dailyMap.set(format(date, 'yyyy-MM-dd'), { requests: 0, successful: 0, failed: 0 })
    })

    // Populate with actual data
    logs.forEach(log => {
      const date = format(parseISO(log.created_at), 'yyyy-MM-dd')
      const current = dailyMap.get(date) || { requests: 0, successful: 0, failed: 0 }
      current.requests++
      if (log.status_code >= 200 && log.status_code < 400) {
        current.successful++
      } else {
        current.failed++
      }
      dailyMap.set(date, current)
    })

    const requestsOverTime: TimeSeriesData[] = Array.from(dailyMap.entries())
      .map(([date, stats]) => ({
        date,
        requests: stats.requests,
        successful: stats.successful,
        failed: stats.failed,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))

    // Error distribution
    const errorMap = new Map<string, number>()
    logs.filter(l => l.status_code >= 400).forEach(log => {
      const statusClass = `${Math.floor(log.status_code / 100)}xx`
      errorMap.set(statusClass, (errorMap.get(statusClass) || 0) + 1)
    })

    const errorDistribution: ErrorDistribution[] = Array.from(errorMap.entries())
      .map(([statusCode, count]) => ({ statusCode, count }))
      .sort((a, b) => b.count - a.count)

    const analytics: PartnerAnalytics = {
      totalRequests,
      successfulRequests,
      failedRequests,
      averageLatency,
      p95Latency,
      p99Latency,
      requestsByEndpoint,
      requestsOverTime,
      errorDistribution,
    }

    return successResponse(analytics)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// Empty Analytics Helper
// ============================================================================

function getEmptyAnalytics(startDate: Date, endDate: Date): PartnerAnalytics {
  const dateInterval = eachDayOfInterval({ start: startDate, end: endDate })
  const requestsOverTime: TimeSeriesData[] = dateInterval.map(date => ({
    date: format(date, 'yyyy-MM-dd'),
    requests: 0,
    successful: 0,
    failed: 0,
  }))

  return {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    averageLatency: 0,
    p95Latency: 0,
    p99Latency: 0,
    requestsByEndpoint: [],
    requestsOverTime,
    errorDistribution: [],
  }
}
