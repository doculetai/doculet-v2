'use client'

/**
 * Notifications API Hooks
 *
 * React Query hooks for notification operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type { NotificationDTO, NotificationSummaryDTO } from '@/application/dto'

// ============================================================================
// Request/Response Types (API-specific)
// ============================================================================

export type NotificationType = 'verification' | 'document' | 'payment' | 'sponsorship' | 'system'
export type NotificationPriority = 'low' | 'normal' | 'high' | 'critical'

export interface NotificationListResponse {
  items: NotificationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface NotificationFilters {
  type?: NotificationType
  priority?: NotificationPriority
  unreadOnly?: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const notificationKeys = {
  all: () => ['notifications'] as const,
  list: (page?: number, limit?: number, filters?: NotificationFilters) =>
    ['notifications', 'list', page, limit, filters] as const,
  detail: (id: string) => ['notifications', 'detail', id] as const,
  unreadCount: () => ['notifications', 'unread-count'] as const,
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
 * Fetch list of notifications with pagination
 */
export function useNotifications(
  page: number = 1,
  limit: number = 20,
  filters?: NotificationFilters
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.type) params.set('type', filters.type)
  if (filters?.priority) params.set('priority', filters.priority)
  if (filters?.unreadOnly) params.set('unreadOnly', 'true')

  return useQuery<NotificationListResponse>({
    queryKey: notificationKeys.list(page, limit, filters),
    queryFn: () =>
      fetchApi<NotificationListResponse>(
        `/api/v2/notifications?${params.toString()}`
      ),
  })
}

/**
 * Fetch a single notification by ID
 */
export function useNotification(notificationId: string) {
  return useQuery<NotificationDTO>({
    queryKey: notificationKeys.detail(notificationId),
    queryFn: () => fetchApi<NotificationDTO>(`/api/v2/notifications/${notificationId}`),
    enabled: !!notificationId,
  })
}

/**
 * Fetch unread notifications count
 */
export function useUnreadNotificationsCount() {
  return useQuery<{ count: number }>({
    queryKey: notificationKeys.unreadCount(),
    queryFn: () => fetchApi<{ count: number }>('/api/v2/notifications/unread-count'),
    refetchInterval: 30000, // Refetch every 30 seconds
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Mark a notification as read
 */
export function useMarkNotificationAsRead() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      fetchApi<void>(`/api/v2/notifications/${id}/read`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all() })
    },
  })
}

/**
 * Mark a notification as unread
 */
export function useMarkNotificationAsUnread() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      fetchApi<void>(`/api/v2/notifications/${id}/unread`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all() })
    },
  })
}

/**
 * Mark all notifications as read
 */
export function useMarkAllNotificationsAsRead() {
  const queryClient = useQueryClient()

  return useMutation<{ markedCount: number }, Error, void>({
    mutationFn: () =>
      fetchApi<{ markedCount: number }>('/api/v2/notifications/read-all', {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all() })
    },
  })
}
