/**
 * Status Repository
 *
 * Data access layer for status page entities:
 * - Service health status
 * - Incidents and incident updates
 * - Uptime history
 * - Status subscribers
 */

import { createClient, createAdminClient } from '@/infrastructure/persistence/supabase'
import type { ServiceStatus } from './health-checker'

// ============================================================================
// Types
// ============================================================================

export interface ServiceHealthRecord {
  serviceName: string
  status: ServiceStatus
  description: string | null
  lastCheckedAt: Date
  responseTimeMs: number | null
}

export interface Incident {
  id: string
  title: string
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  impact: 'none' | 'minor' | 'major' | 'critical'
  affectedServices: string[]
  startedAt: Date
  resolvedAt: Date | null
  createdBy: string | null
  createdAt: Date
  updatedAt: Date
}

export interface IncidentUpdate {
  id: string
  incidentId: string
  status: string
  message: string
  createdAt: Date
  createdBy: string | null
}

export interface IncidentWithUpdates extends Incident {
  updates: IncidentUpdate[]
}

export interface UptimeRecord {
  serviceName: string
  date: Date
  uptimePercentage: number
  totalChecks: number
  successfulChecks: number
}

export interface StatusSubscriber {
  email: string
  verified: boolean
  verificationToken: string | null
  unsubscribeToken: string
  createdAt: Date
}

export interface CreateIncidentInput {
  title: string
  status?: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  impact?: 'none' | 'minor' | 'major' | 'critical'
  affectedServices?: string[]
  createdBy?: string
}

export interface UpdateIncidentInput {
  title?: string
  status?: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  impact?: 'none' | 'minor' | 'major' | 'critical'
  affectedServices?: string[]
  resolvedAt?: Date | null
}

export interface AddIncidentUpdateInput {
  incidentId: string
  status: string
  message: string
  createdBy?: string
}

// ============================================================================
// Service Health
// ============================================================================

/**
 * Get all service health statuses
 */
export async function getServiceHealth(): Promise<ServiceHealthRecord[]> {
  const supabase = await createClient()

  const { data, error } = await supabase.from('service_health').select('*').order('service_name')

  if (error) {
    console.error('[StatusRepository] Failed to get service health', { error: error.message })
    return []
  }

  return (data || []).map((row) => ({
    serviceName: row.service_name,
    status: row.status as ServiceStatus,
    description: row.description,
    lastCheckedAt: new Date(row.last_checked_at),
    responseTimeMs: row.response_time_ms,
  }))
}

/**
 * Update a service's health status (admin only)
 */
export async function updateServiceHealth(
  serviceName: string,
  status: ServiceStatus,
  description?: string
): Promise<boolean> {
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('service_health')
    .upsert(
      {
        service_name: serviceName,
        status,
        description: description || undefined,
        last_checked_at: new Date().toISOString(),
      },
      { onConflict: 'service_name' }
    )

  if (error) {
    console.error('[StatusRepository] Failed to update service health', { error: error.message })
    return false
  }

  return true
}

// ============================================================================
// Incidents
// ============================================================================

/**
 * Get active (unresolved) incidents
 */
export async function getActiveIncidents(): Promise<IncidentWithUpdates[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('incidents')
    .select(
      `
      *,
      incident_updates (*)
    `
    )
    .neq('status', 'resolved')
    .order('started_at', { ascending: false })

  if (error) {
    console.error('[StatusRepository] Failed to get active incidents', { error: error.message })
    return []
  }

  return (data || []).map(mapIncidentWithUpdates)
}

/**
 * Get incident history (past N days)
 */
export async function getIncidentHistory(days: number = 30): Promise<IncidentWithUpdates[]> {
  const supabase = await createClient()
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)

  const { data, error } = await supabase
    .from('incidents')
    .select(
      `
      *,
      incident_updates (*)
    `
    )
    .gte('started_at', cutoffDate.toISOString())
    .order('started_at', { ascending: false })

  if (error) {
    console.error('[StatusRepository] Failed to get incident history', { error: error.message })
    return []
  }

  return (data || []).map(mapIncidentWithUpdates)
}

