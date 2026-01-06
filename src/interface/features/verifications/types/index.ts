/**
 * Verification Feature Types
 *
 * Type definitions for the verifications feature module.
 * Re-exports domain types and defines API-specific types.
 */

import type { VerificationStatusType } from '@/domain/verification/value-objects/verification-status'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'

// Re-export domain DTOs
export type {
  VerificationDTO,
  VerificationSummaryDTO,
  VerificationResultDTO,
  VerificationStatisticsDTO,
  PendingReviewDTO,
} from '@/application/dto'

// ============================================================================
// API Request/Response Types
// ============================================================================

/**
 * Filters for verification list queries
 */
export interface VerificationFilters {
  status?: VerificationStatusType
  tier?: VerificationTierType
  riskLevel?: RiskLevelType
  dateFrom?: string
  dateTo?: string
}

/**
 * Response type for paginated verification list
 */
export interface VerificationListResponse {
  items: import('@/application/dto').VerificationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Request data for requesting a new verification
 */
export interface RequestVerificationData {
  documentId: string
  tier?: VerificationTierType
}

/**
 * Request data for completing a verification (admin action)
 */
export interface CompleteVerificationRequest {
  verificationId: string
  result: Omit<import('@/application/dto').VerificationResultDTO, 'id' | 'executedAt' | 'durationMs'>
  notes?: string
}

/**
 * Request data for rejecting a verification (admin action)
 */
export interface RejectVerificationRequest {
  verificationId: string
  reason: string
}
