/**
 * Status Configuration Utilities
 *
 * Shared utilities for status badge configurations.
 * Provides consistent status styling across admin and dashboard pages.
 */

import type { LucideIcon } from 'lucide-react'
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Ban,
} from 'lucide-react'

/**
 * Status badge variant type
 */
export type StatusVariant = 'success' | 'warning' | 'danger' | 'secondary' | 'info'

/**
 * Status configuration for badges
 */
export interface StatusConfig {
  icon: LucideIcon
  label: string
  variant: StatusVariant
  color?: string
}

/**
 * Payment status configuration
 */
export const paymentStatusConfig: Record<string, StatusConfig> = {
  success: {
    icon: CheckCircle2,
    label: 'Success',
    variant: 'success',
  },
  completed: {
    icon: CheckCircle2,
    label: 'Completed',
    variant: 'success',
  },
  pending: {
    icon: Clock,
    label: 'Pending',
    variant: 'warning',
  },
  failed: {
    icon: XCircle,
    label: 'Failed',
    variant: 'danger',
  },
  refunded: {
    icon: AlertTriangle,
    label: 'Refunded',
    variant: 'secondary',
  },
  expired: {
    icon: XCircle,
    label: 'Expired',
    variant: 'danger',
  },
} as const

/**
 * Institution status configuration
 */
export const institutionStatusConfig: Record<string, StatusConfig> = {
  active: {
    icon: CheckCircle2,
    label: 'Active',
    variant: 'success',
  },
  pending: {
    icon: Clock,
    label: 'Pending',
    variant: 'warning',
  },
  suspended: {
    icon: Ban,
    label: 'Suspended',
    variant: 'danger',
  },
  rejected: {
    icon: Ban,
    label: 'Rejected',
    variant: 'secondary',
  },
} as const

/**
 * Integration status configuration
 */
export const integrationStatusConfig: Record<string, StatusConfig> = {
  connected: {
    icon: CheckCircle2,
    label: 'Connected',
    variant: 'success',
  },
  disconnected: {
    icon: XCircle,
    label: 'Disconnected',
    variant: 'secondary',
  },
  error: {
    icon: AlertTriangle,
    label: 'Error',
    variant: 'danger',
  },
} as const

/**
 * System health status configuration
 */
export const systemHealthStatusConfig: Record<string, StatusConfig> = {
  healthy: {
    icon: CheckCircle2,
    label: 'Healthy',
    variant: 'success',
  },
  degraded: {
    icon: AlertTriangle,
    label: 'Degraded',
    variant: 'warning',
  },
  down: {
    icon: XCircle,
    label: 'Down',
    variant: 'danger',
  },
} as const

/**
 * Security severity configuration
 */
export const securitySeverityConfig: Record<string, StatusConfig> = {
  low: {
    icon: CheckCircle2,
    label: 'Low',
    variant: 'success',
    color: 'text-status-success',
  },
  medium: {
    icon: Clock,
    label: 'Medium',
    variant: 'warning',
    color: 'text-status-warning',
  },
  high: {
    icon: AlertTriangle,
    label: 'High',
    variant: 'danger',
    color: 'text-status-error',
  },
  critical: {
    icon: AlertTriangle,
    label: 'Critical',
    variant: 'danger',
    color: 'text-status-error',
  },
} as const

/**
 * Get status configuration for a given status value
 *
 * @param status - Status value
 * @param configMap - Configuration map to use
 * @returns Status configuration or default
 */
export function getStatusConfig(
  status: string,
  configMap: Record<string, StatusConfig>
): StatusConfig {
  return configMap[status] || {
    icon: Clock,
    label: status,
    variant: 'secondary',
  }
}

/**
 * Create a custom status configuration map
 *
 * @param configs - Array of status configurations
 * @returns Configuration map
 */
export function createStatusConfigMap(
  configs: Array<{ status: string; config: StatusConfig }>
): Record<string, StatusConfig> {
  const map: Record<string, StatusConfig> = {}
  for (const { status, config } of configs) {
    map[status] = config
  }
  return map
}

