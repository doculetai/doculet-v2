'use client'

/**
 * Digital Certificate API Hooks
 *
 * React Query hooks for digital verification certificates.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys } from '@/interface/api/query-keys'

// ============================================================================
// Types (API-specific)
// ============================================================================

export type CertificateStatusType = 'valid' | 'expired' | 'revoked' | 'pending'

export interface CertificateDTO {
  id: string
  userId: string
  documentId: string
  documentName: string
  documentType: string
  verificationId: string
  certificateNumber: string
  issuer: {
    name: string
    logo?: string
    website?: string
  }
  verificationDate: string
  expiresAt?: string
  status: CertificateStatusType
  qrCode: string
  publicUrl: string
  metadata?: {
    verificationTier?: string
    confidenceScore?: number
    verifierName?: string
  }
  createdAt: string
  updatedAt: string
}

export interface CertificateFilters {
  status?: CertificateStatusType
  documentType?: string
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface CertificateListResponse {
  items: CertificateDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CertificateVerificationResponse {
  isValid: boolean
  certificate: CertificateDTO | null
  verifiedAt: string
  message: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const certificateKeys = {
  all: () => [...studentKeys.all(), 'certificates'] as const,
  list: (filters?: CertificateFilters) => [...certificateKeys.all(), 'list', filters] as const,
  detail: (id: string) => [...certificateKeys.all(), 'detail', id] as const,
  verify: (certificateNumber: string) => [...certificateKeys.all(), 'verify', certificateNumber] as const,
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
 * Fetch list of certificates
 */
export function useCertificates(
  filters?: CertificateFilters,
  page: number = 1,
  limit: number = 10
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.documentType) params.set('documentType', filters.documentType)
  if (filters?.search) params.set('search', filters.search)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: certificateKeys.list(filters),
    queryFn: () =>
      fetchApi<CertificateListResponse>(`/api/v2/certificates?${params.toString()}`),
  })
}

/**
 * Fetch a single certificate by ID
 */
export function useCertificate(certificateId: string) {
  return useQuery({
    queryKey: certificateKeys.detail(certificateId),
    queryFn: () => fetchApi<CertificateDTO>(`/api/v2/certificates/${certificateId}`),
    enabled: !!certificateId,
  })
}

/**
 * Verify a certificate by certificate number
 */
export function useVerifyCertificate(certificateNumber: string) {
  return useQuery({
    queryKey: certificateKeys.verify(certificateNumber),
    queryFn: () =>
      fetchApi<CertificateVerificationResponse>(`/api/v2/certificates/verify/${certificateNumber}`),
    enabled: !!certificateNumber,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Download certificate as PDF
 */
export function useDownloadCertificate() {
  return useMutation({
    mutationFn: async (certificateId: string) => {
      const response = await fetch(`/api/v2/certificates/${certificateId}/download`, {
        method: 'GET',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Download failed')
      }

      const blob = await response.blob()
      return { blob, filename: `certificate-${certificateId}.pdf` }
    },
  })
}

/**
 * Share certificate via email
 */
export function useShareCertificate() {
  return useMutation({
    mutationFn: (data: { certificateId: string; emails: string[]; message?: string }) =>
      fetchApi<{ sent: number }>(`/api/v2/certificates/${data.certificateId}/share`, {
        method: 'POST',
        body: JSON.stringify({ emails: data.emails, message: data.message }),
      }),
  })
}

/**
 * Regenerate certificate QR code
 */
export function useRegenerateCertificateQR() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (certificateId: string) =>
      fetchApi<{ qrCode: string }>(`/api/v2/certificates/${certificateId}/regenerate-qr`, {
        method: 'POST',
      }),
    onSuccess: (_data, certificateId) => {
      queryClient.invalidateQueries({ queryKey: certificateKeys.detail(certificateId) })
    },
  })
}

/**
 * Request certificate for a verification
 */
export function useRequestCertificate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (verificationId: string) =>
      fetchApi<CertificateDTO>('/api/v2/certificates', {
        method: 'POST',
        body: JSON.stringify({ verificationId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: certificateKeys.all() })
    },
  })
}