/**
 * Get a single incident by ID
 */
export async function getIncidentById(id: string): Promise<IncidentWithUpdates | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('incidents')
    .select(
      `
      *,
      incident_updates (*)
    `
    )
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    console.error('[StatusRepository] Failed to get incident', { error: error.message })
    return null
  }

  return mapIncidentWithUpdates(data)
}

/**
 * Create a new incident
 */
export async function createIncident(input: CreateIncidentInput): Promise<Incident | null> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('incidents')
    .insert({
      title: input.title,
      status: input.status || 'investigating',
      impact: input.impact || 'minor',
      affected_services: input.affectedServices || [],
      created_by: input.createdBy || null,
    })
    .select()
    .single()

  if (error) {
    console.error('[StatusRepository] Failed to create incident', { error: error.message })
    return null
  }

  return mapIncident(data)
}

/**
 * Update an incident
 */
export async function updateIncident(id: string, input: UpdateIncidentInput): Promise<Incident | null> {
  const supabase = createAdminClient()

  const updateData: Record<string, unknown> = {}

  if (input.title !== undefined) updateData.title = input.title
  if (input.status !== undefined) {
    updateData.status = input.status
    // Auto-set resolved_at when status changes to resolved
    if (input.status === 'resolved' && input.resolvedAt === undefined) {
      updateData.resolved_at = new Date().toISOString()
    }
  }
  if (input.impact !== undefined) updateData.impact = input.impact
  if (input.affectedServices !== undefined) updateData.affected_services = input.affectedServices
  if (input.resolvedAt !== undefined) updateData.resolved_at = input.resolvedAt?.toISOString() || null

  const { data, error } = await supabase.from('incidents').update(updateData).eq('id', id).select().single()

  if (error) {
    console.error('[StatusRepository] Failed to update incident', { error: error.message })
    return null
  }

  return mapIncident(data)
}

/**
 * Add an update to an incident
 */
export async function addIncidentUpdate(input: AddIncidentUpdateInput): Promise<IncidentUpdate | null> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('incident_updates')
    .insert({
      incident_id: input.incidentId,
      status: input.status,
      message: input.message,
      created_by: input.createdBy || null,
    })
    .select()
    .single()

  if (error) {
    console.error('[StatusRepository] Failed to add incident update', { error: error.message })
    return null
  }

  return {
    id: data.id,
    incidentId: data.incident_id,
    status: data.status,
    message: data.message,
    createdAt: new Date(data.created_at),
    createdBy: data.created_by,
  }
}

// ============================================================================
// Uptime History
// ============================================================================

/**
 * Get uptime history for a service
 */
export async function getUptimeHistory(serviceName: string, days: number = 90): Promise<UptimeRecord[]> {
  const supabase = await createClient()
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)

  const { data, error } = await supabase
    .from('uptime_history')
    .select('*')
    .eq('service_name', serviceName)
    .gte('date', cutoffDate.toISOString().split('T')[0])
    .order('date', { ascending: true })

  if (error) {
    console.error('[StatusRepository] Failed to get uptime history', { error: error.message })
    return []
  }

  return (data || []).map((row) => ({
    serviceName: row.service_name,
    date: new Date(row.date),
    uptimePercentage: parseFloat(row.uptime_percentage),
    totalChecks: row.total_checks,
    successfulChecks: row.successful_checks,
  }))
}

/**
 * Get uptime history for all services
 */
export async function getAllUptimeHistory(days: number = 90): Promise<Record<string, UptimeRecord[]>> {
  const supabase = await createClient()
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)

  const { data, error } = await supabase
    .from('uptime_history')
    .select('*')
    .gte('date', cutoffDate.toISOString().split('T')[0])
    .order('date', { ascending: true })

  if (error) {
    console.error('[StatusRepository] Failed to get all uptime history', { error: error.message })
    return {}
  }

  const grouped: Record<string, UptimeRecord[]> = {}

  for (const row of data || []) {
    const record: UptimeRecord = {
      serviceName: row.service_name,
      date: new Date(row.date),
      uptimePercentage: parseFloat(row.uptime_percentage),
      totalChecks: row.total_checks,
      successfulChecks: row.successful_checks,
    }

    if (!grouped[record.serviceName]) {
      grouped[record.serviceName] = []
    }
    grouped[record.serviceName].push(record)
  }

  return grouped
}

