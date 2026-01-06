'use client'

/**
 * Payment Preferences React Query Hooks
 *
 * Hooks for managing user payment preferences.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type { PaymentPreferencesDTO } from '@/application/dto'

// ============================================================================
// Query Keys
// ============================================================================

export const paymentPreferencesKeys = {
  all: () => ['payment-preferences'] as const,
  detail: () => ['payment-preferences', 'detail'] as const,
} as const

// ============================================================================
// Fetch Helper
// ============================================================================

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || `HTTP ${response.status}`)
  }

  const data = await response.json()
  return data.data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch user's payment preferences
 */
export function usePaymentPreferences() {
  return useQuery({
    queryKey: paymentPreferencesKeys.detail(),
    queryFn: () => fetchApi<PaymentPreferencesDTO>('/api/v2/settings/payment-preferences'),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Update payment preferences
 */
export function useUpdatePaymentPreferences() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (preferences: Partial<PaymentPreferencesDTO>) =>
      fetchApi<PaymentPreferencesDTO>('/api/v2/settings/payment-preferences', {
        method: 'PUT',
        body: JSON.stringify(preferences),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentPreferencesKeys.all() })
    },
  })
}
