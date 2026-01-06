'use client'

/**
 * React Query Hooks
 *
 * Custom hooks for data fetching with TanStack Query.
 * Provides typed API interactions with optimistic updates.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Query Keys
// ============================================================================

export const queryKeys = {
  // Auth
  session: ['session'] as const,
  sessions: ['sessions'] as const,
  mfaStatus: ['mfa-status'] as const,

  // User
  user: (id: string) => ['user', id] as const,
  profile: ['profile'] as const,

  // Settings
  settings: ['settings'] as const,
  notificationPreferences: ['notification-preferences'] as const,
  privacySettings: ['privacy-settings'] as const,
  appearanceSettings: ['appearance-settings'] as const,

  // Onboarding
  onboardingStatus: ['onboarding-status'] as const,

  // Notifications
  notifications: (page: number) => ['notifications', page] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
  notification: (id: string) => ['notification', id] as const,
} as const

// ============================================================================
// Generic Fetch Helper
// ============================================================================

async function fetchApi<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'An error occurred')
  }

  return data.data
}

// ============================================================================
// Profile Hooks
// ============================================================================

export interface Profile {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  avatarUrl?: string
  timezone: string
  language: string
}

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: () => fetchApi<Profile>('/api/v2/settings/profile'),
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Profile>) =>
      fetchApi<Profile>('/api/v2/settings/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onMutate: async (newData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.profile })

      // Snapshot previous value
      const previousProfile = queryClient.getQueryData<Profile>(queryKeys.profile)

      // Optimistically update
      if (previousProfile) {
        queryClient.setQueryData<Profile>(queryKeys.profile, {
          ...previousProfile,
          ...newData,
        })
      }

      return { previousProfile }
    },
    onError: (_err, _newData, context) => {
      // Rollback on error
      if (context?.previousProfile) {
        queryClient.setQueryData(queryKeys.profile, context.previousProfile)
      }
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: queryKeys.profile })
    },
  })
}

// ============================================================================
// Notification Preferences Hooks
// ============================================================================

export interface NotificationPreferences {
  emailEnabled: boolean
  smsEnabled: boolean
  pushEnabled: boolean
  inAppEnabled: boolean
  documentUpdates: boolean
  verificationAlerts: boolean
  paymentNotifications: boolean
  sponsorshipUpdates: boolean
  marketingEmails: boolean
  weeklyDigest: boolean
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: queryKeys.notificationPreferences,
    queryFn: () =>
      fetchApi<NotificationPreferences>('/api/v2/settings/notifications'),
  })
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<NotificationPreferences>) =>
      fetchApi<NotificationPreferences>('/api/v2/settings/notifications', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.notificationPreferences,
      })

      const previous = queryClient.getQueryData<NotificationPreferences>(
        queryKeys.notificationPreferences
      )

      if (previous) {
        queryClient.setQueryData<NotificationPreferences>(
          queryKeys.notificationPreferences,
          { ...previous, ...newData }
        )
      }

      return { previous }
    },
    onError: (_err, _newData, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          queryKeys.notificationPreferences,
          context.previous
        )
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.notificationPreferences,
      })
    },
  })
}

// ============================================================================
// Appearance Settings Hooks
// ============================================================================

export interface AppearanceSettings {
  theme: 'light' | 'dark' | 'system'
  language: string
  dateFormat: string
  timeFormat: '12h' | '24h'
}

export function useAppearanceSettings() {
  return useQuery({
    queryKey: queryKeys.appearanceSettings,
    queryFn: () =>
      fetchApi<AppearanceSettings>('/api/v2/settings/appearance'),
  })
}

export function useUpdateAppearanceSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<AppearanceSettings>) =>
      fetchApi<AppearanceSettings>('/api/v2/settings/appearance', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.appearanceSettings,
      })

      const previous = queryClient.getQueryData<AppearanceSettings>(
        queryKeys.appearanceSettings
      )

      if (previous) {
        queryClient.setQueryData<AppearanceSettings>(
          queryKeys.appearanceSettings,
          { ...previous, ...newData }
        )
      }

      return { previous }
    },
    onError: (_err, _newData, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          queryKeys.appearanceSettings,
          context.previous
        )
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.appearanceSettings,
      })
    },
  })
}

// ============================================================================
// Onboarding Hooks
// ============================================================================

export interface OnboardingStatus {
  completed: boolean
  skipped: boolean
  currentStep: string
  completedSteps: string[]
  totalSteps: number
  progress: number
}

export function useOnboardingStatus() {
  return useQuery({
    queryKey: queryKeys.onboardingStatus,
    queryFn: () =>
      fetchApi<OnboardingStatus>('/api/v2/settings/onboarding/status'),
  })
}

export function useCompleteOnboardingStep() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { stepId: string; data?: Record<string, unknown> }) =>
      fetchApi<OnboardingStatus>('/api/v2/settings/onboarding/complete-step', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.onboardingStatus })
    },
  })
}

export function useSkipOnboarding() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      fetchApi<{ skipped: boolean }>('/api/v2/settings/onboarding/skip', {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.onboardingStatus })
    },
  })
}

// ============================================================================
// Notifications Hooks
// ============================================================================

export interface Notification {
  id: string
  type: string
  title: string
  body: string
  priority: 'low' | 'normal' | 'high' | 'urgent'
  actionUrl?: string
  actionLabel?: string
  readAt?: string
  createdAt: string
}

export interface NotificationsResponse {
  items: Notification[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export function useNotifications(page: number = 1, limit: number = 10) {
  return useQuery({
    queryKey: queryKeys.notifications(page),
    queryFn: () =>
      fetchApi<NotificationsResponse>(
        `/api/v2/notifications?page=${page}&limit=${limit}`
      ),
  })
}

export function useUnreadNotificationsCount() {
  return useQuery({
    queryKey: queryKeys.unreadCount,
    queryFn: () =>
      fetchApi<{ count: number }>('/api/v2/notifications/unread-count'),
    refetchInterval: 30000, // Refetch every 30 seconds
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (notificationId: string) =>
      fetchApi<void>(`/api/v2/notifications/${notificationId}/read`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      fetchApi<void>('/api/v2/notifications', {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useDeleteNotification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (notificationId: string) =>
      fetchApi<void>(`/api/v2/notifications/${notificationId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

// ============================================================================
// Sessions Hooks
// ============================================================================

export interface Session {
  id: string
  ipAddress: string
  userAgent: string
  city?: string
  country?: string
  lastActivityAt: string
  createdAt: string
  isCurrent: boolean
}

export function useSessions() {
  return useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => fetchApi<{ sessions: Session[] }>('/api/v2/auth/sessions'),
  })
}

export function useRevokeSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sessionId: string) =>
      fetchApi<void>(`/api/v2/auth/sessions/${sessionId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions })
    },
  })
}

export function useRevokeAllOtherSessions() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      fetchApi<void>('/api/v2/auth/sessions', {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions })
    },
  })
}

// Re-export all domain-specific hooks from the hooks directory
// This allows importing from '@/lib/react-query/hooks' to access all hooks
export * from './hooks/index'
