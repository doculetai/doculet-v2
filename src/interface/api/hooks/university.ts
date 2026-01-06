'use client'

/**
 * University API Hooks
 *
 * React Query hooks for university-specific operations:
 * - Analytics data
 * - API key management
 * - Team member management
 *
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Types - Analytics (API-specific responses)
// ============================================================================

export interface UniversityAnalyticsResponse {
  overview: {
    totalApplications: number
    applicationsChange: number
    verificationsCompleted: number
    verificationsChange: number
    activeStudents: number
    studentsChange: number
    pendingReviews: number
    pendingChange: number
  }
  applicationsByStatus: {
    status: string
    count: number
    percentage: number
  }[]
  applicationsOverTime: {
    date: string
    applications: number
    verifications: number
  }[]
  topPrograms: {
    id: string
    name: string
    code: string
    applications: number
    change: number
  }[]
  demographics: {
    category: string
    segments: { label: string; value: number; percentage: number }[]
  }[]
}

export interface AnalyticsFilters {
  dateRange?: '7d' | '30d' | '90d' | '12m'
  program?: string
  faculty?: string
}

// ============================================================================
// Types - API Keys
// ============================================================================

export type ApiKeyStatusType = 'active' | 'revoked' | 'expired'

export interface ApiKeyDTO {
  id: string
  name: string
  keyPrefix: string
  maskedKey: string
  status: ApiKeyStatusType
  scopes: string[]
  lastUsedAt?: string
  expiresAt?: string
  usageCount: number
  usageLimit?: number
  createdAt: string
  createdBy: string
}

export interface ApiKeyUsageDTO {
  keyId: string
  date: string
  requests: number
  errors: number
  latencyP50: number
  latencyP99: number
}

export interface CreateApiKeyRequest {
  name: string
  scopes: string[]
  expiresIn?: number
  usageLimit?: number
}

export interface CreateApiKeyResponse {
  key: ApiKeyDTO
  secretKey: string
}

export interface ApiKeyListResponse {
  items: ApiKeyDTO[]
  total: number
}

// ============================================================================
// Types - Team Members
// ============================================================================

export type TeamRoleType = 'admin' | 'reviewer' | 'viewer'
export type TeamMemberStatusType = 'active' | 'pending' | 'inactive'

export interface TeamMemberDTO {
  id: string
  userId?: string
  email: string
  name?: string
  avatarUrl?: string
  role: TeamRoleType
  status: TeamMemberStatusType
  invitedAt?: string
  joinedAt?: string
  lastActiveAt?: string
  invitedBy?: string
}

export interface TeamInvitationDTO {
  id: string
  email: string
  role: TeamRoleType
  status: 'pending' | 'accepted' | 'expired' | 'cancelled'
  invitedAt: string
  expiresAt: string
  invitedBy: string
}

export interface InviteMemberRequest {
  email: string
  role: TeamRoleType
  message?: string
}

export interface UpdateMemberRoleRequest {
  memberId: string
  role: TeamRoleType
}

export interface TeamListResponse {
  members: TeamMemberDTO[]
  invitations: TeamInvitationDTO[]
  total: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const universityKeys = {
  all: () => ['university'] as const,
  analytics: (filters?: AnalyticsFilters) =>
    ['university', 'analytics', filters] as const,
  apiKeys: {
    all: () => ['university', 'api-keys'] as const,
    list: () => ['university', 'api-keys', 'list'] as const,
    detail: (id: string) => ['university', 'api-keys', 'detail', id] as const,
    usage: (id: string) => ['university', 'api-keys', 'usage', id] as const,
  },
  team: {
    all: () => ['university', 'team'] as const,
    list: () => ['university', 'team', 'list'] as const,
    member: (id: string) => ['university', 'team', 'member', id] as const,
    invitations: () => ['university', 'team', 'invitations'] as const,
  },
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
// Analytics Hooks
// ============================================================================

/**
 * Fetch university analytics data
 */
