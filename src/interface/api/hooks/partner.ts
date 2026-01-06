'use client'

/**
 * Partner API Hooks
 *
 * React Query hooks for partner-specific operations:
 * - Webhook management
 * - Team management
 * - Sandbox testing
 * - Dashboard stats
 * - Analytics
 * - API keys with scopes and rate limits
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { ApiKeyScope } from '@/domain/partner/value-objects'

// ============================================================================
// Types
// ============================================================================

export interface WebhookConfig {
  id: string
  name?: string
  url: string
  events: string[]
  status: 'active' | 'inactive' | 'failed'
  secret?: string
  createdAt: string
  updatedAt: string
  lastTriggeredAt?: string
  successCount: number
  failureCount: number
}

export interface WebhookListResponse {
  webhooks: WebhookConfig[]
  total: number
}

export interface CreateWebhookData {
  name?: string
  url: string
  events: string[]
  secret?: string
}

export interface UpdateWebhookData {
  url?: string
  events?: string[]
  status?: 'active' | 'inactive'
}

export interface WebhookDelivery {
  id: string
  eventType: string
  payload: Record<string, unknown>
  responseStatus: number | null
  responseBody: string | null
  deliveredAt: string
  success: boolean
  latencyMs: number | null
  errorMessage: string | null
  retryCount: number
}

export interface WebhookDeliveriesResponse {
  deliveries: WebhookDelivery[]
  total: number
  limit: number
  offset: number
}

export interface TestWebhookResponse {
  success: boolean
  status: number | null
  responseTime: number
  body: string | null
  error: string | null
}

// ============================================================================
// Team Types
// ============================================================================

export type TeamRole = 'admin' | 'developer' | 'viewer'
export type TeamMemberStatus = 'active' | 'pending' | 'inactive'

export interface TeamMember {
  id: string
  email: string
  name?: string
  role: TeamRole
  status: TeamMemberStatus
  joinedAt: string
  lastActiveAt?: string
}

export interface TeamInvitation {
  id: string
  email: string
  role: TeamRole
  invitedAt: string
  expiresAt: string
}

export interface TeamListResponse {
  members: TeamMember[]
  invitations: TeamInvitation[]
}

export interface InviteMemberData {
  email: string
  role: TeamRole
}

// ============================================================================
// Sandbox Types
// ============================================================================

export interface SandboxTestRequest {
  endpoint: string
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  headers?: Record<string, string>
  body?: unknown
}

export interface SandboxTestResponse {
  status: number
  headers: Record<string, string>
  body: unknown
  responseTime: number
  timestamp: string
}

// ============================================================================
// Dashboard Types
// ============================================================================

export interface PartnerDashboardStats {
  totalRequests: number
  successRate: number
  averageLatency: number
  activeKeys: number
  activeWebhooks: number
  recentActivity: PartnerActivity[]
}

export interface PartnerActivity {
  id: string
  type: 'api' | 'webhook' | 'key'
  title: string
  description: string
  timestamp: string
  status: 'success' | 'error'
}

// ============================================================================
// Analytics Types
// ============================================================================

export interface PartnerAnalytics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageLatency: number
  p95Latency: number
  p99Latency: number
  requestsByEndpoint: EndpointUsage[]
  requestsOverTime: TimeSeriesData[]
}

export interface EndpointUsage {
  endpoint: string
  count: number
  success: number
}

export interface TimeSeriesData {
  date: string
  requests: number
  successful: number
  failed: number
}

// ============================================================================
// API Key Types
// ============================================================================

export interface PartnerApiKey {
  id: string
  name: string
  keyPrefix: string
  maskedKey: string
  environment: 'production' | 'sandbox'
  status: 'active' | 'revoked' | 'expired'
  scopes: ApiKeyScope[]
  rateLimitPerMinute: number
  createdAt: string
  lastUsedAt?: string
  expiresAt?: string
  requestCount: number
  isExpiringSoon: boolean
}

export interface PartnerApiKeyListResponse {
  keys: PartnerApiKey[]
  total: number
}

export interface CreatePartnerApiKeyData {
  name: string
  environment: 'production' | 'sandbox'
  scopes?: ApiKeyScope[]
  rateLimitPerMinute?: number
  expiresAt?: string | null
}

export interface CreatePartnerApiKeyResponse {
  key: PartnerApiKey
  secretKey: string // Only returned once at creation
}

// ============================================================================
// Query Keys
// ============================================================================

export const partnerKeys = {
  all: ['partner'] as const,
  dashboard: () => [...partnerKeys.all, 'dashboard'] as const,
  analytics: (timeRange?: string) => [...partnerKeys.all, 'analytics', timeRange] as const,
  webhooks: () => [...partnerKeys.all, 'webhooks'] as const,
  webhook: (id: string) => [...partnerKeys.webhooks(), 'detail', id] as const,
  webhookDeliveries: (id: string) => [...partnerKeys.webhook(id), 'deliveries'] as const,
  apiKeys: () => [...partnerKeys.all, 'api-keys'] as const,
  apiKey: (id: string) => [...partnerKeys.apiKeys(), 'detail', id] as const,
  team: () => [...partnerKeys.all, 'team'] as const,
  teamList: () => [...partnerKeys.team(), 'list'] as const,
  teamMember: (id: string) => [...partnerKeys.team(), 'member', id] as const,
  sandbox: () => [...partnerKeys.all, 'sandbox'] as const,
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
 * Fetch partner dashboard stats
 */
