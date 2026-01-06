'use client'

/**
 * Admin Security Hooks
 *
 * React Query hooks for admin security monitoring.
 */

import { useQuery } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface SecurityEvent {
  id: string
  type: 'login_attempt' | 'password_change' | 'suspicious_activity' | 'data_breach'
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  timestamp: string
  user?: string
  ipAddress?: string
}

export interface SecurityStats {
  securityScore: number
  activeThreats: number
  blockedIPs: number
  twoFactorAdoption: number
}

export interface SecuritySettings {
  require2FAForAdmins: boolean
  sessionTimeoutHours: number
  apiKey: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminSecurityKeys = {
  all: ['admin', 'security'] as const,
  events: () => [...adminSecurityKeys.all, 'events'] as const,
  stats: () => [...adminSecurityKeys.all, 'stats'] as const,
  settings: () => [...adminSecurityKeys.all, 'settings'] as const,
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
 * Fetch security events (admin only)
 */
export function useSecurityEvents() {
  return useQuery<SecurityEvent[]>({
    queryKey: adminSecurityKeys.events(),
    queryFn: () => fetchApi<SecurityEvent[]>('/api/v2/admin/security/events'),
    staleTime: 30 * 1000, // 30 seconds
  })
}

/**
 * Fetch security statistics (admin only)
 */
export function useSecurityStats() {
  return useQuery<SecurityStats>({
    queryKey: adminSecurityKeys.stats(),
    queryFn: () => fetchApi<SecurityStats>('/api/v2/admin/security/stats'),
    staleTime: 60 * 1000, // 1 minute
  })
}

/**
 * Fetch security settings (admin only)
 */
export function useSecuritySettings() {
  return useQuery<SecuritySettings>({
    queryKey: adminSecurityKeys.settings(),
    queryFn: () => fetchApi<SecuritySettings>('/api/v2/admin/security/settings'),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

