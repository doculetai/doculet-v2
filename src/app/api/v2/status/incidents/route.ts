/**
 * Incidents API Endpoint
 *
 * GET /api/v2/status/incidents - List incidents (public)
 * POST /api/v2/status/incidents - Create incident (admin only)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getIncidentHistory, createIncident } from '@/infrastructure/status'
import { requireRole } from '@/app/api/v2/_shared/auth'

export const dynamic = 'force-dynamic'

/**
 * GET /api/v2/status/incidents
 *
 * List incidents. Public endpoint.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const days = parseInt(searchParams.get('days') || '30', 10)
    const status = searchParams.get('status') // 'active' or 'resolved' or null for all

    let incidents = await getIncidentHistory(days)

    // Filter by status if provided
    if (status === 'active') {
      incidents = incidents.filter((i) => i.status !== 'resolved')
    } else if (status === 'resolved') {
      incidents = incidents.filter((i) => i.status === 'resolved')
    }

    // Format response
    const formattedIncidents = incidents.map((incident) => ({
      id: incident.id,
      title: incident.title,
      status: incident.status,
      impact: incident.impact,
      affectedServices: incident.affectedServices,
      startedAt: incident.startedAt.toISOString(),
      resolvedAt: incident.resolvedAt?.toISOString() || null,
      updates: incident.updates.map((u) => ({
        id: u.id,
        status: u.status,
        message: u.message,
        createdAt: u.createdAt.toISOString(),
      })),
    }))

    return NextResponse.json({
      incidents: formattedIncidents,
      total: formattedIncidents.length,
    })
  } catch (error) {
    console.error('[IncidentsAPI] Failed to fetch incidents', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to fetch incidents' }, { status: 500 })
  }
}

/**
 * POST /api/v2/status/incidents
 *
 * Create a new incident. Admin only.
 */
export async function POST(req: NextRequest) {
  try {
    // Require admin role
    const user = await requireRole(req, 'admin')

    const body = await req.json()

    // Validate required fields
    if (!body.title || typeof body.title !== 'string') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }

    // Validate status if provided
    const validStatuses = ['investigating', 'identified', 'monitoring', 'resolved']
    if (body.status && !validStatuses.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    // Validate impact if provided
    const validImpacts = ['none', 'minor', 'major', 'critical']
    if (body.impact && !validImpacts.includes(body.impact)) {
      return NextResponse.json({ error: 'Invalid impact level' }, { status: 400 })
    }

    // Create incident
    const incident = await createIncident({
      title: body.title,
      status: body.status,
      impact: body.impact,
      affectedServices: body.affectedServices,
      createdBy: user.id,
    })

    if (!incident) {
      return NextResponse.json({ error: 'Failed to create incident' }, { status: 500 })
    }

    return NextResponse.json(
      {
        id: incident.id,
        title: incident.title,
        status: incident.status,
        impact: incident.impact,
        affectedServices: incident.affectedServices,
        startedAt: incident.startedAt.toISOString(),
        createdAt: incident.createdAt.toISOString(),
      },
      { status: 201 }
    )
  } catch (error) {
    // Handle auth errors
    if (error instanceof Error) {
      if (error.message.includes('Authentication') || error.message.includes('session')) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
      }
      if (error.message.includes('requires')) {
        return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
      }
    }

    console.error('[IncidentsAPI] Failed to create incident', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to create incident' }, { status: 500 })
  }
}
