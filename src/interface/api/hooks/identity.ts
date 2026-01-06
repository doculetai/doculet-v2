'use client'

/**
 * Identity Verification React Query Hooks
 *
 * Hooks for identity verification operations:
 * - BVN verification
 * - NIN verification
 * - Liveness check
 * - Face matching
 *
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type {
  IdentityVerificationDTO,
  IdentityVerificationSummaryDTO,
} from '@/application/dto'

// ============================================================================
// Request/Response Types (API-specific)
// ============================================================================

export interface BVNVerificationRequest {
  bvn: string
  providedName: string
}

export interface NINVerificationRequest {
  nin: string
  providedName: string
}

export interface LivenessCheckRequest {
  selfieBase64: string
}

export interface FaceMatchRequest {
  selfieBase64: string
  bvn?: string
  nin?: string
}

export interface VerificationResponse {
  verificationId: string
  status: 'in_progress' | 'completed' | 'failed'
}

export interface LivenessCheckResponse {
  isLive: boolean
  confidence?: number
  error?: string
}

export interface FaceMatchResponse {
  matched: boolean
  livenessScore?: number
  faceMatchScore?: number
  matchedAgainst?: 'bvn' | 'nin'
  error?: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const identityKeys = {
  all: () => ['identity'] as const,
  verification: (id: string) => ['identity', 'verification', id] as const,
  history: () => ['identity', 'history'] as const,
} as const

// ============================================================================
// Fetch Helper
// ============================================================================

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || `HTTP ${response.status}`)
  }

  const data = await response.json()
  return data.data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Get identity verification status
 */
export function useIdentityVerificationStatus() {
  return useQuery<IdentityVerificationDTO>({
    queryKey: identityKeys.all(),
    queryFn: () => fetchApi<IdentityVerificationDTO>('/api/v2/identity/status'),
  })
}

/**
 * Get identity verification details
 */
export function useIdentityVerification(id: string) {
  return useQuery<IdentityVerificationDTO>({
    queryKey: identityKeys.verification(id),
    queryFn: () => fetchApi<IdentityVerificationDTO>(`/api/v2/identity/verifications/${id}`),
    enabled: !!id,
  })
}

/**
 * Get identity verification history
 */
export function useIdentityVerificationHistory() {
  return useQuery<IdentityVerificationSummaryDTO[]>({
    queryKey: identityKeys.history(),
    queryFn: () => fetchApi<IdentityVerificationSummaryDTO[]>('/api/v2/identity/verifications'),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Verify BVN
 */
export function useVerifyBVN() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: BVNVerificationRequest) =>
      fetchApi<VerificationResponse>('/api/v2/identity/verify-bvn', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: identityKeys.all() })
    },
  })
}

/**
 * Verify NIN
 */
export function useVerifyNIN() {
  const queryClient = useQueryClient()

  return useMutation<VerificationResponse, Error, NINVerificationRequest>({
    mutationFn: (data) =>
      fetchApi<VerificationResponse>('/api/v2/identity/verify-nin', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: identityKeys.all() })
    },
  })
}

/**
 * Check liveness
 */
export function useCheckLiveness() {
  return useMutation({
    mutationFn: (data: LivenessCheckRequest) =>
      fetchApi<LivenessCheckResponse>('/api/v2/identity/liveness', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  })
}

/**
 * Alias for useCheckLiveness (backward compatibility)
 */
export const useLivenessCheck = useCheckLiveness

/**
 * Match face against BVN/NIN photo
 */
export function useMatchFace() {
  return useMutation({
    mutationFn: (data: FaceMatchRequest) =>
      fetchApi<FaceMatchResponse>('/api/v2/identity/face-match', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  })
}

/**
 * Alias for useMatchFace (backward compatibility)
 */
export const useFaceMatch = useMatchFace

/**
 * Start verification
 */
export function useStartVerification() {
  const queryClient = useQueryClient()

  return useMutation<VerificationResponse, Error, BVNVerificationRequest | NINVerificationRequest>({
    mutationFn: (data) =>
      fetchApi<VerificationResponse>('/api/v2/identity/verifications', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: identityKeys.all() })
    },
  })
}

/**
 * Retry verification
 */
export function useRetryVerification() {
  const queryClient = useQueryClient()

  return useMutation<VerificationResponse, Error, string>({
    mutationFn: (id) =>
      fetchApi<VerificationResponse>(`/api/v2/identity/verifications/${id}/retry`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: identityKeys.all() })
    },
  })
}

/**
 * Complete identity verification
 */
export function useCompleteIdentityVerification() {
  const queryClient = useQueryClient()

  return useMutation<IdentityVerificationDTO, Error, string>({
    mutationFn: (id) =>
      fetchApi<IdentityVerificationDTO>(`/api/v2/identity/verifications/${id}/complete`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: identityKeys.all() })
    },
  })
}
