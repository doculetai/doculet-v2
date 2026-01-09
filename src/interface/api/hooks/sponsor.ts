'use client'

/**
 * Sponsor API Hooks
 *
 * React Query hooks for sponsor-specific operations including
 * analytics, shared documents, and transaction history.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type { DocumentSummaryDTO, TransactionSummaryDTO } from '@/application/dto'
import type { AttestationSummaryDTO } from '@/application/sponsorship/dto/attestation-dto'
import type { VerificationSummaryDTO } from '@/application/dto'

// ============================================================================
// Types (API-specific responses)
// ============================================================================

export interface SponsorAnalyticsResponse {
  totalStudentsSponsored: number
  activeStudents: number
  verificationsRequested: number
  verificationsCompleted: number
  totalCreditsAllocated: number
  totalCreditsUsed: number
  averageCreditsPerStudent: number
  monthlySpending: MonthlySpendingData[]
  studentActivity: StudentActivityData[]
}

export interface MonthlySpendingData {
  month: string
  amount: number
  verifications: number
}

export interface StudentActivityData {
  studentId: string
  studentName: string
  lastActivity: string
  documentsVerified: number
  creditsUsed: number
}

export interface SharedDocumentFilters {
  studentId?: string
  documentType?: string
  verificationStatus?: string
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface SharedDocumentListResponse {
  items: (DocumentSummaryDTO & {
    studentId: string
    studentName: string
    studentEmail: string
    sharedAt: string
    expiresAt?: string
  })[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export type SponsorTransactionType = 'credit_purchase' | 'verification_fee' | 'credit_allocation' | 'refund'
export type TransactionStatusType = 'pending' | 'completed' | 'failed' | 'reversed'

export interface SponsorTransactionFilters {
  type?: SponsorTransactionType
  status?: TransactionStatusType
  dateFrom?: string
  dateTo?: string
}

export interface SponsorTransactionListResponse {
  items: TransactionSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface SponsorDisbursement {
  id: string
  studentId: string
  studentName: string
  studentEmail: string
  amount: number
  currency: string
  status: 'pending' | 'approved' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'refunded'
  createdAt: string
  completedAt?: string
  failureReason?: string
}

export interface SponsorDisbursementFilters {
  status?: SponsorDisbursement['status']
  studentId?: string
}

export interface SponsorDisbursementListResponse {
  items: SponsorDisbursement[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface SponsorAttestationFilters {
  status?: 'pending' | 'signed' | 'approved' | 'rejected' | 'expired' | 'flagged'
  studentId?: string
  dateFrom?: string
  dateTo?: string
}

export interface SponsorAttestationListResponse {
  items: AttestationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface SponsorInvitationFilters {
  status?: 'pending' | 'accepted' | 'declined' | 'expired'
  search?: string
}

export interface SponsorInvitationListResponse {
  items: Array<{
    id: string
    studentId: string
    studentName: string
    studentEmail: string
    status: string
    createdAt: string
    expiresAt?: string
  }>
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface SponsorVerificationFilters {
  status?: 'pending' | 'in_progress' | 'passed' | 'failed' | 'expired' | 'manual_review'
  tier?: 'ai_only' | 'bank_confirmed' | 'full'
  studentId?: string
}

export interface SponsorVerificationListResponse {
  items: VerificationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const sponsorKeys = {
  all: () => ['sponsor'] as const,
  analytics: () => ['sponsor', 'analytics'] as const,
  documents: {
    all: () => ['sponsor', 'documents'] as const,
    list: (filters?: SharedDocumentFilters) =>
      ['sponsor', 'documents', 'list', filters] as const,
    detail: (id: string) => ['sponsor', 'documents', 'detail', id] as const,
  },
  transactions: {
    all: () => ['sponsor', 'transactions'] as const,
    list: (filters?: SponsorTransactionFilters) =>
      ['sponsor', 'transactions', 'list', filters] as const,
  },
  disbursements: {
    all: () => ['sponsor', 'disbursements'] as const,
    list: (filters?: SponsorDisbursementFilters) =>
      ['sponsor', 'disbursements', 'list', filters] as const,
  },
  attestations: {
    all: () => ['sponsor', 'attestations'] as const,
    list: (filters?: SponsorAttestationFilters) =>
      ['sponsor', 'attestations', 'list', filters] as const,
  },
  invitations: {
    all: () => ['sponsor', 'invitations'] as const,
    list: (filters?: SponsorInvitationFilters) =>
      ['sponsor', 'invitations', 'list', filters] as const,
  },
  verifications: {
    all: () => ['sponsor', 'verifications'] as const,
    list: (filters?: SponsorVerificationFilters) =>
      ['sponsor', 'verifications', 'list', filters] as const,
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
// Query Hooks
// ============================================================================

/**
 * Fetch sponsor analytics data
 */
