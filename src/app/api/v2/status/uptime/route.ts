/**
 * Uptime History API Endpoint
 *
 * GET /api/v2/status/uptime - Get uptime history for all services
 */

import { NextRequest, NextResponse } from 'next/server'
import { getAllUptimeHistory, calculateOverallUptime, getServiceDisplayName } from '@/infrastructure/status'

export const dynamic = 'force-dynamic'

/**
 * GET /api/v2/status/uptime
 *
 * Get uptime history for all services.
 *
 * Query params:
 * - days: number (default: 90)
 * - service: string (optional - filter by service name)
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const days = parseInt(searchParams.get('days') || '90', 10)
    const serviceFilter = searchParams.get('service')

    // Limit days to reasonable range
    const limitedDays = Math.min(Math.max(days, 1), 90)

    const allHistory = await getAllUptimeHistory(limitedDays)

    // Filter by service if provided
    const filteredHistory = serviceFilter
      ? { [serviceFilter]: allHistory[serviceFilter] || [] }
      : allHistory

    // Calculate overall uptime for each service
    const services: Array<{
      name: string
      displayName: string
      overallUptime: number
      history: Array<{
        date: string
        uptimePercentage: number
        totalChecks: number
        successfulChecks: number
      }>
    }> = []

    for (const [serviceName, records] of Object.entries(filteredHistory)) {
      const overallUptime = await calculateOverallUptime(serviceName, limitedDays)

      services.push({
        name: serviceName,
        displayName: getServiceDisplayName(serviceName),
        overallUptime,
        history: records.map((r) => ({
          date: r.date.toISOString().split('T')[0] ?? r.date.toISOString(),
          uptimePercentage: r.uptimePercentage,
          totalChecks: r.totalChecks,
          successfulChecks: r.successfulChecks,
        })),
      })
    }

    // Calculate overall system uptime (average of all services)
    const systemUptime =
      services.length > 0
        ? Math.round((services.reduce((sum, s) => sum + s.overallUptime, 0) / services.length) * 100) / 100
        : 100

    return NextResponse.json({
      systemUptime,
      days: limitedDays,
      services,
    })
  } catch (error) {
    console.error('[UptimeAPI] Failed to fetch uptime history', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to fetch uptime history' }, { status: 500 })
  }
}
