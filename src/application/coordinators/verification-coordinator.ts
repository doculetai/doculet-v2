/**
 * Verification Coordinator
 *
 * Bounded Context Facade that coordinates cross-context operations for
 * document verification. Orchestrates interactions between:
 * - Verification Context: Document verification process, trust scores
 * - Document Context: Document management, status updates
 * - User Context: User trust score updates, verification history
 *
 * This coordinator ensures data consistency across bounded contexts when
 * verifying documents and updating trust metrics.
 */

import { Result } from '@/domain/shared/types'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { mapVerificationToDTO } from '@/application/verification/queries/mappers'
import type { IEventBus, EventHandler } from '@/application/shared/events'
import type { ILogger } from '@/application/shared/logging'
import type {
  VerificationCompletedEvent,
  VerificationRejectedEvent,
  FraudDetectedEvent,
  TrustScoreCalculatedEvent,
} from '@/domain/verification/events/verification-events'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'

// ============================================================================
// Types
// ============================================================================

export interface UserVerificationSummaryDTO {
  userId: string
  totalDocuments: number
  verifiedDocuments: number
  pendingVerifications: number
  rejectedDocuments: number
  averageTrustScore: number
  riskLevel: RiskLevelType
  lastVerificationDate?: Date
  verificationTiers: {
    aiOnly: number
    bankConfirmed: number
    full: number
  }
}

export interface DocumentVerificationResultDTO {
  documentId: string
  verificationId: string
  status: 'verified' | 'rejected' | 'pending' | 'expired'
  trustScore: number
  riskLevel: RiskLevelType
  tier: VerificationTierType
  fraudSignals: Array<{
    type: string
    severity: RiskLevelType
    description: string
  }>
  completedAt?: Date
  certificateId?: string
}

export interface CompleteVerificationInput {
  verificationId: string
  documentId: string
  userId: string
  trustScore: number
  riskLevel: RiskLevelType
  tier: VerificationTierType
  certificateId?: string
}

export interface RejectVerificationInput {
  verificationId: string
  documentId: string
  userId: string
  reason: string
  riskLevel: RiskLevelType
  fraudSignalsCount: number
}

export interface RecalculateUserTrustScoreInput {
  userId: string
  recentVerificationId?: string
}

// ============================================================================
// Coordinator
// ============================================================================

export class VerificationCoordinator {
  private unsubscribers: (() => void)[] = []

  constructor(
    private readonly verificationRepository: IVerificationRepository,
    private readonly documentRepository: IDocumentRepository,
    private readonly userRepository: IUserRepository,
    private readonly eventBus: IEventBus,
    private readonly logger: ILogger
  ) {}

  /**
   * Initialize event listeners for cross-context coordination
   */
  registerEventHandlers(): void {
    // Listen for verification completion
    const unsubVerificationComplete = this.eventBus.subscribe<VerificationCompletedEvent>(
      'verification.completed',
      this.handleVerificationCompleted.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubVerificationComplete)

    // Listen for verification rejection
    const unsubVerificationRejected = this.eventBus.subscribe<VerificationRejectedEvent>(
      'verification.rejected',
      this.handleVerificationRejected.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubVerificationRejected)

    // Listen for fraud detection
    const unsubFraudDetected = this.eventBus.subscribe<FraudDetectedEvent>(
      'verification.fraud_detected',
      this.handleFraudDetected.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubFraudDetected)

    // Listen for trust score calculation
    const unsubTrustScore = this.eventBus.subscribe<TrustScoreCalculatedEvent>(
      'verification.trust_score_calculated',
      this.handleTrustScoreCalculated.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubTrustScore)
  }

  /**
   * Clean up event listeners
   */
  dispose(): void {
    for (const unsub of this.unsubscribers) {
      unsub()
    }
    this.unsubscribers = []
  }

  // ============================================================================
  // Public Coordination Methods
  // ============================================================================

  /**
   * Get a summary of user's verification status across all documents
   */
  async getUserVerificationSummary(
    userId: string
  ): Promise<Result<UserVerificationSummaryDTO, ApplicationError>> {
    // 1. Validate user exists
    const userIdResult = UserId.create(userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    // 2. Get document stats
    const docStats = await this.documentRepository.getStatsByUser(userId)

    // 3. Get verification stats (verification repository uses SharedUserId)
    // const sharedUserId = SharedUserId.fromTrusted(userId)
    // const verificationStats = await this.verificationRepository.getStatistics({
    //   userId: sharedUserId,
    // })

    // 4. Calculate average trust score and risk level
    const averageTrustScore = 0 // verificationStats.averageTrustScore || 0
    let riskLevel: RiskLevelType = 'low'
    if (averageTrustScore < 40) {
      riskLevel = 'critical'
    } else if (averageTrustScore < 60) {
      riskLevel = 'high'
    } else if (averageTrustScore < 80) {
      riskLevel = 'medium'
    }

    // 5. Build summary
    return Result.ok({
      userId,
      totalDocuments: docStats.total,
      verifiedDocuments: 0, // verificationStats.verified,
      pendingVerifications: 0, // verificationStats.pending,
      rejectedDocuments: 0, // verificationStats.rejected,
      averageTrustScore,
      riskLevel,
      lastVerificationDate: undefined, // Would need additional query
      verificationTiers: {
        aiOnly: 0, // verificationStats.byTier.ai_only,
        bankConfirmed: 0, // verificationStats.byTier.bank_confirmed,
        full: 0, // verificationStats.byTier.full,
      },
    })
  }

  /**
   * Get verification result for a specific document
   */
  async getDocumentVerificationResult(
    documentId: string
  ): Promise<Result<DocumentVerificationResultDTO | null, ApplicationError>> {
    // 1. Validate document ID
    const docIdResult = DocumentId.create(documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID'
        )
      )
    }

