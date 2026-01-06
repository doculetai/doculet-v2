/**
 * Verification Feature API
 *
 * API functions for verification-related operations.
 * Provides typed API calls using the centralized API client.
 */

import { apiClient } from '@/interface/api/client'
import type {
  VerificationFilters,
  VerificationListResponse,
  RequestVerificationData,
  CompleteVerificationRequest,
  RejectVerificationRequest,
} from '../types'
import type {
  VerificationDTO,
  VerificationStatisticsDTO,
  PendingReviewDTO,
} from '@/application/dto'

// ============================================================================
// Query Functions
// ============================================================================

/**
 * Fetch list of verifications with optional filters
 */
export async function fetchVerifications(
  filters?: VerificationFilters,
  page: number = 1,
  limit: number = 10
): Promise<VerificationListResponse> {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.tier) params.set('tier', filters.tier)
  if (filters?.riskLevel) params.set('riskLevel', filters.riskLevel)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return apiClient.get<VerificationListResponse>(`/v2/verifications?${params.toString()}`)
}

/**
 * Fetch a single verification by ID
 */
export async function fetchVerification(verificationId: string): Promise<VerificationDTO> {
  return apiClient.get<VerificationDTO>(`/v2/verifications/${verificationId}`)
}

/**
 * Fetch verification queue (for admin review)
 */
export async function fetchVerificationQueue(): Promise<{ items: PendingReviewDTO[]; total: number }> {
  return apiClient.get<{ items: PendingReviewDTO[]; total: number }>('/v2/admin/verifications/queue')
}

/**
 * Fetch verification statistics
 */
export async function fetchVerificationStatistics(
  dateFrom?: string,
  dateTo?: string
): Promise<VerificationStatisticsDTO> {
  const params = new URLSearchParams()
  if (dateFrom) params.set('dateFrom', dateFrom)
  if (dateTo) params.set('dateTo', dateTo)

  const queryString = params.toString()
  return apiClient.get<VerificationStatisticsDTO>(
    `/v2/verifications/statistics${queryString ? `?${queryString}` : ''}`
  )
}

/**
 * Fetch student's verifications
 */
export async function fetchMyVerifications(
  filters?: VerificationFilters
): Promise<VerificationListResponse> {
  const params = new URLSearchParams()
  if (filters?.status) params.set('status', filters.status)
  if (filters?.tier) params.set('tier', filters.tier)
  const query = params.toString()
  return apiClient.get<VerificationListResponse>(
    `/v2/verifications${query ? `?${query}` : ''}`
  )
}

// ============================================================================
// Mutation Functions
// ============================================================================

/**
 * Request a new verification
 */
export async function requestVerification(data: RequestVerificationData): Promise<VerificationDTO> {
  return apiClient.post<VerificationDTO>('/v2/verifications', data)
}

/**
 * Complete verification review (admin action)
 */
export async function completeVerification(request: CompleteVerificationRequest): Promise<VerificationDTO> {
  const { verificationId, ...body } = request
  return apiClient.post<VerificationDTO>(
    `/v2/admin/verifications/${verificationId}/complete`,
    body
  )
}

/**
 * Reject verification (admin action)
 */
export async function rejectVerification(request: RejectVerificationRequest): Promise<VerificationDTO> {
  const { verificationId, reason } = request
  return apiClient.post<VerificationDTO>(
    `/v2/admin/verifications/${verificationId}/reject`,
    { reason }
  )
}

/**
 * Cancel a pending verification (student action)
 */
export async function cancelVerification(verificationId: string): Promise<void> {
  return apiClient.delete<void>(`/v2/verifications/${verificationId}`)
}
