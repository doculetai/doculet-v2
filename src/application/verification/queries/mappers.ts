/**
 * Verification Query Mappers
 *
 * Convert domain entities to DTOs for query responses.
 */

import type { Verification } from '@/domain/verification/aggregates/verification'
import type { VerificationResult } from '@/domain/verification/entities/verification-result'
import type { FraudSignal } from '@/domain/verification/entities/fraud-signal'
import type {
  VerificationDTO,
  VerificationSummaryDTO,
  VerificationResultDTO,
  FraudSignalDTO,
  VerificationStatusDTO,
  PendingReviewDTO,
} from '../dto'

/**
 * Map Verification aggregate to full DTO
 */
export function mapVerificationToDTO(verification: Verification): VerificationDTO {
  const now = new Date()
  const expiresAt = verification.expiresAt
  const isExpired = expiresAt ? expiresAt < now : false

  return {
    id: verification.id.value,
    documentId: verification.documentId.value,
    userId: verification.userId.value,
    tier: verification.tier.value,
    status: verification.status.value,
    trustScore: verification.trustScore?.value ?? null,
    riskLevel: verification.riskLevel.value,

    results: verification.results.map(mapResultToDTO),
    fraudSignals: verification.fraudSignals.map(mapFraudSignalToDTO),
    hasCriticalFraud: verification.fraudSignals.some(
      (s) => s.severity.value === 'critical'
    ),

    certificateId: verification.certificateId,

    expiresAt: expiresAt?.toISOString() ?? null,
    isExpired,

    createdAt: verification.audit.createdAt.toISOString(),
    completedAt: verification.status.isSuccessful()
      ? verification.audit.updatedAt.toISOString()
      : null,
  }
}

/**
 * Map Verification to summary DTO
 */
export function mapVerificationToSummary(verification: Verification): VerificationSummaryDTO {
  return {
    id: verification.id.value,
    documentId: verification.documentId.value,
    tier: verification.tier.value,
    status: verification.status.value,
    trustScore: verification.trustScore?.value ?? null,
    riskLevel: verification.riskLevel.value,
    hasFraudSignals: verification.fraudSignals.length > 0,
    createdAt: verification.audit.createdAt.toISOString(),
    completedAt: verification.status.isSuccessful()
      ? verification.audit.updatedAt.toISOString()
      : null,
  }
}

/**
 * Map Verification to status DTO
 */
export function mapVerificationToStatusDTO(verification: Verification): VerificationStatusDTO {
  const status = verification.status

  return {
    verificationId: verification.id.value,
    documentId: verification.documentId.value,
    status: status.value,
    tier: verification.tier.value,
    trustScore: verification.trustScore?.value ?? null,
    isComplete: status.isSuccessful(),
    isFailed: status.isRejected(),
    isPending: status.isPending() || status.isInProgress(),
  }
}

/**
 * Map VerificationResult to DTO
 */
export function mapResultToDTO(result: VerificationResult): VerificationResultDTO {
  return {
    id: result.id.value,
    stepType: result.stepType,
    success: result.success,
    confidence: result.confidence.value,
    executedAt: result.executedAt.toISOString(),
    durationMs: result.durationMs,
    errorMessage: result.errorMessage ?? null,
  }
}

/**
 * Map FraudSignal to DTO
 */
export function mapFraudSignalToDTO(signal: FraudSignal): FraudSignalDTO {
  return {
    id: signal.id.value,
    signalType: signal.signalType,
    severity: signal.severity.value,
    description: signal.description,
    evidence: signal.evidence ?? null,
    detectedAt: signal.detectedAt.toISOString(),
    source: signal.source,
  }
}

/**
 * Map Verification to pending review DTO
 */
export function mapVerificationToPendingReview(verification: Verification): PendingReviewDTO {
  const createdAt = verification.audit.createdAt
  const waitingMs = Date.now() - createdAt.getTime()
  const waitingHours = Math.floor(waitingMs / (1000 * 60 * 60))
  const waitingMinutes = Math.floor((waitingMs % (1000 * 60 * 60)) / (1000 * 60))

  let waitingTime: string
  if (waitingHours > 24) {
    const days = Math.floor(waitingHours / 24)
    waitingTime = `${days} day${days > 1 ? 's' : ''}`
  } else if (waitingHours > 0) {
    waitingTime = `${waitingHours}h ${waitingMinutes}m`
  } else {
    waitingTime = `${waitingMinutes}m`
  }

  return {
    verificationId: verification.id.value,
    documentId: verification.documentId.value,
    userId: verification.userId.value,
    riskLevel: verification.riskLevel.value,
    fraudSignals: verification.fraudSignals.map(mapFraudSignalToDTO),
    trustScore: verification.trustScore?.value ?? null,
    createdAt: createdAt.toISOString(),
    waitingTime,
  }
}
