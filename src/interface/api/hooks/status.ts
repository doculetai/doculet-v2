'use client'

/**
 * Status Page API Hooks
 *
 * React Query hooks for system status and incident monitoring.
 * Public endpoints for status page.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export type ServiceStatus = 'operational' | 'degraded' | 'down' | 'maintenance'
export type IncidentStatus = 'investigating' | 'identified' | 'monitoring' | 'resolved'
export type IncidentImpact = 'none' | 'minor' | 'major' | 'critical'

export interface ServiceStatusDTO {
  name: string
  displayName: string
  description: string
  status: ServiceStatus
  lastCheckedAt: string
  responseTimeMs: number | null
}

export interface IncidentUpdateDTO {
  id: string
  status: IncidentStatus
  message: string
  createdAt: string
}

export interface IncidentDTO {
  id: string
  title: string
  status: IncidentStatus
  impact: IncidentImpact
  affectedServices: string[]
  startedAt: string
  resolvedAt: string | null
  updates: IncidentUpdateDTO[]
}

export interface IncidentSummaryDTO {
  id: string
  title: string
  status: IncidentStatus
  impact: IncidentImpact
  affectedServices: string[]
  startedAt: string
  updatesCount: number
  latestUpdate: {
    status: IncidentStatus
    message: string
    createdAt: string
  } | null
}

export interface SystemStatusResponse {
  overall: {
    status: ServiceStatus
    message: string
  }
  services: ServiceStatusDTO[]
  activeIncidents: IncidentSummaryDTO[]
  checkedAt: string
}

export interface IncidentListResponse {
  incidents: IncidentDTO[]
  total: number
}

export interface ServiceUptimeDTO {
  name: string
  displayName: string
  overallUptime: number
  history: {
    date: string
    uptimePercentage: number
    totalChecks: number
    successfulChecks: number
  }[]
}

export interface UptimeResponse {
  systemUptime: number
  days: number
  services: ServiceUptimeDTO[]
}

export interface CreateIncidentRequest {
  title: string
  status?: IncidentStatus
  impact?: IncidentImpact
  affectedServices?: string[]
}

export interface SubscribeStatusRequest {
  email: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const statusKeys = {
  all: () => ['status'] as const,
  current: () => [...statusKeys.all(), 'current'] as const,
  incidents: (filters?: { days?: number; status?: string }) => [...statusKeys.all(), 'incidents', filters] as const,
  incident: (id: string) => [...statusKeys.all(), 'incident', id] as const,
  uptime: (days?: number, service?: string) => [...statusKeys.all(), 'uptime', days, service] as const,
} as const

// ============================================================================
// Fetch Helper
// ============================================================================

async function fetchStatusApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  const data = await response.json()

  if (response.status >= 400) {
    throw new Error(data.error || data.message || 'An error occurred')
  }

  return data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Get current system status (public)
 */
export function useSystemStatus() {
  return useQuery({
    queryKey: statusKeys.current(),
    queryFn: () => fetchStatusApi<SystemStatusResponse>('/api/v2/status'),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  })
}

/**
 * Get incident history (public)
 */
export function useIncidents(options?: { days?: number; status?: 'active' | 'resolved' }) {
  const params = new URLSearchParams()
  if (options?.days) params.set('days', String(options.days))
  if (options?.status) params.set('status', options.status)
  const queryString = params.toString()

  return useQuery({
    queryKey: statusKeys.incidents({ days: options?.days, status: options?.status }),
    queryFn: () => fetchStatusApi<IncidentListResponse>(`/api/v2/status/incidents${queryString ? `?${queryString}` : ''}`),
    staleTime: 60 * 1000, // 1 minute
  })
}

/**
 * Get a single incident by ID (public)
 */
export function useIncident(id: string) {
  return useQuery({
    queryKey: statusKeys.incident(id),
    queryFn: () => fetchStatusApi<IncidentDTO>(`/api/v2/status/incidents/${id}`),
    enabled: !!id,
    staleTime: 30 * 1000,
  })
}

/**
 * Get uptime history for all services (public)
 */
export function useUptime(days: number = 90, service?: string) {
  const params = new URLSearchParams()
  params.set('days', String(days))
  if (service) params.set('service', service)

  return useQuery({
    queryKey: statusKeys.uptime(days, service),
    queryFn: () => fetchStatusApi<UptimeResponse>(`/api/v2/status/uptime?${params.toString()}`),
    staleTime: 5 * 60 * 1000, // 5 minutes - uptime changes slowly
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new incident (admin only)
 */
export function useCreateIncident() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateIncidentRequest) =>
      fetchStatusApi<IncidentDTO>('/api/v2/status/incidents', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: statusKeys.all() })
    },
    onError: (error) => {
      console.error('Create incident failed:', error)
    },
  })
}

/**
 * Subscribe to status updates (public)
 */
export function useSubscribeToStatus() {
  return useMutation({
    mutationFn: (data: SubscribeStatusRequest) =>
      fetchStatusApi<{ message: string }>('/api/v2/status/subscribe', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onError: (error) => {
      console.error('Subscribe to status failed:', error)
    },
  })
}
