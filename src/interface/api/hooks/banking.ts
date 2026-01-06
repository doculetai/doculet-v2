'use client'

/**
 * Banking API Hooks
 *
 * React Query hooks for bank account operations via Mono.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type {
  BankAccountDTO,
  BankAccountSummaryDTO,
  BankStatementDTO,
} from '@/application/dto'

// Re-export for convenience
export type { BankAccountDTO, BankAccountSummaryDTO, BankStatementDTO }
export type BankAccount = BankAccountSummaryDTO

// ============================================================================
// Request/Response Types (API-specific)
// ============================================================================

export type BankAccountStatusType = 'active' | 'pending_auth' | 'needs_reauth' | 'disconnected'

export interface BankAccountFilters {
  status?: BankAccountStatusType
  bankName?: string
}

export interface BankAccountListResponse {
  items: BankAccountSummaryDTO[]
  total: number
}

export interface StatementListResponse {
  items: BankStatementDTO[]
  total: number
  page: number
  limit: number
}

export interface BankingStatisticsResponse {
  totalAccounts: number
  activeAccounts: number
  totalBalance: number
  averageBalance: number
  lastSyncTime?: string
}

export interface MonoExchangeResponse {
  accountId: string
  account: BankAccountDTO
}

// ============================================================================
// Query Keys
// ============================================================================

export const bankingKeys = {
  all: () => ['banking'] as const,
  list: (filters?: BankAccountFilters) => ['banking', 'list', filters] as const,
  detail: (id: string) => ['banking', 'detail', id] as const,
  active: () => ['banking', 'active'] as const,
  statements: {
    all: (accountId: string) => ['banking', accountId, 'statements'] as const,
    list: (accountId: string) =>
      ['banking', accountId, 'statements', 'list'] as const,
  },
  statistics: () => ['banking', 'statistics'] as const,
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
 * Fetch list of linked bank accounts
 */
export function useBankAccounts(filters?: BankAccountFilters) {
  const params = new URLSearchParams()
  if (filters?.status) params.set('status', filters.status)
  if (filters?.bankName) params.set('bankName', filters.bankName)

  const query = params.toString()
  const url = query ? `/api/v2/banking?${query}` : '/api/v2/banking'

  return useQuery({
    queryKey: bankingKeys.list(filters),
    queryFn: () => fetchApi<BankAccountListResponse>(url),
  })
}

/**
 * Fetch a single bank account by ID
 */
export function useBankAccount(accountId: string) {
  return useQuery({
    queryKey: bankingKeys.detail(accountId),
    queryFn: () => fetchApi<BankAccountDTO>(`/api/v2/banking/${accountId}`),
    enabled: !!accountId,
  })
}

/**
 * Check if user has any active bank accounts
 */
export function useHasActiveBankAccount() {
  return useQuery({
    queryKey: bankingKeys.active(),
    queryFn: () =>
      fetchApi<{ hasActiveAccount: boolean; count: number }>(
        '/api/v2/banking/active'
      ),
  })
}

/**
 * Fetch bank statements for an account
 */
export function useBankStatements(
  accountId: string,
  page: number = 1,
  limit: number = 10
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  return useQuery({
    queryKey: bankingKeys.statements.list(accountId),
    queryFn: () =>
      fetchApi<StatementListResponse>(
        `/api/v2/banking/${accountId}/statements?${params.toString()}`
      ),
    enabled: !!accountId,
  })
}

/**
 * Fetch banking statistics
 */
export function useBankingStatistics() {
  return useQuery({
    queryKey: bankingKeys.statistics(),
    queryFn: () => fetchApi<BankingStatisticsResponse>('/api/v2/banking/statistics'),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Link a new bank account (start Mono connect flow)
 */
export function useLinkBankAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { monoCode: string }) =>
      fetchApi<MonoExchangeResponse>('/api/v2/banking/exchange', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bankingKeys.all() })
    },
  })
}

/**
 * Sync bank account balance
 */
export function useSyncBankBalance() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (accountId: string) =>
      fetchApi<{ balance: number; syncedAt: string }>(
        `/api/v2/banking/${accountId}/balance`,
        { method: 'POST' }
      ),
    onSuccess: (_data, accountId) => {
      queryClient.invalidateQueries({ queryKey: bankingKeys.detail(accountId) })
      queryClient.invalidateQueries({ queryKey: bankingKeys.all() })
    },
  })
}

/**
 * Fetch/store bank statements
 */
export function useFetchStatements() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      accountId: string
      period?: { from: string; to: string }
    }) =>
      fetchApi<BankStatementDTO>(`/api/v2/banking/${data.accountId}/statements`, {
        method: 'POST',
        body: JSON.stringify({ period: data.period }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: bankingKeys.statements.all(variables.accountId),
      })
    },
  })
}

/**
 * Reauthorize a bank account (when auth expires)
 */
export function useReauthorizeBankAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (accountId: string) =>
      fetchApi<{ reauthUrl: string }>(
        `/api/v2/banking/${accountId}/reauthorize`,
        { method: 'POST' }
      ),
    onSuccess: (_data, accountId) => {
      queryClient.invalidateQueries({ queryKey: bankingKeys.detail(accountId) })
    },
  })
}

/**
 * Disconnect a bank account
 */
export function useDisconnectBankAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (accountId: string) =>
      fetchApi<void>(`/api/v2/banking/${accountId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bankingKeys.all() })
    },
  })
}
