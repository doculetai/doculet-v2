'use client'

/**
 * Admin Audit Logs Hooks
 *
 * React Query hooks for admin audit log management.
 */

import { useQuery } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export type AuditSeverity = 'info' | 'warning' | 'critical'
export type AuditCategory = 'user' | 'document' | 'verification' | 'payment' | 'admin' | 'system'

export interface AuditLog {
  id: string
  action: string
  actionLabel: string
  category: AuditCategory
  severity: AuditSeverity
  actor: {
    id: string
    name: string
    role: string
    isImpersonated: boolean
    impersonatedBy?: string
  }
  resourceType: string
  resourceId: string
  resourceName: string | null
  description: string
  occurredAt: string
  ipAddress: string | null
  isCritical: boolean
}

export interface AuditLogFilters {
  search?: string
  severity?: AuditSeverity | 'all'
  category?: AuditCategory | 'all'
  dateRange?: 'today' | 'week' | 'month' | 'all'
  page?: number
  limit?: number
}

export interface AuditLogListResponse {
  items: AuditLog[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface AuditStats {
  totalEvents: number
  criticalEvents: number
  uniqueActors: number
  impersonations: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminAuditKeys = {
  all: ['admin', 'audit'] as const,
  lists: () => [...adminAuditKeys.all, 'list'] as const,
  list: (filters?: AuditLogFilters) => [...adminAuditKeys.lists(), filters] as const,
  stats: () => [...adminAuditKeys.all, 'stats'] as const,
}

// ============================================================================
// Fetch Helper
// ============================================================================

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'An error occurred' }))
    throw new Error(error.message || error.error || 'An error occurred')
  }

  const data = await response.json()
  return data.data ?? data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch audit logs (admin only)
 */
export function useAuditLogs(filters?: AuditLogFilters) {
  return useQuery<AuditLogListResponse>({
    queryKey: adminAuditKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()

      if (filters?.search) params.append('search', filters.search)
      if (filters?.severity && filters.severity !== 'all') {
        params.append('severity', filters.severity)
      }
      if (filters?.category && filters.category !== 'all') {
        params.append('category', filters.category)
      }
      if (filters?.dateRange && filters.dateRange !== 'all') {
        params.append('dateRange', filters.dateRange)
      }
      if (filters?.page) params.append('page', filters.page.toString())
      if (filters?.limit) params.append('limit', filters.limit.toString())

      const url = `/api/v2/admin/audit/logs${params.toString() ? `?${params.toString()}` : ''}`
      return fetchApi<AuditLogListResponse>(url)
    },
    staleTime: 30 * 1000, // 30 seconds
  })
}

/**
 * Fetch audit statistics (admin only)
 */
export function useAuditStats() {
  return useQuery<AuditStats>({
    queryKey: adminAuditKeys.stats(),
    queryFn: () => fetchApi<AuditStats>('/api/v2/admin/audit/stats'),
    staleTime: 60 * 1000, // 1 minute
  })
}

