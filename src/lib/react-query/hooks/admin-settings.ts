/**
 * Admin Settings React Query Hooks
 *
 * Hooks for fetching and updating platform settings.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { PlatformSettingsDTO } from '@/application/platform/dto/platform-settings-dto'
import type { SettingsCategory } from '@/domain/platform/aggregates/platform-settings'

// Query keys
export const adminSettingsKeys = {
  all: ['admin', 'settings'] as const,
  lists: () => [...adminSettingsKeys.all, 'list'] as const,
  list: () => [...adminSettingsKeys.lists()] as const,
  details: () => [...adminSettingsKeys.all, 'detail'] as const,
  detail: (category?: SettingsCategory) =>
    [...adminSettingsKeys.details(), category] as const,
}

/**
 * Get all platform settings
 */
export function useAdminSettings() {
  return useQuery<PlatformSettingsDTO>({
    queryKey: adminSettingsKeys.list(),
    queryFn: async () => {
      const response = await fetch('/api/v2/admin/settings')
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to fetch settings')
      }
      return response.json()
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Get platform settings by category
 */
export function useAdminSettingsByCategory(category: SettingsCategory) {
  return useQuery<PlatformSettingsDTO>({
    queryKey: adminSettingsKeys.detail(category),
    queryFn: async () => {
      const response = await fetch(`/api/v2/admin/settings/${category}`)
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to fetch settings')
      }
      return response.json()
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Update platform settings for a category
 */
export function useUpdateAdminSettings() {
  const queryClient = useQueryClient()

  return useMutation<
    PlatformSettingsDTO,
    Error,
    { category: SettingsCategory; settings: unknown }
  >({
    mutationFn: async ({ category, settings }) => {
      const response = await fetch(`/api/v2/admin/settings/${category}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to update settings')
      }

      return response.json()
    },
    onSuccess: (data, variables) => {
      // Invalidate all settings queries
      queryClient.invalidateQueries({ queryKey: adminSettingsKeys.all })
      // Update the specific category cache
      queryClient.setQueryData(
        adminSettingsKeys.detail(variables.category),
        data
      )
    },
  })
}

/**
 * Update all platform settings
 */
export function useUpdateAllAdminSettings() {
  const queryClient = useQueryClient()

  return useMutation<
    PlatformSettingsDTO,
    Error,
    { category: SettingsCategory; settings: unknown }
  >({
    mutationFn: async ({ category, settings }) => {
      const response = await fetch('/api/v2/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ category, settings }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to update settings')
      }

      return response.json()
    },
    onSuccess: () => {
      // Invalidate all settings queries
      queryClient.invalidateQueries({ queryKey: adminSettingsKeys.all })
    },
  })
}