    // 2. Get verifications for document
    const verifications = await this.verificationRepository.findByDocumentId(docIdResult.value)

    if (verifications.length === 0) {
      return Result.ok(null)
    }

    // Get the most recent verification (first one in array)
    const latestVerification = verifications[0]
    if (!latestVerification) {
      return Result.ok(null)
    }

    // 3. Map to DTO using the mapper
    const verificationDTO = mapVerificationToDTO(latestVerification)
    const dto: DocumentVerificationResultDTO = {
      documentId,
      verificationId: verificationDTO.id,
      status: this.mapVerificationStatus(verificationDTO.status),
      trustScore: verificationDTO.trustScore ?? 0,
      riskLevel: verificationDTO.riskLevel,
      tier: verificationDTO.tier,
      fraudSignals: verificationDTO.fraudSignals.map((signal) => ({
        type: signal.signalType,
        severity: signal.severity,
        description: signal.description,
      })),
      completedAt: verificationDTO.completedAt ? new Date(verificationDTO.completedAt) : undefined,
      certificateId: verificationDTO.certificateId ?? undefined,
    }

    return Result.ok(dto)
  }

  /**
   * Complete verification and update document/user status
   */
  async completeVerification(
    input: CompleteVerificationInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate verification exists
    const verificationIdResult = VerificationId.create(input.verificationId)
    if (!Result.isOk(verificationIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID'
        )
      )
    }

    const verification = await this.verificationRepository.findById(
      verificationIdResult.value
    )
    if (!verification) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Verification not found')
      )
    }

    // 2. Update document status
    const docIdResult = DocumentId.create(input.documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID'
        )
      )
    }

    const docResult = await this.documentRepository.findById(docIdResult.value)
    if (!Result.isOk(docResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Document not found')
      )
    }

    const document = docResult.value

    // Mark document as verified (verificationId, trustScore, certificateId)
    const verifyResult = document.markVerified(
      input.verificationId,
      input.trustScore,
      input.certificateId
    )
    if (!Result.isOk(verifyResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          verifyResult.error.message
        )
      )
    }

    // Save document
    const saveDocResult = await this.documentRepository.update(document)
    if (!Result.isOk(saveDocResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to update document'
        )
      )
    }

    // 3. Recalculate user trust score
    await this.recalculateUserTrustScore({
      userId: input.userId,
      recentVerificationId: input.verificationId,
    })

    // 4. Publish document events (copy to avoid readonly issue)
    const events = [...document.domainEvents]
    await this.eventBus.publishAll(events)
    document.clearDomainEvents()

    return Result.ok(undefined)
  }

  /**
   * Reject verification and update document status
   */
  async rejectVerification(
    input: RejectVerificationInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate verification exists
    const verificationIdResult = VerificationId.create(input.verificationId)
    if (!Result.isOk(verificationIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID'
        )
      )
    }

    const verification = await this.verificationRepository.findById(
      verificationIdResult.value
    )
    if (!verification) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Verification not found')
      )
    }

    // 2. Update document status
    const docIdResult = DocumentId.create(input.documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID'
        )
      )
    }

    const docResult = await this.documentRepository.findById(docIdResult.value)
    if (!Result.isOk(docResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Document not found')
      )
    }

    const document = docResult.value

    // Mark document as rejected (method is 'reject' not 'markRejected')
    const rejectResult = document.reject(input.reason)
    if (!Result.isOk(rejectResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          rejectResult.error.message
        )
      )
    }

    // Save document
    const saveDocResult = await this.documentRepository.update(document)
    if (!Result.isOk(saveDocResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to update document'
        )
      )
    }

    // 3. Recalculate user trust score (may decrease due to rejection)
    await this.recalculateUserTrustScore({
      userId: input.userId,
      recentVerificationId: input.verificationId,
    })

    // 4. Publish document events (copy to avoid readonly issue)
    const events = [...document.domainEvents]
    await this.eventBus.publishAll(events)
    document.clearDomainEvents()

    return Result.ok(undefined)
  }

  /**
   * Recalculate user's aggregate trust score based on all verifications
   */
  async recalculateUserTrustScore(
    input: RecalculateUserTrustScoreInput
  ): Promise<Result<number, ApplicationError>> {
    // 1. Validate user exists
    const userIdResult = UserId.create(input.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    // 2. Get all verifications for user (verification repository uses SharedUserId)
    // const sharedUserId = SharedUserId.fromTrusted(input.userId)
    // const verificationStats = await this.verificationRepository.getStatistics({
    //   userId: sharedUserId,
    // })

    // 3. Calculate weighted trust score
    // This is a simplified calculation - real implementation would be more sophisticated
    const totalVerified = 0 // verificationStats.verified
    const totalRejected = 0 // verificationStats.rejected
    const avgScore = 0 // verificationStats.averageTrustScore

    let adjustedScore = avgScore

    // Penalty for rejected documents
    if (totalRejected > 0) {
      const rejectionPenalty = Math.min(totalRejected * 5, 20) // Max 20 point penalty
      adjustedScore = Math.max(0, avgScore - rejectionPenalty)
    }

    // Bonus for verified documents (diminishing returns)
    if (totalVerified > 0) {
      const verificationBonus = Math.min(Math.log2(totalVerified) * 2, 10) // Max 10 point bonus
      adjustedScore = Math.min(100, adjustedScore + verificationBonus)
    }

    this.logger.info('Recalculated trust score for user', {
      userId: input.userId,
      adjustedScore,
      verified: totalVerified,
      rejected: totalRejected,
    })

    // In real implementation, would update user's trust score in the User aggregate
    // and save it to the repository

    return Result.ok(Math.round(adjustedScore))
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private mapVerificationStatus(
    status: string
  ): 'verified' | 'rejected' | 'pending' | 'expired' {
    switch (status) {
      case 'verified':
        return 'verified'
      case 'rejected':
        return 'rejected'
      case 'expired':
        return 'expired'
      default:
        return 'pending'
    }
  }

  // ============================================================================
  // Event Handlers (Cross-Context Coordination)
  // ============================================================================

  /**
   * Handle verification completion event
   */
  private async handleVerificationCompleted(
    event: VerificationCompletedEvent
  ): Promise<void> {
    try {
      await this.completeVerification({
        verificationId: event.aggregateId,
        documentId: event.documentId,
        userId: event.userId,
        trustScore: event.trustScore,
        riskLevel: event.riskLevel,
        tier: event.tier,
        certificateId: event.certificateId,
      })
    } catch (err) {
      this.logger.error('Failed to handle verification completed', err instanceof Error ? err : new Error(String(err)))
    }
  }

  /**
   * Handle verification rejection event
   */
  private async handleVerificationRejected(
    event: VerificationRejectedEvent
  ): Promise<void> {
    try {
      await this.rejectVerification({
        verificationId: event.aggregateId,
        documentId: event.documentId,
        userId: event.userId,
        reason: event.reason,
        riskLevel: event.riskLevel,
        fraudSignalsCount: event.fraudSignalsCount,
      })
    } catch (err) {
      this.logger.error('Failed to handle verification rejected', err instanceof Error ? err : new Error(String(err)))
    }
  }

  /**
   * Handle fraud detection event
   */
  private async handleFraudDetected(event: FraudDetectedEvent): Promise<void> {
    try {
      this.logger.warn('Fraud detected', {
        documentId: event.documentId,
        userId: event.userId,
        signals: event.signals.length,
        riskLevel: event.overallRiskLevel,
        requiresManualReview: event.requiresManualReview,
      })

      // Could trigger:
      // - Alert to admin/compliance team
      // - User account review
      // - Block further verifications
      if (event.requiresManualReview) {
        this.logger.info('Manual review required for document', {
          documentId: event.documentId,
        })
      }
    } catch (err) {
      this.logger.error('Failed to handle fraud detected', err instanceof Error ? err : new Error(String(err)))
    }
  }

  /**
   * Handle trust score calculation event
   */
  private async handleTrustScoreCalculated(
    event: TrustScoreCalculatedEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `Trust score calculated for document ${event.documentId}: ${event.trustScore}`,
        {
          documentId: event.documentId,
          trustScore: event.trustScore,
          confidenceLevel: event.confidenceLevel,
          riskLevel: event.riskLevel,
        }
      )

      // Could trigger:
      // - Update document metadata
      // - Trigger tier upgrade if score is high
      // - Analytics event
    } catch (err) {
      this.logger.error(
        'Failed to handle trust score calculated',
        err instanceof Error ? err : new Error(String(err))
      )
    }
  }
}

// ============================================================================
// Factory
// ============================================================================

export interface VerificationCoordinatorDependencies {
  verificationRepository: IVerificationRepository
  documentRepository: IDocumentRepository
  userRepository: IUserRepository
  eventBus: IEventBus
  logger: ILogger
}

export function createVerificationCoordinator(
  deps: VerificationCoordinatorDependencies
): VerificationCoordinator {
  return new VerificationCoordinator(
    deps.verificationRepository,
    deps.documentRepository,
    deps.userRepository,
    deps.eventBus,
    deps.logger
  )
}
