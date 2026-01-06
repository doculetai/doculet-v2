'use client'

/**
 * Universities Query Hooks
 *
 * React Query hooks for searching and fetching university data from IPEDS
 */

import { useQuery } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface UniversitySearchFilters {
  state?: string
  sector?: 'public' | 'private-nonprofit' | 'private-forprofit'
  level?: '4-year' | '2-year' | 'less-than-2-year'
}

export interface UniversitySearchResult {
  unitid: string
  name: string
  city: string
  state: string
  sector: string
  level: string
  enrollmentTotal?: number
  tuitionOutStateCents?: number
  website?: string
  relevance?: number
}

export interface UniversityListResponse {
  items: UniversitySearchResult[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface UniversityDetail {
  institution: {
    unitid: string
    name: string
    city: string
    state: string
    website?: string
    sector: string
    level: string
    enrollmentTotal?: number
    tuitionOutStateCents?: number
    [key: string]: unknown
  }
  programs: Array<{
    cipCode: string
    cipTitle: string
    awardLevel: string
    [key: string]: unknown
  }>
  tuition?: {
    tuitionInStateCents?: number
    tuitionOutStateCents?: number
    [key: string]: unknown
  }
}

// ============================================================================
// Query Keys
// ============================================================================

export const ipedsUniversityKeys = {
  all: () => ['universities'] as const,
  search: (query?: string, filters?: UniversitySearchFilters) =>
    ['universities', 'search', query, filters] as const,
  detail: (unitid: string, year?: number) =>
    ['universities', 'detail', unitid, year] as const,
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
 * Search universities using IPEDS data
 */
export function useUniversitySearch(
  query: string,
  filters?: UniversitySearchFilters,
  page: number = 1,
  limit: number = 50
) {
  const params = new URLSearchParams()
  params.set('q', query)
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.state) params.set('state', filters.state)
  if (filters?.sector) params.set('sector', filters.sector)
  if (filters?.level) params.set('level', filters.level)

  return useQuery({
    queryKey: ipedsUniversityKeys.search(query, filters),
    queryFn: () =>
      fetchApi<UniversityListResponse>(
        `/api/v2/universities/search?${params.toString()}`
      ),
    enabled: query.length >= 2, // Only search if query is at least 2 characters
    placeholderData: {
      items: [],
      total: 0,
      page: 1,
      limit: 50,
      hasMore: false,
    },
  })
}

/**
 * Get university details by IPEDS UNITID
 */
export function useUniversityDetail(unitid: string, year?: number) {
  const params = new URLSearchParams()
  if (year) params.set('year', String(year))

  return useQuery({
    queryKey: ipedsUniversityKeys.detail(unitid, year),
    queryFn: () =>
      fetchApi<UniversityDetail>(
        `/api/v2/universities/${unitid}?${params.toString()}`
      ),
    enabled: !!unitid,
  })
}
