/**
 * Payment Feature Types
 *
 * Type definitions for the payments feature module.
 * Re-exports domain types and defines API-specific types.
 */

// Re-export domain DTOs
export type {
  PaymentDTO,
  PaymentSummaryDTO,
  CreditPackageDTO,
  PaymentInitializationDTO,
  PaymentPreferencesDTO,
} from '@/application/dto'

// ============================================================================
// Enums / Literal Types
// ============================================================================

/**
 * Payment status types
 */
export type PaymentStatusType = 'pending' | 'success' | 'failed' | 'refunded' | 'expired'

/**
 * Payment method types
 */
export type PaymentMethodType = 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'

// ============================================================================
// API Request/Response Types
// ============================================================================

/**
 * Filters for payment list queries
 */
export interface PaymentFilters {
  status?: PaymentStatusType
  email?: string
  sortBy?: 'initiatedAt' | 'completedAt' | 'amount' | 'status'
  sortOrder?: 'asc' | 'desc'
}

/**
 * Response type for paginated payment list
 */
export interface PaymentListResponse {
  items: import('@/application/dto').PaymentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Request data for initializing a payment
 */
export interface InitializePaymentRequest {
  amountKobo: number
  email: string
  description: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
  paymentMethod?: PaymentMethodType
}

/**
 * Response from payment verification
 */
export interface VerifyPaymentResponse {
  verified: boolean
  status: 'success' | 'failed' | 'pending'
  reference: string
  providerReference?: string
}

/**
 * Request data for refunding a payment
 */
export interface RefundPaymentRequest {
  reference: string
  reason: string
  amountKobo?: number
}

/**
 * Response from payment refund
 */
export interface RefundPaymentResponse {
  refundReference: string
  amountKobo: number
  status: 'refunded'
}
