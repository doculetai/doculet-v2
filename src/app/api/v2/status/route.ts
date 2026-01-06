/**
 * Status API Endpoint
 *
 * GET /api/v2/status
 *
 * Public endpoint that returns all service statuses and active incidents.
 * No authentication required.
 */

import { NextResponse } from 'next/server'
import {
  getServiceHealth,
  getActiveIncidents,
  getServiceDisplayName,
  getServiceDescription,
} from '@/infrastructure/status'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    // Fetch service health and active incidents in parallel
    const [services, activeIncidents] = await Promise.all([getServiceHealth(), getActiveIncidents()])

    // Transform services for response
    const formattedServices = services.map((service) => ({
      name: service.serviceName,
      displayName: getServiceDisplayName(service.serviceName),
      description: service.description || getServiceDescription(service.serviceName),
      status: service.status,
      lastCheckedAt: service.lastCheckedAt.toISOString(),
      responseTimeMs: service.responseTimeMs,
    }))

    // Determine overall status
    const hasDown = services.some((s) => s.status === 'down')
    const hasDegraded = services.some((s) => s.status === 'degraded')
    const hasMaintenance = services.some((s) => s.status === 'maintenance')

    let overallStatus = 'operational'
    let overallMessage = 'All Systems Operational'

    if (hasDown) {
      overallStatus = 'down'
      overallMessage = 'Major System Outage'
    } else if (hasDegraded) {
      overallStatus = 'degraded'
      overallMessage = 'Some Systems Degraded'
    } else if (hasMaintenance) {
      overallStatus = 'maintenance'
      overallMessage = 'Scheduled Maintenance'
    }

    // Format active incidents
    const formattedIncidents = activeIncidents.map((incident) => ({
      id: incident.id,
      title: incident.title,
      status: incident.status,
      impact: incident.impact,
      affectedServices: incident.affectedServices,
      startedAt: incident.startedAt.toISOString(),
      updatesCount: incident.updates.length,
      latestUpdate: incident.updates[0]
        ? {
            status: incident.updates[0].status,
            message: incident.updates[0].message,
            createdAt: incident.updates[0].createdAt.toISOString(),
          }
        : null,
    }))

    return NextResponse.json({
      overall: {
        status: overallStatus,
        message: overallMessage,
      },
      services: formattedServices,
      activeIncidents: formattedIncidents,
      checkedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[StatusAPI] Failed to fetch status', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json(
      {
        error: 'Failed to fetch status',
        message: 'An error occurred while fetching system status',
      },
      { status: 500 }
    )
  }
}
