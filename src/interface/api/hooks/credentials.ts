'use client'

/**
 * Credential Packet API Hooks
 *
 * React Query hooks for credential packet management.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys } from '@/interface/api/query-keys'

// ============================================================================
// Types (API-specific)
// ============================================================================

export type CredentialPacketStatusType = 'active' | 'expired' | 'revoked' | 'draft'

export interface PacketDocumentDTO {
  id: string
  fileName: string
  type: string
  status: string
  verifiedAt?: string
}

export interface CredentialPacketDTO {
  id: string
  userId: string
  name: string
  description?: string
  documentIds: string[]
  documents: PacketDocumentDTO[]
  shareToken?: string
  shareUrl?: string
  expiresAt?: string
  maxViews?: number
  currentViews: number
  downloads: number
  status: CredentialPacketStatusType
  createdAt: string
  updatedAt: string
}

export interface CredentialPacketFilters {
  status?: CredentialPacketStatusType
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface CredentialPacketListResponse {
  items: CredentialPacketDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface PacketAnalyticsResponse {
  packetId: string
  totalViews: number
  uniqueViewers: number
  totalDownloads: number
  viewsByDate: Array<{ date: string; views: number }>
  viewerLocations: Array<{ country: string; count: number }>
  recentActivity: Array<{
    type: 'view' | 'download'
    timestamp: string
    viewerIp?: string
    location?: string
  }>
}

export interface CreatePacketRequest {
  name: string
  description?: string
  documentIds: string[]
  expiresIn?: number
  maxViews?: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const credentialKeys = {
  all: () => [...studentKeys.all(), 'credentials'] as const,
  list: (filters?: CredentialPacketFilters) => [...credentialKeys.all(), 'list', filters] as const,
  detail: (id: string) => [...credentialKeys.all(), 'detail', id] as const,
  analytics: (id: string) => [...credentialKeys.all(), 'analytics', id] as const,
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
 * Fetch list of credential packets
 */
export function useCredentialPackets(
  filters?: CredentialPacketFilters,
  page: number = 1,
  limit: number = 10
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.search) params.set('search', filters.search)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: credentialKeys.list(filters),
    queryFn: () =>
      fetchApi<CredentialPacketListResponse>(`/api/v2/credentials?${params.toString()}`),
  })
}

/**
 * Fetch a single credential packet by ID
 */
export function useCredentialPacket(packetId: string) {
  return useQuery({
    queryKey: credentialKeys.detail(packetId),
    queryFn: () => fetchApi<CredentialPacketDTO>(`/api/v2/credentials/${packetId}`),
    enabled: !!packetId,
  })
}

/**
 * Fetch packet analytics
 */
export function usePacketAnalytics(packetId: string) {
  return useQuery({
    queryKey: credentialKeys.analytics(packetId),
    queryFn: () => fetchApi<PacketAnalyticsResponse>(`/api/v2/credentials/${packetId}/analytics`),
    enabled: !!packetId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new credential packet
 */
export function useCreateCredentialPacket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreatePacketRequest) =>
      fetchApi<CredentialPacketDTO>('/api/v2/credentials', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: credentialKeys.all() })
    },
  })
}

/**
 * Update a credential packet
 */
export function useUpdateCredentialPacket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { packetId: string; name?: string; description?: string }) =>
      fetchApi<CredentialPacketDTO>(`/api/v2/credentials/${data.packetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: data.name, description: data.description }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: credentialKeys.detail(variables.packetId) })
      queryClient.invalidateQueries({ queryKey: credentialKeys.list() })
    },
  })
}

/**
 * Generate share link for a packet
 */
export function useGeneratePacketShareLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { packetId: string; expiresIn?: number; maxViews?: number }) =>
      fetchApi<{ shareToken: string; shareUrl: string; expiresAt: string }>(
        `/api/v2/credentials/${data.packetId}/share`,
        {
          method: 'POST',
          body: JSON.stringify({ expiresIn: data.expiresIn, maxViews: data.maxViews }),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: credentialKeys.detail(variables.packetId) })
    },
  })
}

/**
 * Revoke packet share link
 */
export function useRevokePacketShareLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (packetId: string) =>
      fetchApi<void>(`/api/v2/credentials/${packetId}/share`, {
        method: 'DELETE',
      }),
    onSuccess: (_data, packetId) => {
      queryClient.invalidateQueries({ queryKey: credentialKeys.detail(packetId) })
      queryClient.invalidateQueries({ queryKey: credentialKeys.list() })
    },
  })
}

/**
 * Update packet expiry
 */
export function useUpdatePacketExpiry() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { packetId: string; expiresAt: string | null }) =>
      fetchApi<CredentialPacketDTO>(`/api/v2/credentials/${data.packetId}/expiry`, {
        method: 'PATCH',
        body: JSON.stringify({ expiresAt: data.expiresAt }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: credentialKeys.detail(variables.packetId) })
      queryClient.invalidateQueries({ queryKey: credentialKeys.list() })
    },
  })
}

/**
 * Delete a credential packet
 */
export function useDeleteCredentialPacket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (packetId: string) =>
      fetchApi<void>(`/api/v2/credentials/${packetId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: credentialKeys.all() })
    },
  })
}
