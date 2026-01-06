/**
 * Verification Mapper
 *
 * Maps Verification aggregate to VerificationDTO.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { Verification } from '@/domain/verification/aggregates/verification'
import type { VerificationResult } from '@/domain/verification/entities/verification-result'
import type { FraudSignal } from '@/domain/verification/entities/fraud-signal'
import type {
  VerificationDTO,
  VerificationSummaryDTO,
  VerificationResultDTO,
  FraudSignalDTO,
  VerificationStatusDTO,
} from '../dto'

/**
 * Maps Verification aggregate to full VerificationDTO
 */
export class VerificationMapper extends BaseMapper<Verification, VerificationDTO> {
  toDto(verification: Verification): VerificationDTO {
    const expiresAt = verification.expiresAt
    const isExpired = expiresAt ? expiresAt < new Date() : false

    return {
      id: verification.id.value,
      documentId: verification.documentId.value,
      userId: verification.userId.value,
      tier: verification.tier.value,
      status: verification.status.value,
      trustScore: verification.trustScore?.value ?? null,
      riskLevel: verification.riskLevel.value,

      results: this.mapResults(verification.results),
      fraudSignals: this.mapFraudSignals(verification.fraudSignals),
      hasCriticalFraud: verification.fraudSignals.some((s) => s.isCritical()),

      certificateId: verification.certificateId,

      expiresAt: this.toIsoString(expiresAt),
      isExpired,

      createdAt: this.toIsoStringRequired(verification.audit.createdAt),
      completedAt: verification.status.isFinal()
        ? this.toIsoStringRequired(verification.audit.updatedAt)
        : null,
    }
  }

  /**
   * Map verification results to DTOs
   */
  mapResults(results: ReadonlyArray<VerificationResult>): VerificationResultDTO[] {
    return results.map((result) => ({
      id: result.id.value,
      stepType: result.stepType,
      success: result.success,
      confidence: result.confidence.value,
      executedAt: result.executedAt.toISOString(),
      durationMs: result.durationMs,
      errorMessage: result.errorMessage ?? null,
    }))
  }

  /**
   * Map fraud signals to DTOs
   */
  mapFraudSignals(signals: ReadonlyArray<FraudSignal>): FraudSignalDTO[] {
    return signals.map((signal) => ({
      id: signal.id.value,
      signalType: signal.signalType,
      severity: signal.severity.value,
      description: signal.description,
      evidence: signal.evidence ?? null,
      detectedAt: signal.detectedAt.toISOString(),
      source: signal.source,
    }))
  }
}

/**
 * Maps Verification aggregate to summary DTO for list views
 */
export class VerificationSummaryMapper extends BaseMapper<Verification, VerificationSummaryDTO> {
  toDto(verification: Verification): VerificationSummaryDTO {
    return {
      id: verification.id.value,
      documentId: verification.documentId.value,
      tier: verification.tier.value,
      status: verification.status.value,
      trustScore: verification.trustScore?.value ?? null,
      riskLevel: verification.riskLevel.value,
      hasFraudSignals: verification.fraudSignals.length > 0,
      createdAt: this.toIsoStringRequired(verification.audit.createdAt),
      completedAt: verification.status.isFinal()
        ? this.toIsoStringRequired(verification.audit.updatedAt)
        : null,
    }
  }
}

/**
 * Maps Verification to status DTO (quick status check)
 */
export class VerificationStatusMapper extends BaseMapper<Verification, VerificationStatusDTO> {
  toDto(verification: Verification): VerificationStatusDTO {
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
}

/**
 * Singleton instances for convenience
 */
export const verificationMapper = new VerificationMapper()
export const verificationSummaryMapper = new VerificationSummaryMapper()
export const verificationStatusMapper = new VerificationStatusMapper()