export function useUniversityAnalytics(filters?: AnalyticsFilters) {
  const params = new URLSearchParams()
  if (filters?.dateRange) params.set('dateRange', filters.dateRange)
  if (filters?.program) params.set('program', filters.program)
  if (filters?.faculty) params.set('faculty', filters.faculty)

  return useQuery({
    queryKey: universityKeys.analytics(filters),
    queryFn: () =>
      fetchApi<UniversityAnalyticsResponse>(
        `/api/v2/university/analytics?${params.toString()}`
      ),
    staleTime: 5 * 60 * 1000,
  })
}

// ============================================================================
// API Key Hooks
// ============================================================================

/**
 * Fetch list of API keys
 */
export function useApiKeys() {
  return useQuery({
    queryKey: universityKeys.apiKeys.list(),
    queryFn: () => fetchApi<ApiKeyListResponse>('/api/v2/university/api-keys'),
  })
}

/**
 * Fetch a single API key
 */
export function useApiKey(keyId: string) {
  return useQuery({
    queryKey: universityKeys.apiKeys.detail(keyId),
    queryFn: () => fetchApi<ApiKeyDTO>(`/api/v2/university/api-keys/${keyId}`),
    enabled: !!keyId,
  })
}

/**
 * Fetch API key usage statistics
 */
export function useApiKeyUsage(keyId: string, days: number = 30) {
  return useQuery({
    queryKey: universityKeys.apiKeys.usage(keyId),
    queryFn: () =>
      fetchApi<ApiKeyUsageDTO[]>(
        `/api/v2/university/api-keys/${keyId}/usage?days=${days}`
      ),
    enabled: !!keyId,
  })
}

/**
 * Create a new API key
 */
export function useCreateApiKey() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateApiKeyRequest) =>
      fetchApi<CreateApiKeyResponse>('/api/v2/university/api-keys', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.apiKeys.all(),
      })
    },
  })
}

/**
 * Revoke an API key
 */
export function useRevokeApiKey() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (keyId: string) =>
      fetchApi<void>(`/api/v2/university/api-keys/${keyId}/revoke`, {
        method: 'POST',
      }),
    onSuccess: (_data, keyId) => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.apiKeys.detail(keyId),
      })
      queryClient.invalidateQueries({
        queryKey: universityKeys.apiKeys.list(),
      })
    },
  })
}

/**
 * Delete an API key
 */
export function useDeleteApiKey() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (keyId: string) =>
      fetchApi<void>(`/api/v2/university/api-keys/${keyId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.apiKeys.all(),
      })
    },
  })
}

// ============================================================================
// Team Hooks
// ============================================================================

/**
 * Fetch team members and invitations
 */
export function useTeamMembers() {
  return useQuery({
    queryKey: universityKeys.team.list(),
    queryFn: () => fetchApi<TeamListResponse>('/api/v2/university/team'),
  })
}

/**
 * Fetch a single team member
 */
export function useTeamMember(memberId: string) {
  return useQuery({
    queryKey: universityKeys.team.member(memberId),
    queryFn: () =>
      fetchApi<TeamMemberDTO>(`/api/v2/university/team/${memberId}`),
    enabled: !!memberId,
  })
}

/**
 * Invite a new team member
 */
export function useInviteMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: InviteMemberRequest) =>
      fetchApi<TeamInvitationDTO>('/api/v2/university/team/invite', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.team.all(),
      })
    },
  })
}

/**
 * Update a team member's role
 */
export function useUpdateMemberRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateMemberRoleRequest) =>
      fetchApi<TeamMemberDTO>(`/api/v2/university/team/${data.memberId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: data.role }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.team.member(variables.memberId),
      })
      queryClient.invalidateQueries({
        queryKey: universityKeys.team.list(),
      })
    },
  })
}

/**
 * Remove a team member
 */
export function useRemoveMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (memberId: string) =>
      fetchApi<void>(`/api/v2/university/team/${memberId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.team.all(),
      })
    },
  })
}

/**
 * Cancel a pending invitation
 */
export function useCancelInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (invitationId: string) =>
      fetchApi<void>(`/api/v2/university/team/invitations/${invitationId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.team.all(),
      })
    },
  })
}

/**
 * Resend an invitation
 */
export function useResendInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (invitationId: string) =>
      fetchApi<TeamInvitationDTO>(
        `/api/v2/university/team/invitations/${invitationId}/resend`,
        { method: 'POST' }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: universityKeys.team.all(),
      })
    },
  })
}
