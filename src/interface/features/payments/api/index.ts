/**
 * Payment Feature API
 *
 * API functions for payment-related operations.
 * Provides typed API calls using the centralized API client.
 */

import { apiClient } from '@/interface/api/client'
import type {
  PaymentFilters,
  PaymentListResponse,
  InitializePaymentRequest,
  VerifyPaymentResponse,
  RefundPaymentRequest,
  RefundPaymentResponse,
} from '../types'
import type {
  PaymentDTO,
  CreditPackageDTO,
  PaymentInitializationDTO,
  PaymentPreferencesDTO,
} from '@/application/dto'

// ============================================================================
// Query Functions
// ============================================================================

/**
 * Fetch available credit packages (subscription plans)
 */
export async function fetchCreditPackages(): Promise<CreditPackageDTO[]> {
  return apiClient.get<CreditPackageDTO[]>('/v2/credits/packages')
}

/**
 * Fetch user's payment history
 */
export async function fetchPayments(
  filters?: PaymentFilters,
  page: number = 1,
  limit: number = 20
): Promise<PaymentListResponse> {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.email) params.set('email', filters.email)
  if (filters?.sortBy) params.set('sortBy', filters.sortBy)
  if (filters?.sortOrder) params.set('sortOrder', filters.sortOrder)

  return apiClient.get<PaymentListResponse>(`/v2/payments?${params.toString()}`)
}

/**
 * Fetch a single payment by reference
 */
export async function fetchPayment(reference: string): Promise<PaymentDTO> {
  return apiClient.get<PaymentDTO>(`/v2/payments/${reference}`)
}

/**
 * Fetch user's payment preferences
 */
export async function fetchPaymentPreferences(): Promise<PaymentPreferencesDTO> {
  return apiClient.get<PaymentPreferencesDTO>('/v2/payments/preferences')
}

// ============================================================================
// Mutation Functions
// ============================================================================

/**
 * Initialize a new payment
 */
export async function initializePayment(
  data: InitializePaymentRequest
): Promise<PaymentInitializationDTO> {
  return apiClient.post<PaymentInitializationDTO>('/v2/payments', data)
}

/**
 * Verify a payment
 */
export async function verifyPayment(reference: string): Promise<VerifyPaymentResponse> {
  return apiClient.post<VerifyPaymentResponse>(`/v2/payments/${reference}/verify`, {})
}

/**
 * Refund a payment
 */
export async function refundPayment(request: RefundPaymentRequest): Promise<RefundPaymentResponse> {
  const { reference, ...body } = request
  return apiClient.post<RefundPaymentResponse>(`/v2/payments/${reference}/refund`, body)
}

/**
 * Update user's payment preferences
 */
export async function updatePaymentPreferences(
  preferences: Partial<PaymentPreferencesDTO>
): Promise<PaymentPreferencesDTO> {
  return apiClient.put<PaymentPreferencesDTO>('/v2/payments/preferences', preferences)
}
