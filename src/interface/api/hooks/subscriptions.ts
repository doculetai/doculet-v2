'use client'

/**
 * Subscription API Hooks
 *
 * React Query hooks for subscription management operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs
import type {
  SubscriptionDTO,
  SubscriptionStatsDTO,
  AvailablePlanDTO,
} from '@/application/payment/dto/subscription-dto'
import type { SubscriptionPlanType, BillingCycleType } from '@/domain/payment'

// ============================================================================
// Request/Response Types
// ============================================================================

export interface CreateSubscriptionRequest {
  planType: SubscriptionPlanType
  billingCycle: BillingCycleType
  autoRenew?: boolean
}

export interface CancelSubscriptionRequest {
  reason?: string
  cancelImmediately?: boolean
}

export interface PauseSubscriptionRequest {
  reason?: string
}

export interface UpgradeSubscriptionRequest {
  newPlanType: SubscriptionPlanType
}

// ============================================================================
// Query Keys
// ============================================================================

export const subscriptionKeys = {
  all: () => ['subscriptions'] as const,
  current: () => [...subscriptionKeys.all(), 'current'] as const,
  detail: (id: string) => [...subscriptionKeys.all(), 'detail', id] as const,
  plans: () => [...subscriptionKeys.all(), 'plans'] as const,
  stats: () => [...subscriptionKeys.all(), 'stats'] as const,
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
 * Get current user's subscription
 */
export function useSubscription() {
  return useQuery({
    queryKey: subscriptionKeys.current(),
    queryFn: () => fetchApi<SubscriptionDTO | null>('/api/v2/subscriptions'),
    staleTime: 30 * 1000, // 30 seconds
  })
}

/**
 * Get subscription by ID
 */
export function useSubscriptionById(id: string) {
  return useQuery({
    queryKey: subscriptionKeys.detail(id),
    queryFn: () => fetchApi<SubscriptionDTO>(`/api/v2/subscriptions/${id}`),
    enabled: !!id,
    staleTime: 30 * 1000,
  })
}

/**
 * Get available subscription plans
 */
export function useSubscriptionPlans() {
  return useQuery({
    queryKey: subscriptionKeys.plans(),
    queryFn: () => fetchApi<AvailablePlanDTO[]>('/api/v2/subscriptions/plans'),
    staleTime: 5 * 60 * 1000, // 5 minutes - plans rarely change
  })
}

/**
 * Get subscription statistics (admin only)
 */
export function useSubscriptionStats() {
  return useQuery({
    queryKey: subscriptionKeys.stats(),
    queryFn: () => fetchApi<SubscriptionStatsDTO>('/api/v2/subscriptions/stats'),
    staleTime: 60 * 1000, // 1 minute
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new subscription
 */
export function useCreateSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateSubscriptionRequest) =>
      fetchApi<{ subscriptionId: string }>('/api/v2/subscriptions', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subscriptionKeys.all() })
    },
    onError: (error) => {
      console.error('Create subscription failed:', error)
    },
  })
}

/**
 * Cancel a subscription
 */
export function useCancelSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...data }: CancelSubscriptionRequest & { id: string }) =>
      fetchApi<{ message: string }>(`/api/v2/subscriptions/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subscriptionKeys.all() })
    },
    onError: (error) => {
      console.error('Cancel subscription failed:', error)
    },
  })
}

/**
 * Pause a subscription
 */
export function usePauseSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...data }: PauseSubscriptionRequest & { id: string }) =>
      fetchApi<{ message: string }>(`/api/v2/subscriptions/${id}/pause`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subscriptionKeys.all() })
    },
    onError: (error) => {
      console.error('Pause subscription failed:', error)
    },
  })
}

/**
 * Resume a paused subscription
 */
export function useResumeSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<{ message: string }>(`/api/v2/subscriptions/${id}/resume`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subscriptionKeys.all() })
    },
    onError: (error) => {
      console.error('Resume subscription failed:', error)
    },
  })
}

/**
 * Upgrade a subscription to a new plan
 */
export function useUpgradeSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...data }: UpgradeSubscriptionRequest & { id: string }) =>
      fetchApi<{ message: string }>(`/api/v2/subscriptions/${id}/upgrade`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subscriptionKeys.all() })
    },
    onError: (error) => {
      console.error('Upgrade subscription failed:', error)
    },
  })
}

/**
 * Renew a subscription
 */
export function useRenewSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<{ message: string }>(`/api/v2/subscriptions/${id}/renew`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subscriptionKeys.all() })
    },
    onError: (error) => {
      console.error('Renew subscription failed:', error)
    },
  })
}

/**
 * Toggle auto-renewal for a subscription
 */
export function useToggleAutoRenew() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, autoRenew }: { id: string; autoRenew: boolean }) =>
      fetchApi<{ message: string }>(`/api/v2/subscriptions/${id}/auto-renew`, {
        method: 'PATCH',
        body: JSON.stringify({ autoRenew }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subscriptionKeys.all() })
    },
    onError: (error) => {
      console.error('Toggle auto-renew failed:', error)
    },
  })
}
