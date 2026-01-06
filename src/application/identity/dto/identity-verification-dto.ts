/**
 * Identity Verification DTOs
 *
 * Read models for API responses. These are flat, serializable
 * structures that don't expose domain internals.
 */

import type { IdentityVerificationStatusType } from '@/domain/identity/value-objects/verification-status'
import type { IdentityVerificationTypeValue } from '@/domain/identity/value-objects/verification-type'

/**
 * Full verification details for single-verification queries
 */
export interface IdentityVerificationDTO {
  id: string
  userId: string
  status: IdentityVerificationStatusType
  verificationType: IdentityVerificationTypeValue

  // Verification results
  providedName: string
  verifiedName: string | null
  nameMatchScore: number | null
  overallScore: number | null

  // Identity verification flags
  bvnVerified: boolean
  ninVerified: boolean
  faceVerified: boolean

  // Failure info (if applicable)
  failureReason: string | null
  failureCode: string | null
  canRetry: boolean

  // Timestamps
  createdAt: string
  completedAt: string | null
  expiresAt: string | null
}

/**
 * Minimal verification info for list views
 */
export interface IdentityVerificationSummaryDTO {
  id: string
  status: IdentityVerificationStatusType
  verificationType: IdentityVerificationTypeValue
  overallScore: number | null
  createdAt: string
  completedAt: string | null
}

/**
 * Quick status check response
 */
export interface VerificationStatusDTO {
  verificationId: string
  status: IdentityVerificationStatusType
  isComplete: boolean
  isFailed: boolean
  completedAt: string | null
  overallScore: number | null
}

/**
 * Admin analytics response
 */
export interface VerificationStatisticsDTO {
  totalVerifications: number
  completedVerifications: number
  failedVerifications: number
  pendingVerifications: number
  averageOverallScore: number | null
  completionRate: number
  averageCompletionTimeMs: number | null

  // Breakdown by type
  byType: Record<string, number>

  // Time period for stats
  periodStart: string
  periodEnd: string
}