export function usePartnerDashboard() {
  return useQuery<PartnerDashboardStats>({
    queryKey: partnerKeys.dashboard(),
    queryFn: () => fetchApi<PartnerDashboardStats>('/api/v2/partner/dashboard'),
  })
}

/**
 * Fetch partner analytics
 */
export function usePartnerAnalytics(timeRange: '7d' | '30d' | '90d' | '1y' = '30d') {
  return useQuery<PartnerAnalytics>({
    queryKey: partnerKeys.analytics(timeRange),
    queryFn: () => fetchApi<PartnerAnalytics>(`/api/v2/partner/analytics?timeRange=${timeRange}`),
  })
}

/**
 * Fetch list of webhooks
 */
export function useWebhooks() {
  return useQuery<WebhookListResponse>({
    queryKey: partnerKeys.webhooks(),
    queryFn: () => fetchApi<WebhookListResponse>('/api/v2/partner/webhooks'),
  })
}

/**
 * Fetch a single webhook
 */
export function useWebhook(webhookId: string) {
  return useQuery<WebhookConfig>({
    queryKey: partnerKeys.webhook(webhookId),
    queryFn: () => fetchApi<WebhookConfig>(`/api/v2/partner/webhooks/${webhookId}`),
    enabled: !!webhookId,
  })
}

/**
 * Fetch webhook delivery logs
 */
export function useWebhookDeliveries(
  webhookId: string,
  options?: {
    limit?: number
    offset?: number
    success?: boolean
    eventType?: string
  }
) {
  const params = new URLSearchParams()
  if (options?.limit) params.set('limit', options.limit.toString())
  if (options?.offset) params.set('offset', options.offset.toString())
  if (options?.success !== undefined) params.set('success', options.success.toString())
  if (options?.eventType) params.set('event_type', options.eventType)

  const queryString = params.toString()
  const url = `/api/v2/partner/webhooks/${webhookId}/deliveries${queryString ? `?${queryString}` : ''}`

  return useQuery<WebhookDeliveriesResponse>({
    queryKey: [...partnerKeys.webhookDeliveries(webhookId), options],
    queryFn: () => fetchApi<WebhookDeliveriesResponse>(url),
    enabled: !!webhookId,
  })
}

/**
 * Fetch partner API keys
 */
export function usePartnerApiKeys() {
  return useQuery<PartnerApiKeyListResponse>({
    queryKey: partnerKeys.apiKeys(),
    queryFn: () => fetchApi<PartnerApiKeyListResponse>('/api/v2/partner/api-keys'),
  })
}

/**
 * Fetch a single API key
 */
export function usePartnerApiKey(keyId: string) {
  return useQuery<PartnerApiKey>({
    queryKey: partnerKeys.apiKey(keyId),
    queryFn: () => fetchApi<PartnerApiKey>(`/api/v2/partner/api-keys/${keyId}`),
    enabled: !!keyId,
  })
}

