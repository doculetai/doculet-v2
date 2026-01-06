'use client'

/**
 * User Feature Hooks
 *
 * React Query hooks for user operations.
 * Uses feature-based API functions.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminKeys } from '@/interface/api/query-keys'
import {
  fetchCurrentUser,
  fetchUser,
  fetchAdminUserDetail,
  fetchUsers,
  updateProfile,
  updateUser,
  suspendUser,
  reactivateUser,
} from '../api'
import type { UserFilters, UpdateProfileData } from '../types'
import type { UserDTO } from '@/application/dto'

// ============================================================================
// Query Keys
// ============================================================================

export const userKeys = {
  all: () => ['user'] as const,
  profile: () => ['user', 'profile'] as const,
  detail: (id: string) => ['user', 'detail', id] as const,
  list: (filters?: UserFilters, page?: number, limit?: number) =>
    ['user', 'list', filters, page, limit] as const,
  adminDetail: (id: string) => ['user', 'admin', 'detail', id] as const,
} as const

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch current user profile
 */
export function useUser() {
  return useQuery({
    queryKey: userKeys.profile(),
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to fetch user by ID (admin)
 */
export function useUserById(userId: string) {
  return useQuery({
    queryKey: userKeys.detail(userId),
    queryFn: () => fetchUser(userId),
    enabled: !!userId,
  })
}

/**
 * Hook to fetch admin user detail
 */
export function useAdminUser(userId: string) {
  return useQuery({
    queryKey: adminKeys.users.detail(userId),
    queryFn: () => fetchAdminUserDetail(userId),
    enabled: !!userId,
  })
}

/**
 * Hook to fetch list of users (admin)
 */
export function useUsers(
  filters?: UserFilters,
  page: number = 1,
  limit: number = 20
) {
  return useQuery({
    queryKey: userKeys.list(filters, page, limit),
    queryFn: () => fetchUsers(filters, page, limit),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to update current user profile
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateProfileData) => updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all() })
    },
  })
}

/**
 * Hook to update user by ID (admin)
 */
export function useUpdateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: Partial<UserDTO> }) =>
      updateUser(userId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.detail(variables.userId) })
      queryClient.invalidateQueries({ queryKey: userKeys.all() })
    },
  })
}

/**
 * Hook to suspend user (admin)
 */
export function useSuspendUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      suspendUser(userId, reason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.detail(variables.userId) })
      queryClient.invalidateQueries({ queryKey: userKeys.all() })
    },
  })
}

/**
 * Hook to reactivate user (admin)
 */
export function useReactivateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userId: string) => reactivateUser(userId),
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) })
      queryClient.invalidateQueries({ queryKey: userKeys.all() })
    },
  })
}
