'use client'

/**
 * Admin User Management Hooks
 *
 * React Query hooks for admin user management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { UserSummaryDTO, UserDTO } from '@/application/user/dto'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'

// ============================================================================
// Types
// ============================================================================

export interface AdminUserListFilters {
  role?: UserRoleType | 'all'
  status?: ProfileStatusType | 'all'
  search?: string
  page?: number
  limit?: number
  sortBy?: 'createdAt' | 'updatedAt' | 'email'
  sortOrder?: 'asc' | 'desc'
}

export interface AdminUserListResponse {
  items: UserSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface AdminUserStats {
  totalUsers: number
  activeUsers: number
  newRegistrations: number
  pendingApproval: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminUserKeys = {
  all: ['admin', 'users'] as const,
  lists: () => [...adminUserKeys.all, 'list'] as const,
  list: (filters?: AdminUserListFilters) =>
    [...adminUserKeys.lists(), filters] as const,
  details: () => [...adminUserKeys.all, 'detail'] as const,
  detail: (id: string) => [...adminUserKeys.details(), id] as const,
  stats: () => [...adminUserKeys.all, 'stats'] as const,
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
 * Fetch list of users (admin only)
 */
export function useAdminUsers(filters?: AdminUserListFilters) {
  return useQuery<AdminUserListResponse>({
    queryKey: adminUserKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()
      
      if (filters?.role && filters.role !== 'all') {
        params.append('role', filters.role)
      }
      if (filters?.status && filters.status !== 'all') {
        params.append('status', filters.status)
      }
      if (filters?.search) {
        params.append('search', filters.search)
      }
      if (filters?.page) {
        params.append('page', filters.page.toString())
      }
      if (filters?.limit) {
        params.append('limit', filters.limit.toString())
      }
      if (filters?.sortBy) {
        params.append('sortBy', filters.sortBy)
      }
      if (filters?.sortOrder) {
        params.append('sortOrder', filters.sortOrder)
      }

      const url = `/api/v2/admin/users${params.toString() ? `?${params.toString()}` : ''}`
      return fetchApi<AdminUserListResponse>(url)
    },
    staleTime: 30 * 1000, // 30 seconds
  })
}

/**
 * Fetch user details by ID (admin only)
 */
export function useAdminUser(userId: string) {
  return useQuery<UserDTO>({
    queryKey: adminUserKeys.detail(userId),
    queryFn: () => fetchApi<UserDTO>(`/api/v2/admin/users/${userId}`),
    enabled: !!userId,
    staleTime: 60 * 1000, // 1 minute
  })
}

/**
 * Fetch user statistics (admin only)
 */
export function useAdminUserStats() {
  return useQuery<AdminUserStats>({
    queryKey: adminUserKeys.stats(),
    queryFn: async () => {
      const stats = await fetchApi<{
        users: {
          total: number
          active: number
          newThisMonth: number
          pending: number
        }
      }>('/api/v2/admin/stats')

      return {
        totalUsers: stats.users.total,
        activeUsers: stats.users.active,
        newRegistrations: stats.users.newThisMonth,
        pendingApproval: stats.users.pending,
      }
    },
    staleTime: 60 * 1000, // 1 minute
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Activate a user
 */
export function useActivateUser() {
  const queryClient = useQueryClient()

  return useMutation<
    { userId: string },
    Error,
    { userId: string; reason?: string }
  >({
    mutationFn: async ({ userId, reason }) => {
      return fetchApi<{ userId: string }>(`/api/v2/admin/users/${userId}/activate`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    },
    onSuccess: (data) => {
      // Invalidate user list and detail
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.detail(data.userId) })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.stats() })
    },
  })
}

/**
 * Deactivate a user
 */
export function useDeactivateUser() {
  const queryClient = useQueryClient()

  return useMutation<
    { userId: string },
    Error,
    { userId: string; reason?: string }
  >({
    mutationFn: async ({ userId, reason }) => {
      return fetchApi<{ userId: string }>(`/api/v2/admin/users/${userId}/deactivate`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    },
    onSuccess: (data) => {
      // Invalidate user list and detail
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.detail(data.userId) })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.stats() })
    },
  })
}

/**
 * Suspend a user
 */
export function useSuspendUser() {
  const queryClient = useQueryClient()

  return useMutation<
    { userId: string },
    Error,
    { userId: string; reason: string; suspendedUntil?: Date }
  >({
    mutationFn: async ({ userId, reason, suspendedUntil }) => {
      return fetchApi<{ userId: string }>(`/api/v2/admin/users/${userId}/suspend`, {
        method: 'POST',
        body: JSON.stringify({
          reason,
          suspendedUntil: suspendedUntil?.toISOString(),
        }),
      })
    },
    onSuccess: (data) => {
      // Invalidate user list and detail
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.detail(data.userId) })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.stats() })
    },
  })
}

/**
 * Change user role
 */
export function useChangeUserRole() {
  const queryClient = useQueryClient()

  return useMutation<
    { userId: string; newRole: UserRoleType },
    Error,
    { userId: string; role: UserRoleType; reason?: string }
  >({
    mutationFn: async ({ userId, role, reason }) => {
      return fetchApi<{ userId: string; newRole: UserRoleType }>(
        `/api/v2/admin/users/${userId}/change-role`,
        {
          method: 'POST',
          body: JSON.stringify({ role, reason }),
        }
      )
    },
    onSuccess: (data) => {
      // Invalidate user list and detail
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.detail(data.userId) })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.stats() })
    },
  })
}
