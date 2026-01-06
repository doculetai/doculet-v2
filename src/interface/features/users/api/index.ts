/**
 * User Feature API
 *
 * API functions for user-related operations.
 * Provides typed API calls using the centralized API client.
 */

import { apiClient } from '@/interface/api/client'
import type {
  UserFilters,
  UserListResponse,
  UpdateProfileData,
  AdminUserDetailResponse,
} from '../types'
import type { UserDTO } from '@/application/dto'

// ============================================================================
// Query Functions
// ============================================================================

/**
 * Fetch current user profile
 */
export async function fetchCurrentUser(): Promise<UserDTO> {
  return apiClient.get<UserDTO>('/v2/users/me')
}

/**
 * Fetch user by ID (admin)
 */
export async function fetchUser(userId: string): Promise<UserDTO> {
  return apiClient.get<UserDTO>(`/v2/admin/users/${userId}`)
}

/**
 * Fetch user detail with related data (admin)
 */
export async function fetchAdminUserDetail(userId: string): Promise<AdminUserDetailResponse> {
  return apiClient.get<AdminUserDetailResponse>(`/v2/admin/users/${userId}/detail`)
}

/**
 * Fetch list of users (admin)
 */
export async function fetchUsers(
  filters?: UserFilters,
  page: number = 1,
  limit: number = 20
): Promise<UserListResponse> {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.role) params.set('role', filters.role)
  if (filters?.status) params.set('status', filters.status)
  if (filters?.search) params.set('search', filters.search)

  return apiClient.get<UserListResponse>(`/v2/admin/users?${params.toString()}`)
}

// ============================================================================
// Mutation Functions
// ============================================================================

/**
 * Update current user profile
 */
export async function updateProfile(data: UpdateProfileData): Promise<UserDTO> {
  return apiClient.put<UserDTO>('/v2/users/me', data)
}

/**
 * Update user by ID (admin)
 */
export async function updateUser(userId: string, data: Partial<UserDTO>): Promise<UserDTO> {
  return apiClient.put<UserDTO>(`/v2/admin/users/${userId}`, data)
}

/**
 * Suspend user (admin)
 */
export async function suspendUser(userId: string, reason: string): Promise<void> {
  return apiClient.post<void>(`/v2/admin/users/${userId}/suspend`, { reason })
}

/**
 * Reactivate user (admin)
 */
export async function reactivateUser(userId: string): Promise<void> {
  return apiClient.post<void>(`/v2/admin/users/${userId}/reactivate`, {})
}
