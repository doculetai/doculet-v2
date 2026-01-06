'use client'

/**
 * Admin User Management Hooks
 *
 * React Query hooks for admin user management operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type { UserDTO } from '@/application/dto'

// ============================================================================
// Types (API-specific extensions)
// ============================================================================

export interface AdminUserDetailResponse extends UserDTO {
  documentsCount?: number
  verificationsCount?: number
  transactionsCount?: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminUserKeys = {
  all: ['admin', 'users'] as const,
  detail: (id: string) => [...adminUserKeys.all, 'detail', id] as const,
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

  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error?.message || data.error || 'An error occurred')
  }

  return data.data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch user details by ID (admin only)
 */
export function useAdminUser(userId: string) {
  return useQuery<AdminUserDetailResponse>({
    queryKey: adminUserKeys.detail(userId),
    queryFn: () => fetchApi<AdminUserDetailResponse>(`/api/v2/users/${userId}`),
    enabled: !!userId,
  })
}
