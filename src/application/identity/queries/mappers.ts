/**
 * Identity Verification Query Mappers
 *
 * Converts domain aggregates to DTOs for API responses.
 * This protects the domain model from leaking to presentation layer.
 */

import type { IdentityVerification } from '@/domain/identity'
import type {
  IdentityVerificationDTO,
  IdentityVerificationSummaryDTO,
  VerificationStatusDTO,
} from '../dto'

/**
 * Map full verification aggregate to detailed DTO
 */
export function mapVerificationToDTO(
  verification: IdentityVerification
): IdentityVerificationDTO {
  // Calculate name match score from BVN or NIN result
  const nameMatchScore = verification.bvnResult?.nameMatch.similarityScore
    ?? verification.ninResult?.nameMatch.similarityScore
    ?? null

  return {
    id: verification.id.value,
    userId: verification.userId,
    status: verification.status.value,
    verificationType: verification.verificationType.value,

    // Verification results
    providedName: verification.providedName,
    verifiedName: verification.verifiedName ?? null,
    nameMatchScore,
    overallScore: verification.overallScore ?? null,

    // Identity verification flags (derived from results)
    bvnVerified: verification.bvnResult?.verified ?? false,
    ninVerified: verification.ninResult?.verified ?? false,
    faceVerified: verification.faceResult?.verified ?? false,

    // Failure info
    failureReason: verification.failureDetails?.reason ?? null,
    failureCode: verification.failureDetails?.code ?? null,
    canRetry: verification.failureDetails?.canRetry ?? true,

    // Timestamps
    createdAt: verification.createdAt.toISOString(),
    completedAt: verification.completedAt?.toISOString() ?? null,
    expiresAt: verification.expiresAt?.toISOString() ?? null,
  }
}

/**
 * Map verification to summary DTO for list views
 */
export function mapVerificationToSummaryDTO(
  verification: IdentityVerification
): IdentityVerificationSummaryDTO {
  return {
    id: verification.id.value,
    status: verification.status.value,
    verificationType: verification.verificationType.value,
    overallScore: verification.overallScore ?? null,
    createdAt: verification.createdAt.toISOString(),
    completedAt: verification.completedAt?.toISOString() ?? null,
  }
}

/**
 * Map verification to status DTO for quick status checks
 */
export function mapVerificationToStatusDTO(
  verification: IdentityVerification
): VerificationStatusDTO {
  return {
    verificationId: verification.id.value,
    status: verification.status.value,
    isComplete: verification.isComplete,
    isFailed: verification.isFailed,
    completedAt: verification.completedAt?.toISOString() ?? null,
    overallScore: verification.overallScore ?? null,
  }
}
