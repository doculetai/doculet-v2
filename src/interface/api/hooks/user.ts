'use client'

/**
 * User API Hooks
 *
 * React Query hooks for user profile operations.
 * Uses application DTOs for type-safe contracts.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { UserDTO } from '@/application/dto'

// ============================================================================
// Types (Request types not in DTOs)
// ============================================================================

export interface UpdateProfileData {
  firstName?: string
  lastName?: string
  dateOfBirth?: string
  nationality?: string
  phone?: string
  address?: {
    street?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
}

// ============================================================================
// Query Keys
// ============================================================================

export const userKeys = {
  all: () => ['user'] as const,
  profile: () => ['user', 'profile'] as const,
  detail: (id: string) => ['user', 'detail', id] as const,
} as const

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
 * Fetch current user profile
 */
export function useUser() {
  return useQuery({
    queryKey: userKeys.profile(),
    queryFn: () => fetchApi<UserDTO>('/api/v2/users/me'),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Update user profile
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateProfileData) =>
      fetchApi<UserDTO>('/api/v2/users/me', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all() })
    },
  })
}
