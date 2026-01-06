'use client'

/**
 * Admin Transaction Management Hooks
 *
 * React Query hooks for admin transaction management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface AdminTransactionFilters {
  type?: string
  status?: string
  userType?: string
  dateFrom?: string
  dateTo?: string
  search?: string
  page?: number
  limit?: number
  sortBy?: 'createdAt' | 'updatedAt' | 'amount'
  sortOrder?: 'asc' | 'desc'
}

export interface AdminTransaction {
  id: string
  reference: string
  type: string
  userId: string
  userName: string
  userEmail: string
  userType: string
  amount: number
  currency: string
  status: string
  description: string
  paymentMethod?: string
  gatewayReference?: string
  createdAt: string
  updatedAt: string
  completedAt?: string
}

export interface AdminTransactionListResponse {
  items: AdminTransaction[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface AdminTransactionStats {
  totalTransactions: number
  totalVolume: number
  successRate: number
  pendingCount: number
  todayVolume: number
  todayCount: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminTransactionKeys = {
  all: ['admin', 'transactions'] as const,
  lists: () => [...adminTransactionKeys.all, 'list'] as const,
  list: (filters?: AdminTransactionFilters) =>
    [...adminTransactionKeys.lists(), filters] as const,
  stats: () => [...adminTransactionKeys.all, 'stats'] as const,
  detail: (id: string) => [...adminTransactionKeys.all, 'detail', id] as const,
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
 * Fetch list of transactions (admin only)
 */
export function useAdminTransactions(filters?: AdminTransactionFilters) {
  return useQuery<AdminTransactionListResponse>({
    queryKey: adminTransactionKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()

      if (filters?.type) params.append('type', filters.type)
      if (filters?.status) params.append('status', filters.status)
      if (filters?.userType) params.append('userType', filters.userType)
      if (filters?.dateFrom) params.append('dateFrom', filters.dateFrom)
      if (filters?.dateTo) params.append('dateTo', filters.dateTo)
      if (filters?.search) params.append('search', filters.search)
      if (filters?.page) params.append('page', filters.page.toString())
      if (filters?.limit) params.append('limit', filters.limit.toString())
      if (filters?.sortBy) params.append('sortBy', filters.sortBy)
      if (filters?.sortOrder) params.append('sortOrder', filters.sortOrder)

      const url = `/api/v2/admin/transactions${params.toString() ? `?${params.toString()}` : ''}`
      return fetchApi<AdminTransactionListResponse>(url)
    },
    staleTime: 30 * 1000, // 30 seconds
  })
}

/**
 * Fetch transaction statistics (admin only)
 */
export function useAdminTransactionStats() {
  return useQuery<AdminTransactionStats>({
    queryKey: adminTransactionKeys.stats(),
    queryFn: async () => {
      // For now, calculate from transactions list
      // TODO: Create dedicated stats endpoint
      const transactions = await fetchApi<AdminTransactionListResponse>('/api/v2/admin/transactions?limit=1000')
      
      const total = transactions.total
      const completed = transactions.items.filter((t) => t.status === 'completed').length
      const pending = transactions.items.filter((t) => t.status === 'pending' || t.status === 'processing').length
      const totalVolume = transactions.items.reduce((sum, t) => sum + (t.amount > 0 ? t.amount : 0), 0)
      
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const todayItems = transactions.items.filter((t) => new Date(t.createdAt) >= today)
      const todayVolume = todayItems.reduce((sum, t) => sum + (t.amount > 0 ? t.amount : 0), 0)

      return {
        totalTransactions: total,
        totalVolume,
        successRate: total > 0 ? (completed / total) * 100 : 0,
        pendingCount: pending,
        todayVolume,
        todayCount: todayItems.length,
      }
    },
    staleTime: 60 * 1000, // 1 minute
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Refund a transaction
 */
export function useRefundTransaction() {
  const queryClient = useQueryClient()

  return useMutation<
    AdminTransaction,
    Error,
    { transactionId: string; reason: string }
  >({
    mutationFn: async ({ transactionId, reason }) => {
      return fetchApi<AdminTransaction>(`/api/v2/admin/transactions/${transactionId}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminTransactionKeys.all })
    },
  })
}