/**
 * Fetch team members and invitations
 */
export function usePartnerTeamMembers() {
  return useQuery<TeamListResponse>({
    queryKey: partnerKeys.teamList(),
    queryFn: () => fetchApi<TeamListResponse>('/api/v2/partner/team'),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new webhook
 */
export function useCreateWebhook() {
  const queryClient = useQueryClient()

  return useMutation<WebhookConfig, Error, CreateWebhookData>({
    mutationFn: (data) =>
      fetchApi<WebhookConfig>('/api/v2/partner/webhooks', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.webhooks() })
      queryClient.invalidateQueries({ queryKey: partnerKeys.dashboard() })
    },
  })
}

/**
 * Update a webhook
 */
export function useUpdateWebhook() {
  const queryClient = useQueryClient()

  return useMutation<WebhookConfig, Error, { id: string; data: UpdateWebhookData }>({
    mutationFn: ({ id, data }) =>
      fetchApi<WebhookConfig>(`/api/v2/partner/webhooks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.webhooks() })
      queryClient.invalidateQueries({ queryKey: partnerKeys.webhook(variables.id) })
    },
  })
}

/**
 * Delete a webhook
 */
export function useDeleteWebhook() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (id) =>
      fetchApi<void>(`/api/v2/partner/webhooks/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.webhooks() })
      queryClient.invalidateQueries({ queryKey: partnerKeys.dashboard() })
    },
  })
}

/**
 * Test a webhook
 */
export function useTestWebhook() {
  const queryClient = useQueryClient()

  return useMutation<TestWebhookResponse, Error, string>({
    mutationFn: (webhookId) =>
      fetchApi<TestWebhookResponse>(`/api/v2/partner/webhooks/${webhookId}/test`, {
        method: 'POST',
      }),
    onSuccess: (_, webhookId) => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.webhookDeliveries(webhookId) })
      queryClient.invalidateQueries({ queryKey: partnerKeys.webhook(webhookId) })
    },
  })
}

/**
 * Create a new API key
 */
export function useCreatePartnerApiKey() {
  const queryClient = useQueryClient()

  return useMutation<CreatePartnerApiKeyResponse, Error, CreatePartnerApiKeyData>({
    mutationFn: (data) =>
      fetchApi<CreatePartnerApiKeyResponse>('/api/v2/partner/api-keys', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.apiKeys() })
      queryClient.invalidateQueries({ queryKey: partnerKeys.dashboard() })
    },
  })
}

/**
 * Revoke an API key
 */
export function useRevokePartnerApiKey() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (keyId) =>
      fetchApi<void>(`/api/v2/partner/api-keys/${keyId}/revoke`, {
        method: 'POST',
      }),
    onSuccess: (_, keyId) => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.apiKey(keyId) })
      queryClient.invalidateQueries({ queryKey: partnerKeys.apiKeys() })
      queryClient.invalidateQueries({ queryKey: partnerKeys.dashboard() })
    },
  })
}

/**
 * Delete an API key
 */
export function useDeletePartnerApiKey() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (keyId) =>
      fetchApi<void>(`/api/v2/partner/api-keys/${keyId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.apiKeys() })
      queryClient.invalidateQueries({ queryKey: partnerKeys.dashboard() })
    },
  })
}

/**
 * Invite a new team member
 */
export function usePartnerInviteMember() {
  const queryClient = useQueryClient()

  return useMutation<TeamInvitation, Error, InviteMemberData>({
    mutationFn: (data) =>
      fetchApi<TeamInvitation>('/api/v2/partner/team/invite', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.teamList() })
    },
  })
}

/**
 * Remove a team member
 */
export function usePartnerRemoveMember() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (memberId) =>
      fetchApi<void>(`/api/v2/partner/team/${memberId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerKeys.teamList() })
    },
  })
}

/**
 * Test an API endpoint in sandbox mode
 */
export function useSandboxTest() {
  return useMutation<SandboxTestResponse, Error, SandboxTestRequest>({
    mutationFn: (request) =>
      fetchApi<SandboxTestResponse>('/api/v2/partner/sandbox/test', {
        method: 'POST',
        body: JSON.stringify(request),
      }),
  })
}
