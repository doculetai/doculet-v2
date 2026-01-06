/**
 * Single Incident API Endpoint
 *
 * GET /api/v2/status/incidents/[id] - Get incident details (public)
 * PATCH /api/v2/status/incidents/[id] - Update incident (admin only)
 * POST /api/v2/status/incidents/[id] - Add incident update (admin only)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getIncidentById, updateIncident, addIncidentUpdate } from '@/infrastructure/status'
import { requireRole } from '@/app/api/v2/_shared/auth'

export const dynamic = 'force-dynamic'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * GET /api/v2/status/incidents/[id]
 *
 * Get incident details with all updates. Public endpoint.
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const incident = await getIncidentById(id)

    if (!incident) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 })
    }

    return NextResponse.json({
      id: incident.id,
      title: incident.title,
      status: incident.status,
      impact: incident.impact,
      affectedServices: incident.affectedServices,
      startedAt: incident.startedAt.toISOString(),
      resolvedAt: incident.resolvedAt?.toISOString() || null,
      createdAt: incident.createdAt.toISOString(),
      updatedAt: incident.updatedAt.toISOString(),
      updates: incident.updates.map((u) => ({
        id: u.id,
        status: u.status,
        message: u.message,
        createdAt: u.createdAt.toISOString(),
      })),
    })
  } catch (error) {
    console.error('[IncidentAPI] Failed to fetch incident', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to fetch incident' }, { status: 500 })
  }
}

/**
 * PATCH /api/v2/status/incidents/[id]
 *
 * Update incident status, impact, or affected services. Admin only.
 */
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    // Require admin role
    await requireRole(req, 'admin')

    const { id } = await params
    const body = await req.json()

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

    // Check incident exists
    const existing = await getIncidentById(id)
    if (!existing) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 })
    }

    // Update incident
    const incident = await updateIncident(id, {
      title: body.title,
      status: body.status,
      impact: body.impact,
      affectedServices: body.affectedServices,
      resolvedAt: body.status === 'resolved' ? new Date() : undefined,
    })

    if (!incident) {
      return NextResponse.json({ error: 'Failed to update incident' }, { status: 500 })
    }

    return NextResponse.json({
      id: incident.id,
      title: incident.title,
      status: incident.status,
      impact: incident.impact,
      affectedServices: incident.affectedServices,
      startedAt: incident.startedAt.toISOString(),
      resolvedAt: incident.resolvedAt?.toISOString() || null,
      updatedAt: incident.updatedAt.toISOString(),
    })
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

    console.error('[IncidentAPI] Failed to update incident', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to update incident' }, { status: 500 })
  }
}

/**
 * POST /api/v2/status/incidents/[id]
 *
 * Add an update to an incident. Admin only.
 *
 * Request body:
 * - status: string (e.g., "Update", "Investigating", "Identified", "Resolved")
 * - message: string (the update message)
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    // Require admin role
    const user = await requireRole(req, 'admin')

    const { id } = await params
    const body = await req.json()

    // Validate required fields
    if (!body.status || typeof body.status !== 'string') {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 })
    }

    if (!body.message || typeof body.message !== 'string') {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // Check incident exists
    const existing = await getIncidentById(id)
    if (!existing) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 })
    }

    // Add update
    const update = await addIncidentUpdate({
      incidentId: id,
      status: body.status,
      message: body.message,
      createdBy: user.id,
    })

    if (!update) {
      return NextResponse.json({ error: 'Failed to add incident update' }, { status: 500 })
    }

    // Optionally update incident status if provided
    if (body.incidentStatus) {
      const validStatuses = ['investigating', 'identified', 'monitoring', 'resolved']
      if (validStatuses.includes(body.incidentStatus)) {
        await updateIncident(id, {
          status: body.incidentStatus,
          resolvedAt: body.incidentStatus === 'resolved' ? new Date() : undefined,
        })
      }
    }

    return NextResponse.json(
      {
        id: update.id,
        incidentId: update.incidentId,
        status: update.status,
        message: update.message,
        createdAt: update.createdAt.toISOString(),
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

    console.error('[IncidentAPI] Failed to add incident update', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return NextResponse.json({ error: 'Failed to add incident update' }, { status: 500 })
  }
}
