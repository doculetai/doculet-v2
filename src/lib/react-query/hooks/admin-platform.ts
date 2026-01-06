'use client'

/**
 * Admin Platform Hooks
 *
 * React Query hooks for admin platform health and integrations.
 */

import { useQuery } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface Integration {
  id: string
  name: string
  description: string
  status: 'connected' | 'disconnected' | 'error'
  icon: string
  lastSync?: string
  apiVersion?: string
}

export interface SystemHealth {
  component: string
  status: 'healthy' | 'degraded' | 'down'
  latency?: number
  uptime: number
  lastChecked: string
}

export interface PlatformHealth {
  integrations: Integration[]
  systemHealth: SystemHealth[]
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminPlatformKeys = {
  all: ['admin', 'platform'] as const,
  health: () => [...adminPlatformKeys.all, 'health'] as const,
  integrations: () => [...adminPlatformKeys.all, 'integrations'] as const,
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
 * Fetch platform health (admin only)
 */
export function usePlatformHealth() {
  return useQuery<PlatformHealth>({
    queryKey: adminPlatformKeys.health(),
    queryFn: () => fetchApi<PlatformHealth>('/api/v2/admin/platform/health'),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  })
}

