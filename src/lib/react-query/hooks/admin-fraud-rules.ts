'use client'

/**
 * Admin Fraud Rules Hooks
 *
 * React Query hooks for managing fraud detection rules.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface FraudRule {
  ruleName: string
  enabled: boolean
  weight: number
  thresholds: Record<string, unknown>
  description?: string
  category?: string
  updatedAt: string
  createdAt?: string
}

export interface CreateFraudRuleData {
  ruleName: string
  enabled: boolean
  weight: number
  thresholds: Record<string, unknown>
  description?: string
  category?: string
}

export interface UpdateFraudRuleData {
  enabled?: boolean
  weight?: number
  thresholds?: Record<string, unknown>
}

// ============================================================================
// Query Keys
// ============================================================================

export const fraudRulesKeys = {
  all: ['admin', 'fraud', 'rules'] as const,
  list: () => [...fraudRulesKeys.all, 'list'] as const,
  detail: (ruleName: string) => [...fraudRulesKeys.all, 'detail', ruleName] as const,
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
 * Fetch all fraud rules
 */
export function useFraudRules() {
  return useQuery<FraudRule[]>({
    queryKey: fraudRulesKeys.list(),
    queryFn: async () => {
      return fetchApi<FraudRule[]>('/api/v2/admin/fraud/rules')
    },
    staleTime: 30 * 1000, // 30 seconds
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new fraud rule
 */
export function useCreateFraudRule() {
  const queryClient = useQueryClient()

  return useMutation<FraudRule, Error, CreateFraudRuleData>({
    mutationFn: async (data) => {
      return fetchApi<FraudRule>('/api/v2/admin/fraud/rules', {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fraudRulesKeys.all })
    },
  })
}

/**
 * Update an existing fraud rule
 */
export function useUpdateFraudRule() {
  const queryClient = useQueryClient()

  return useMutation<FraudRule, Error, { ruleName: string; data: UpdateFraudRuleData }>({
    mutationFn: async ({ ruleName, data }) => {
      return fetchApi<FraudRule>('/api/v2/admin/fraud/rules', {
        method: 'PATCH',
        body: JSON.stringify({ ruleName, ...data }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fraudRulesKeys.all })
    },
  })
}

/**
 * Delete a fraud rule
 */
export function useDeleteFraudRule() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: async (ruleName) => {
      return fetchApi<void>(`/api/v2/admin/fraud/rules?ruleName=${encodeURIComponent(ruleName)}`, {
        method: 'DELETE',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fraudRulesKeys.all })
    },
  })
}


