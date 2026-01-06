'use client'

/**
 * Admin Analytics Hooks
 *
 * React Query hooks for admin analytics and reporting.
 */

import { useQuery } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface AdminAnalyticsFilters {
  dateRange?: '7d' | '30d' | '90d' | '12m' | 'custom'
  startDate?: string
  endDate?: string
}

export interface AdminAnalytics {
  // Overview stats
  totalVerifications: number
  activeUsers: number
  documentsProcessed: number
  totalRevenue: number

  // Key metrics
  conversionRate: number
  avgVerificationTime: number
  userRetention: number
  revenuePerUser: number

  // Breakdowns
  documentTypeBreakdown: Array<{
    type: string
    count: number
    percentage: number
  }>
  topUniversities: Array<{
    name: string
    verifications: number
    revenue: number
  }>
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminAnalyticsKeys = {
  all: ['admin', 'analytics'] as const,
  overview: (filters?: AdminAnalyticsFilters) =>
    [...adminAnalyticsKeys.all, 'overview', filters] as const,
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
 * Fetch admin analytics (admin only)
 */
export function useAdminAnalytics(filters?: AdminAnalyticsFilters) {
  return useQuery<AdminAnalytics>({
    queryKey: adminAnalyticsKeys.overview(filters),
    queryFn: async () => {
      const params = new URLSearchParams()

      if (filters?.dateRange) params.append('dateRange', filters.dateRange)
      if (filters?.startDate) params.append('startDate', filters.startDate)
      if (filters?.endDate) params.append('endDate', filters.endDate)

      // For now, use stats endpoint and calculate analytics
      // TODO: Create dedicated analytics endpoint
      const stats = await fetchApi<{
        users: { total: number; activeToday: number }
        documents: { total: number; verified: number }
        verifications: { total: number; completed: number }
      }>('/api/v2/admin/stats')

      // Calculate derived metrics
      const totalVerifications = stats.verifications.total
      const activeUsers = stats.users.activeToday
      const documentsProcessed = stats.documents.total
      const totalRevenue = 0 // TODO: Calculate from transactions

      return {
        totalVerifications,
        activeUsers,
        documentsProcessed,
        totalRevenue,
        conversionRate: documentsProcessed > 0 ? (totalVerifications / documentsProcessed) * 100 : 0,
        avgVerificationTime: 2.4, // TODO: Calculate from actual data
        userRetention: 89.2, // TODO: Calculate from actual data
        revenuePerUser: activeUsers > 0 ? totalRevenue / activeUsers : 0,
        documentTypeBreakdown: [], // TODO: Get from API
        topUniversities: [], // TODO: Get from API
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