export function useSponsorAnalytics() {
  return useQuery({
    queryKey: sponsorKeys.analytics(),
    queryFn: () => fetchApi<SponsorAnalyticsResponse>('/api/v2/sponsor/analytics'),
  })
}

/**
 * Fetch documents shared by sponsored students
 */
export function useSharedDocuments(
  filters?: SharedDocumentFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.studentId) params.set('studentId', filters.studentId)
  if (filters?.documentType) params.set('documentType', filters.documentType)
  if (filters?.verificationStatus) params.set('verificationStatus', filters.verificationStatus)
  if (filters?.search) params.set('search', filters.search)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: sponsorKeys.documents.list(filters),
    queryFn: () =>
      fetchApi<SharedDocumentListResponse>(
        `/api/v2/sponsor/documents?${params.toString()}`
      ),
  })
}

/**
 * Fetch sponsor transaction history
 */
export function useSponsorTransactions(
  filters?: SponsorTransactionFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.type) params.set('type', filters.type)
  if (filters?.status) params.set('status', filters.status)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: sponsorKeys.transactions.list(filters),
    queryFn: () =>
      fetchApi<SponsorTransactionListResponse>(
        `/api/v2/sponsor/transactions?${params.toString()}`
      ),
  })
}

/**
 * Fetch sponsor disbursements
 */
export function useSponsorDisbursements(
  filters?: SponsorDisbursementFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.studentId) params.set('studentId', filters.studentId)

  return useQuery({
    queryKey: sponsorKeys.disbursements.list(filters),
    queryFn: () =>
      fetchApi<SponsorDisbursementListResponse>(
        `/api/v2/sponsor/disbursements?${params.toString()}`
      ),
  })
}

/**
 * Fetch sponsor attestations
 */
export function useSponsorAttestations(
  filters?: SponsorAttestationFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.studentId) params.set('studentId', filters.studentId)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: sponsorKeys.attestations.list(filters),
    queryFn: () =>
      fetchApi<SponsorAttestationListResponse>(
        `/api/v2/sponsor/attestations?${params.toString()}`
      ),
  })
}

/**
 * Fetch sponsor invitations
 */
export function useSponsorInvitations(
  filters?: SponsorInvitationFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.search) params.set('search', filters.search)

  return useQuery({
    queryKey: sponsorKeys.invitations.list(filters),
    queryFn: () =>
      fetchApi<SponsorInvitationListResponse>(
        `/api/v2/sponsor/invitations?${params.toString()}`
      ),
  })
}

/**
 * Fetch sponsor verifications
 */
export function useSponsorVerifications(
  filters?: SponsorVerificationFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.tier) params.set('tier', filters.tier)
  if (filters?.studentId) params.set('studentId', filters.studentId)

  return useQuery({
    queryKey: sponsorKeys.verifications.list(filters),
    queryFn: () =>
      fetchApi<SponsorVerificationListResponse>(
        `/api/v2/sponsor/verifications?${params.toString()}`
      ),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

export interface CreateDisbursementRequest {
  recipientId: string
  amountKobo: number
  currency?: string
  purpose: 'tuition' | 'accommodation' | 'living_expenses' | 'books' | 'travel' | 'other'
  recipientType: 'student' | 'university' | 'vendor'
  sponsorshipId?: string
  purposeDescription?: string
  notes?: string
  scheduledFor?: string
}

export interface CreateDisbursementResponse {
  disbursementId: string
}

/**
 * Create a new disbursement
 */
export function useCreateDisbursement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateDisbursementRequest) =>
      fetchApi<CreateDisbursementResponse>('/api/v2/sponsor/disbursements', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sponsorKeys.disbursements.all() })
    },
  })
}
