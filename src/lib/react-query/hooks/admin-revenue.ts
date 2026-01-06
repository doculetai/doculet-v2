'use client'

/**
 * Admin Revenue Hooks
 *
 * React Query hooks for admin revenue analytics.
 */

import { useQuery } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export type TimePeriod = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all-time'
export type RevenueSource = 'subscriptions' | 'credits' | 'verifications' | 'other'

export interface RevenueData {
  total: number
  change: number
  changeType: 'increase' | 'decrease' | 'neutral'
}

export interface RevenueByPeriod {
  daily: RevenueData
  weekly: RevenueData
  monthly: RevenueData
  yearly: RevenueData
  allTime: RevenueData
}

export interface RevenueBySource {
  source: RevenueSource
  amount: number
  percentage: number
  transactions: number
}

export interface TopCustomer {
  id: string
  name: string
  email: string
  type: 'student' | 'sponsor' | 'university'
  totalSpend: number
  transactions: number
  lastTransaction: string
}

export interface RevenueChartData {
  label: string
  value: number
  previousValue?: number
}

export interface RevenueAnalytics {
  byPeriod: RevenueByPeriod
  bySource: RevenueBySource[]
  topCustomers: TopCustomer[]
  chartData: RevenueChartData[]
  growthMetrics: {
    mrr: number
    mrrGrowth: number
    arr: number
    arrGrowth: number
    avgRevenuePerUser: number
    arpuGrowth: number
    ltv: number
    ltvGrowth: number
  }
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminRevenueKeys = {
  all: ['admin', 'revenue'] as const,
  analytics: (period: TimePeriod) => [...adminRevenueKeys.all, 'analytics', period] as const,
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
 * Fetch revenue analytics (admin only)
 */
export function useRevenueAnalytics(period: TimePeriod = 'monthly') {
  return useQuery<RevenueAnalytics>({
    queryKey: adminRevenueKeys.analytics(period),
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('period', period)

      const url = `/api/v2/admin/revenue/analytics?${params.toString()}`
      return fetchApi<RevenueAnalytics>(url)
    },
    staleTime: 60 * 1000, // 1 minute
  })
}

