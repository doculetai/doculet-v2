/**
 * Verify Document With Saga Command
 *
 * Initiates full document verification workflow using the DocumentVerificationSaga
 * for coordinated multi-step verification with automatic compensation on failure.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes, SagaFailedError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository'
import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import {
  createDocumentVerificationSaga,
  getSagaOrchestrator,
  type VerificationSagaDependencies,
  type VerificationSagaState,
} from '@/application/sagas'

/**
 * Result of document verification with saga
 */
export interface VerifyDocumentWithSagaResult {
  documentId: string
  verificationId: string
  sagaId: string
  // Verification result
  isVerified: boolean
  trustScore?: number
  riskLevel?: RiskLevelType
  finalTier?: VerificationTierType
  certificateId?: string
  // Saga execution details
  documentAnalyzed: boolean
  trustScoreCalculated: boolean
  documentUpdated: boolean
  userNotified: boolean
  auditLogCreated: boolean
}

/**
 * Command to verify a document with saga orchestration
 */
export class VerifyDocumentWithSagaCommand extends BaseCommand<VerifyDocumentWithSagaResult> {
  readonly commandType = 'document.verifyWithSaga'

  constructor(
    readonly documentId: string,
    readonly requestingUserId: string,
    readonly requestedTier: VerificationTierType = 'ai_only',
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Dependencies for VerifyDocumentWithSagaHandler
 */
export interface VerifyDocumentWithSagaHandlerDeps {
  documentRepository: IDocumentRepository
  verificationRepository: IVerificationRepository
  userRepository: IUserRepository
  notificationRepository: INotificationRepository
  auditLogRepository: IAuditLogRepository
  // Optional saga dependencies
  analysisService?: VerificationSagaDependencies['analysisService']
  trustScoreService?: VerificationSagaDependencies['trustScoreService']
  certificateService?: VerificationSagaDependencies['certificateService']
  notificationService?: VerificationSagaDependencies['notificationService']
}

/**
 * Handler for VerifyDocumentWithSagaCommand
 *
 * This handler:
 * 1. Validates input and loads the document
 * 2. Authorizes the requesting user
 * 3. Executes DocumentVerificationSaga for coordinated verification
 * 4. Returns combined result with saga execution details
 *
 * The saga handles:
 * - Creating verification record
 * - Document analysis (AI/bank verification)
 * - Trust score calculation
 * - Document status update
 * - User notification
 * - Audit log creation
 *
 * On saga failure, compensation runs automatically to maintain consistency.
 */
export class VerifyDocumentWithSagaHandler
  implements ICommandHandler<VerifyDocumentWithSagaCommand, VerifyDocumentWithSagaResult>
{
  readonly handlesCommand = 'document.verifyWithSaga'

  constructor(private readonly deps: VerifyDocumentWithSagaHandlerDeps) {}

  async execute(
    command: VerifyDocumentWithSagaCommand
  ): Promise<Result<VerifyDocumentWithSagaResult, ApplicationError>> {
    // 1. Validate document ID
    const docIdResult = DocumentId.create(command.documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID format'
        )
      )
    }

    // 2. Load document
    const documentResult = await this.deps.documentRepository.findById(docIdResult.value)
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Document not found: ${command.documentId}`
        )
      )
    }
    const document = documentResult.value

    // 3. Authorization check
    if (document.userId.value !== command.requestingUserId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to verify this document'
        )
      )
    }

    // 4. Check document is in a verifiable state
    if (document.status.isVerified()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Document is already verified'
        )
      )
    }

    if (document.status.isRejected()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Document has been rejected and cannot be verified'
        )
      )
    }

    // 5. Execute DocumentVerificationSaga
    const sagaDeps: VerificationSagaDependencies = {
      verificationRepository: this.deps.verificationRepository,
      documentRepository: this.deps.documentRepository,
      userRepository: this.deps.userRepository,
      notificationRepository: this.deps.notificationRepository,
      auditLogRepository: this.deps.auditLogRepository,
      analysisService: this.deps.analysisService,
      trustScoreService: this.deps.trustScoreService,
      certificateService: this.deps.certificateService,
      notificationService: this.deps.notificationService,
    }

    const saga = createDocumentVerificationSaga(
      {
        userId: command.requestingUserId,
        documentId: command.documentId,
        documentType: document.documentType.value,
        requestedTier: command.requestedTier,
      },
      sagaDeps
    )

    // Execute saga via orchestrator
    const orchestrator = getSagaOrchestrator()
    const sagaResult = await orchestrator.execute(saga)

    // 6. Handle saga result
    if (Result.isOk(sagaResult)) {
      const finalState = sagaResult.value.finalState as VerificationSagaState
      const isVerified = (finalState.trustScore ?? 0) >= 60 && finalState.analysisResult?.isAuthentic === true

      return Result.ok({
        documentId: command.documentId,
        verificationId: finalState.verificationId ?? '',
        sagaId: saga.sagaId,
        isVerified,
        trustScore: finalState.trustScore,
        riskLevel: finalState.riskLevel,
        finalTier: finalState.finalTier,
        certificateId: finalState.certificateId,
        documentAnalyzed: finalState.documentAnalyzed,
        trustScoreCalculated: finalState.trustScoreCalculated,
        documentUpdated: finalState.documentUpdated,
        userNotified: finalState.userNotified,
        auditLogCreated: finalState.auditLogCreated,
      })
    }

    // Saga failed - return error with partial state
    const partialState = saga.getState() as VerificationSagaState

    return Result.fail(
      new SagaFailedError(
        `Document verification saga failed: ${sagaResult.error.message}`,
        {
          sagaId: saga.sagaId,
          sagaName: 'DocumentVerificationSaga',
          partialState: {
            documentId: command.documentId,
            verificationId: partialState.verificationId,
            verificationCreated: partialState.verificationCreated,
            documentAnalyzed: partialState.documentAnalyzed,
            trustScoreCalculated: partialState.trustScoreCalculated,
            trustScore: partialState.trustScore,
            documentUpdated: partialState.documentUpdated,
            userNotified: partialState.userNotified,
            auditLogCreated: partialState.auditLogCreated,
          },
        }
      )
    )
  }
}

/**
 * Retry Document Verification Command
 *
 * Retries a failed document verification by re-running the saga
 * from the beginning or from a specific step.
 */
export class RetryDocumentVerificationCommand extends BaseCommand<VerifyDocumentWithSagaResult> {
  readonly commandType = 'document.retryVerification'

  constructor(
    readonly documentId: string,
    readonly requestingUserId: string,
    readonly requestedTier: VerificationTierType = 'ai_only',
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RetryDocumentVerificationCommand
 *
 * This handler allows retrying a failed verification. It resets the document
 * to pending state (if needed) and runs a new verification saga.
 */
export class RetryDocumentVerificationHandler
  implements ICommandHandler<RetryDocumentVerificationCommand, VerifyDocumentWithSagaResult>
{
  readonly handlesCommand = 'document.retryVerification'

  constructor(private readonly deps: VerifyDocumentWithSagaHandlerDeps) {}

  async execute(
    command: RetryDocumentVerificationCommand
  ): Promise<Result<VerifyDocumentWithSagaResult, ApplicationError>> {
    // 1. Validate document ID
    const docIdResult = DocumentId.create(command.documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID format'
        )
      )
    }

    // 2. Load document
    const documentResult = await this.deps.documentRepository.findById(docIdResult.value)
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Document not found: ${command.documentId}`
        )
      )
    }
    const document = documentResult.value

    // 3. Authorization check
    if (document.userId.value !== command.requestingUserId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to verify this document'
        )
      )
    }

    // 4. Check document can be retried
    if (document.status.isVerified()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Document is already verified'
        )
      )
    }

    // 5. Reset to pending if rejected (to allow retry)
    if (document.status.isRejected()) {
      // Note: In production, you might have a method like document.resetForRetry()
      // For now, we proceed with the saga which will handle the state appropriately
    }

    // 6. Execute DocumentVerificationSaga
    const sagaDeps: VerificationSagaDependencies = {
      verificationRepository: this.deps.verificationRepository,
      documentRepository: this.deps.documentRepository,
      userRepository: this.deps.userRepository,
      notificationRepository: this.deps.notificationRepository,
      auditLogRepository: this.deps.auditLogRepository,
      analysisService: this.deps.analysisService,
      trustScoreService: this.deps.trustScoreService,
      certificateService: this.deps.certificateService,
      notificationService: this.deps.notificationService,
    }

    const saga = createDocumentVerificationSaga(
      {
        userId: command.requestingUserId,
        documentId: command.documentId,
        documentType: document.documentType.value,
        requestedTier: command.requestedTier,
      },
      sagaDeps
    )

    const orchestrator = getSagaOrchestrator()
    const sagaResult = await orchestrator.execute(saga)

    if (Result.isOk(sagaResult)) {
      const finalState = sagaResult.value.finalState as VerificationSagaState
      const isVerified = (finalState.trustScore ?? 0) >= 60 && finalState.analysisResult?.isAuthentic === true

      return Result.ok({
        documentId: command.documentId,
        verificationId: finalState.verificationId ?? '',
        sagaId: saga.sagaId,
        isVerified,
        trustScore: finalState.trustScore,
        riskLevel: finalState.riskLevel,
        finalTier: finalState.finalTier,
        certificateId: finalState.certificateId,
        documentAnalyzed: finalState.documentAnalyzed,
        trustScoreCalculated: finalState.trustScoreCalculated,
        documentUpdated: finalState.documentUpdated,
        userNotified: finalState.userNotified,
        auditLogCreated: finalState.auditLogCreated,
      })
    }

    const partialState = saga.getState() as VerificationSagaState

    return Result.fail(
      new SagaFailedError(
        `Document verification retry failed: ${sagaResult.error.message}`,
        {
          sagaId: saga.sagaId,
          sagaName: 'DocumentVerificationSaga',
          partialState: {
            documentId: command.documentId,
            verificationId: partialState.verificationId,
            verificationCreated: partialState.verificationCreated,
            documentAnalyzed: partialState.documentAnalyzed,
            trustScoreCalculated: partialState.trustScoreCalculated,
            trustScore: partialState.trustScore,
            documentUpdated: partialState.documentUpdated,
            userNotified: partialState.userNotified,
            auditLogCreated: partialState.auditLogCreated,
          },
        }
      )
    )
  }
}
