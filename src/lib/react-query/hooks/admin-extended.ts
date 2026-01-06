'use client'

/**
 * Admin Extended React Query Hooks
 *
 * Additional hooks for advanced admin features:
 * - Feature Flags Management
 * - SSO Provider Configuration
 * - Support Ticket Administration
 * - AI Agent Management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Query Keys
// ============================================================================

export const adminExtendedKeys = {
  // Feature Flags
  featureFlags: () => ['admin', 'feature-flags'] as const,
  featureFlagsList: (filters?: FeatureFlagFilters) =>
    ['admin', 'feature-flags', 'list', filters] as const,
  featureFlag: (id: string) => ['admin', 'feature-flags', 'detail', id] as const,
  featureFlagStats: () => ['admin', 'feature-flags', 'stats'] as const,

  // SSO Providers
  ssoProviders: () => ['admin', 'sso-providers'] as const,
  ssoProvidersList: (filters?: SSOProviderFilters) =>
    ['admin', 'sso-providers', 'list', filters] as const,
  ssoProvider: (id: string) => ['admin', 'sso-providers', 'detail', id] as const,
  ssoProviderStats: () => ['admin', 'sso-providers', 'stats'] as const,

  // Admin Support
  adminSupport: () => ['admin', 'support'] as const,
  adminTickets: (filters?: AdminTicketFilters) =>
    ['admin', 'support', 'tickets', filters] as const,
  adminTicket: (id: string) => ['admin', 'support', 'ticket', id] as const,
  supportStats: () => ['admin', 'support', 'stats'] as const,
  supportTeam: () => ['admin', 'support', 'team'] as const,

  // AI Agents
  aiAgents: () => ['admin', 'ai-agents'] as const,
  aiAgentsList: (filters?: AIAgentFilters) =>
    ['admin', 'ai-agents', 'list', filters] as const,
  aiAgent: (id: string) => ['admin', 'ai-agents', 'detail', id] as const,
  aiAgentStats: () => ['admin', 'ai-agents', 'stats'] as const,
  aiAgentMetrics: (id: string) => ['admin', 'ai-agents', 'metrics', id] as const,
}

// ============================================================================
// Feature Flags Types
// ============================================================================

export type Environment = 'development' | 'staging' | 'production'
export type FeatureFlagStatus = 'enabled' | 'disabled' | 'partial'

export interface FeatureFlag {
  id: string
  key: string
  name: string
  description: string
  status: FeatureFlagStatus
  rolloutPercentage: number
  environments: {
    development: boolean
    staging: boolean
    production: boolean
  }
  createdAt: string
  updatedAt: string
  createdBy: string
  tags: string[]
}

export interface FeatureFlagFilters {
  status?: FeatureFlagStatus | 'all'
  environment?: Environment | 'all'
  search?: string
  page?: number
  limit?: number
}

export interface FeatureFlagListResponse {
  items: FeatureFlag[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CreateFeatureFlagData {
  key: string
  name: string
  description: string
  tags?: string[]
}

export interface UpdateFeatureFlagData {
  id: string
  name?: string
  description?: string
  rolloutPercentage?: number
  environments?: {
    development?: boolean
    staging?: boolean
    production?: boolean
  }
  tags?: string[]
}

export interface FeatureFlagStats {
  total: number
  enabled: number
  partial: number
  disabled: number
}

// ============================================================================
// SSO Provider Types
// ============================================================================

export type SSOProviderType = 'saml' | 'oauth2' | 'oidc'
export type SSOProviderStatus = 'active' | 'inactive' | 'pending' | 'error'

export interface AttributeMapping {
  sourceAttribute: string
  targetAttribute: string
  required: boolean
}

export interface SSOProvider {
  id: string
  name: string
  type: SSOProviderType
  status: SSOProviderStatus
  domain: string
  entityId?: string
  metadataUrl?: string
  clientId?: string
  issuer?: string
  loginUrl?: string
  logoutUrl?: string
  usersCount: number
  lastSync: string | null
  createdAt: string
  updatedAt: string
  attributeMappings: AttributeMapping[]
  autoProvision: boolean
  defaultRole: string
}

export interface SSOProviderFilters {
  status?: SSOProviderStatus | 'all'
  type?: SSOProviderType | 'all'
  search?: string
  page?: number
  limit?: number
}

export interface SSOProviderListResponse {
  items: SSOProvider[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CreateSSOProviderData {
  name: string
  type: SSOProviderType
  domain: string
  entityId?: string
  metadataUrl?: string
  clientId?: string
  clientSecret?: string
  issuer?: string
  autoProvision?: boolean
  defaultRole?: string
}

export interface UpdateSSOProviderData {
  id: string
  name?: string
  domain?: string
  autoProvision?: boolean
  defaultRole?: string
  attributeMappings?: AttributeMapping[]
}

export interface SSOProviderStats {
  totalProviders: number
  activeProviders: number
  totalSSOUsers: number
  authenticationsToday: number
}

// ============================================================================
// Admin Support Types
// ============================================================================

export type AdminTicketStatus = 'open' | 'in_progress' | 'waiting_customer' | 'resolved' | 'closed'
export type AdminTicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type AdminTicketCategory = 'general' | 'verification' | 'billing' | 'technical' | 'account' | 'other'

export interface AdminTicketMessage {
  id: string
  content: string
  author: string
  authorRole: 'customer' | 'support'
  createdAt: string
}

export interface AdminSupportTicket {
  id: string
  subject: string
  description: string
  status: AdminTicketStatus
  priority: AdminTicketPriority
  category: AdminTicketCategory
  user: {
    id: string
    name: string
    email: string
    role: string
  }
  assignedTo: string | null
  messages: AdminTicketMessage[]
  createdAt: string
  updatedAt: string
  resolvedAt: string | null
}

export interface AdminTicketFilters {
  status?: AdminTicketStatus | 'all'
  priority?: AdminTicketPriority | 'all'
  category?: AdminTicketCategory | 'all'
  assignedTo?: string
  search?: string
  page?: number
  limit?: number
}

export interface AdminTicketListResponse {
  items: AdminSupportTicket[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface TeamMember {
  id: string
  name: string
  email: string
  activeTickets: number
}

export interface AdminSupportStats {
  openTickets: number
  inProgressTickets: number
  resolvedToday: number
  avgResponseTime: number
}

export interface UpdateTicketData {
  ticketId: string
  status?: AdminTicketStatus
  assignedTo?: string | null
  priority?: AdminTicketPriority
}

export interface ReplyToTicketData {
  ticketId: string
  content: string
}

// ============================================================================
// AI Agent Types
// ============================================================================

export type AIAgentStatus = 'active' | 'paused' | 'error' | 'training' | 'deprecated'
export type AIAgentType = 'document_verification' | 'fraud_detection' | 'ocr' | 'identity_verification' | 'data_extraction'

export interface AIAgentMetrics {
  accuracy: number
  avgProcessingTime: number
  totalProcessed: number
  successRate: number
  lastHourProcessed: number
  errorRate: number
}

export interface AIAgentConfig {
  confidenceThreshold: number
  maxRetries: number
  timeoutMs: number
  batchSize: number
  customPrompt?: string
}

export interface AIAgent {
  id: string
  name: string
  type: AIAgentType
  version: string
  status: AIAgentStatus
  description: string
  model: string
  provider: string
  metrics: AIAgentMetrics
  config: AIAgentConfig
  createdAt: string
  updatedAt: string
  lastActiveAt: string | null
}

export interface AIAgentFilters {
  status?: AIAgentStatus | 'all'
  type?: AIAgentType | 'all'
  search?: string
  page?: number
  limit?: number
}

export interface AIAgentListResponse {
  items: AIAgent[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface UpdateAIAgentConfigData {
  agentId: string
  config: Partial<AIAgentConfig>
}

export interface AIAgentStats {
  activeAgents: number
  totalProcessed: number
  avgAccuracy: number
  avgProcessingTime: number
}

// ============================================================================
// Feature Flags Hooks
// ============================================================================

export function useFeatureFlags(filters?: FeatureFlagFilters) {
  return useQuery({
    queryKey: adminExtendedKeys.featureFlagsList(filters),
    queryFn: async (): Promise<FeatureFlagListResponse> => {
      // TODO: Replace with actual API call
      await new Promise((resolve) => setTimeout(resolve, 500))

      // Return mock data for now
      const items: FeatureFlag[] = [
        {
          id: '1',
          key: 'ai_document_verification',
          name: 'AI Document Verification',
          description: 'Enable AI-powered document verification',
          status: 'enabled',
          rolloutPercentage: 100,
          environments: { development: true, staging: true, production: true },
          createdAt: '2024-06-15T00:00:00Z',
          updatedAt: '2024-11-20T00:00:00Z',
          createdBy: 'admin@doculet.com',
          tags: ['ai', 'verification'],
        },
      ]

      return { items, total: items.length, page: 1, limit: 10, hasMore: false }
    },
  })
}

export function useFeatureFlag(id: string) {
  return useQuery({
    queryKey: adminExtendedKeys.featureFlag(id),
    queryFn: async (): Promise<FeatureFlag | null> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return null
    },
    enabled: !!id,
  })
}

export function useFeatureFlagStats() {
  return useQuery({
    queryKey: adminExtendedKeys.featureFlagStats(),
    queryFn: async (): Promise<FeatureFlagStats> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return { total: 24, enabled: 12, partial: 8, disabled: 4 }
    },
  })
}

export function useCreateFeatureFlag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateFeatureFlagData): Promise<FeatureFlag> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        ...data,
        id: `flag-${Date.now()}`,
        status: 'disabled',
        rolloutPercentage: 0,
        environments: { development: false, staging: false, production: false },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'admin@doculet.com',
        tags: data.tags ?? [],
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.featureFlags() })
    },
  })
}

export function useUpdateFeatureFlag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_data: UpdateFeatureFlagData): Promise<FeatureFlag> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      // Return mock updated flag
      return {} as FeatureFlag
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.featureFlags() })
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.featureFlag(variables.id) })
    },
  })
}

export function useDeleteFeatureFlag() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_id: string): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.featureFlags() })
    },
  })
}

// ============================================================================
// SSO Provider Hooks
// ============================================================================

export function useSSOProviders(filters?: SSOProviderFilters) {
  return useQuery({
    queryKey: adminExtendedKeys.ssoProvidersList(filters),
    queryFn: async (): Promise<SSOProviderListResponse> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return { items: [], total: 0, page: 1, limit: 10, hasMore: false }
    },
  })
}

export function useSSOProvider(id: string) {
  return useQuery({
    queryKey: adminExtendedKeys.ssoProvider(id),
    queryFn: async (): Promise<SSOProvider | null> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return null
    },
    enabled: !!id,
  })
}

export function useSSOProviderStats() {
  return useQuery({
    queryKey: adminExtendedKeys.ssoProviderStats(),
    queryFn: async (): Promise<SSOProviderStats> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        totalProviders: 5,
        activeProviders: 3,
        totalSSOUsers: 11414,
        authenticationsToday: 2847,
      }
    },
  })
}

export function useCreateSSOProvider() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateSSOProviderData): Promise<SSOProvider> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        ...data,
        id: `sso-${Date.now()}`,
        status: 'pending',
        usersCount: 0,
        lastSync: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        attributeMappings: [],
        autoProvision: data.autoProvision ?? true,
        defaultRole: data.defaultRole ?? 'student',
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.ssoProviders() })
    },
  })
}

export function useUpdateSSOProvider() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_data: UpdateSSOProviderData): Promise<SSOProvider> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {} as SSOProvider
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.ssoProviders() })
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.ssoProvider(variables.id) })
    },
  })
}

export function useDeleteSSOProvider() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_id: string): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.ssoProviders() })
    },
  })
}

export function useTestSSOConnection() {
  return useMutation({
    mutationFn: async (_providerId: string): Promise<{ success: boolean; message: string }> => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      return { success: Math.random() > 0.3, message: 'Connection test completed' }
    },
  })
}

// ============================================================================
// Admin Support Hooks
// ============================================================================

export function useAdminTickets(filters?: AdminTicketFilters) {
  return useQuery({
    queryKey: adminExtendedKeys.adminTickets(filters),
    queryFn: async (): Promise<AdminTicketListResponse> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return { items: [], total: 0, page: 1, limit: 10, hasMore: false }
    },
  })
}

export function useAdminTicket(id: string) {
  return useQuery({
    queryKey: adminExtendedKeys.adminTicket(id),
    queryFn: async (): Promise<AdminSupportTicket | null> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return null
    },
    enabled: !!id,
  })
}

export function useAdminSupportStats() {
  return useQuery({
    queryKey: adminExtendedKeys.supportStats(),
    queryFn: async (): Promise<AdminSupportStats> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        openTickets: 12,
        inProgressTickets: 8,
        resolvedToday: 15,
        avgResponseTime: 2.4,
      }
    },
  })
}

export function useSupportTeam() {
  return useQuery({
    queryKey: adminExtendedKeys.supportTeam(),
    queryFn: async (): Promise<TeamMember[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return [
        { id: 't1', name: 'Support Agent 1', email: 'agent1@doculet.com', activeTickets: 5 },
        { id: 't2', name: 'Support Agent 2', email: 'agent2@doculet.com', activeTickets: 3 },
      ]
    },
  })
}

export function useUpdateAdminTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_data: UpdateTicketData): Promise<AdminSupportTicket> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {} as AdminSupportTicket
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.adminSupport() })
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.adminTicket(variables.ticketId) })
    },
  })
}

export function useAdminReplyToTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_data: ReplyToTicketData): Promise<AdminSupportTicket> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {} as AdminSupportTicket
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.adminTicket(variables.ticketId) })
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.adminTickets() })
    },
  })
}

// ============================================================================
// AI Agent Hooks
// ============================================================================

export function useAIAgents(filters?: AIAgentFilters) {
  return useQuery({
    queryKey: adminExtendedKeys.aiAgentsList(filters),
    queryFn: async (): Promise<AIAgentListResponse> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return { items: [], total: 0, page: 1, limit: 10, hasMore: false }
    },
  })
}

export function useAIAgent(id: string) {
  return useQuery({
    queryKey: adminExtendedKeys.aiAgent(id),
    queryFn: async (): Promise<AIAgent | null> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return null
    },
    enabled: !!id,
  })
}

export function useAIAgentStats() {
  return useQuery({
    queryKey: adminExtendedKeys.aiAgentStats(),
    queryFn: async (): Promise<AIAgentStats> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        activeAgents: 4,
        totalProcessed: 1050000,
        avgAccuracy: 97.4,
        avgProcessingTime: 2100,
      }
    },
  })
}

export function useAIAgentMetrics(id: string) {
  return useQuery({
    queryKey: adminExtendedKeys.aiAgentMetrics(id),
    queryFn: async (): Promise<AIAgentMetrics> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        accuracy: 98.5,
        avgProcessingTime: 2340,
        totalProcessed: 145892,
        successRate: 99.2,
        lastHourProcessed: 234,
        errorRate: 0.8,
      }
    },
    enabled: !!id,
  })
}

export function useToggleAIAgentStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_agentId: string): Promise<AIAgent> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {} as AIAgent
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.aiAgents() })
    },
  })
}

export function useUpdateAIAgentConfig() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_data: UpdateAIAgentConfigData): Promise<AIAgent> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {} as AIAgent
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.aiAgents() })
      queryClient.invalidateQueries({ queryKey: adminExtendedKeys.aiAgent(variables.agentId) })
    },
  })
}