/**
 * Calculate overall uptime percentage for a service over N days
 */
export async function calculateOverallUptime(serviceName: string, days: number = 90): Promise<number> {
  const history = await getUptimeHistory(serviceName, days)

  if (history.length === 0) return 100

  const totalChecks = history.reduce((sum, r) => sum + r.totalChecks, 0)
  const successfulChecks = history.reduce((sum, r) => sum + r.successfulChecks, 0)

  if (totalChecks === 0) return 100

  return Math.round((successfulChecks / totalChecks) * 10000) / 100
}

// ============================================================================
// Subscribers
// ============================================================================

/**
 * Subscribe an email to status updates
 */
export async function subscribe(email: string): Promise<{ success: boolean; verificationToken?: string }> {
  const supabase = createAdminClient()

  // Generate verification token
  const verificationToken = crypto.randomUUID()

  const { error } = await supabase.from('status_subscribers').upsert(
    {
      email: email.toLowerCase(),
      verified: false,
      verification_token: verificationToken,
    },
    { onConflict: 'email' }
  )

  if (error) {
    console.error('[StatusRepository] Failed to subscribe email', { error: error.message })
    return { success: false }
  }

  return { success: true, verificationToken }
}

/**
 * Verify a subscriber's email
 */
export async function verifySubscriber(token: string): Promise<boolean> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('status_subscribers')
    .update({
      verified: true,
      verification_token: null,
    })
    .eq('verification_token', token)
    .select()
    .single()

  if (error || !data) {
    console.error('[StatusRepository] Failed to verify subscriber', { error: error?.message })
    return false
  }

  return true
}

/**
 * Unsubscribe an email from status updates
 */
export async function unsubscribe(token: string): Promise<boolean> {
  const supabase = createAdminClient()

  const { error } = await supabase.from('status_subscribers').delete().eq('unsubscribe_token', token)

  if (error) {
    console.error('[StatusRepository] Failed to unsubscribe', { error: error.message })
    return false
  }

  return true
}

/**
 * Get all verified subscribers (for sending notifications)
 */
export async function getVerifiedSubscribers(): Promise<StatusSubscriber[]> {
  const supabase = createAdminClient()

  const { data, error } = await supabase.from('status_subscribers').select('*').eq('verified', true)

  if (error) {
    console.error('[StatusRepository] Failed to get subscribers', { error: error.message })
    return []
  }

  return (data || []).map((row) => ({
    email: row.email,
    verified: row.verified,
    verificationToken: row.verification_token,
    unsubscribeToken: row.unsubscribe_token,
    createdAt: new Date(row.created_at),
  }))
}

// ============================================================================
// Helpers
// ============================================================================

interface IncidentRow {
  id: string
  title: string
  status: string
  impact: string
  affected_services: string[]
  started_at: string
  resolved_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

interface IncidentUpdateRow {
  id: string
  incident_id: string
  status: string
  message: string
  created_at: string
  created_by: string | null
}

function mapIncident(row: IncidentRow): Incident {
  return {
    id: row.id,
    title: row.title,
    status: row.status as Incident['status'],
    impact: row.impact as Incident['impact'],
    affectedServices: row.affected_services || [],
    startedAt: new Date(row.started_at),
    resolvedAt: row.resolved_at ? new Date(row.resolved_at) : null,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

function mapIncidentWithUpdates(row: IncidentRow & { incident_updates?: IncidentUpdateRow[] }): IncidentWithUpdates {
  return {
    ...mapIncident(row),
    updates: (row.incident_updates || [])
      .map((u) => ({
        id: u.id,
        incidentId: u.incident_id,
        status: u.status,
        message: u.message,
        createdAt: new Date(u.created_at),
        createdBy: u.created_by,
      }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
  }
}
