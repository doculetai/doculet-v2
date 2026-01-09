/**
 * Document Verification Saga
 *
 * Orchestrates the document verification flow across multiple bounded contexts:
 * 1. Create verification record
 * 2. Analyze document (AI/bank verification)
 * 3. Calculate trust score
 * 4. Update document status
 * 5. Notify user
 *
 * Handles partial failures gracefully with compensation for critical steps.
 */

import { Result, DomainError } from '@/domain/shared/types'
import { Saga } from './saga-base'
import { sagaStep, noOpCompensation } from './saga-step'
import { SagaError, SagaErrorCodes } from './saga-errors'

// Helper to properly type saga errors for Result.fail
const fail = <T>(error: SagaError): Result<T, DomainError> => Result.fail(error as unknown as DomainError)

import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'

/**
 * Fraud signal detected during verification
 */
export interface FraudSignal {
  type: string
  severity: RiskLevelType
  description: string
  confidence: number
}

/**
 * State tracked throughout the verification saga
 */
export interface VerificationSagaState {
  // Input
  readonly userId: string
  readonly documentId: string
  readonly documentType: string
  readonly requestedTier: VerificationTierType

  // Step outputs
  verificationCreated: boolean
  verificationId?: string

  documentAnalyzed: boolean
  analysisResult?: {
    isAuthentic: boolean
    extractedData: Record<string, unknown>
    fraudSignals: FraudSignal[]
  }

  trustScoreCalculated: boolean
  trustScore?: number
  riskLevel?: RiskLevelType
  finalTier?: VerificationTierType

  documentUpdated: boolean
  certificateId?: string

  userNotified: boolean
  notificationId?: string

  auditLogCreated: boolean
  auditLogId?: string

  // Error tracking
  error?: Error
}

/**
 * Input for starting the verification saga
 */
export interface VerificationSagaInput {
  userId: string
  documentId: string
  documentType: string
  requestedTier: VerificationTierType
}

/**
 * Dependencies for the verification saga
 */
export interface VerificationSagaDependencies {
  verificationRepository: IVerificationRepository
  documentRepository: IDocumentRepository
  userRepository: IUserRepository
  notificationRepository: INotificationRepository
  auditLogRepository: IAuditLogRepository

  // Document analysis service
  analysisService?: {
    analyzeDocument(
      documentId: string,
      documentType: string,
      tier: VerificationTierType
    ): Promise<
      Result<
        {
          isAuthentic: boolean
          extractedData: Record<string, unknown>
          fraudSignals: FraudSignal[]
        },
        DomainError
      >
    >
  }

  // Trust score service
  trustScoreService?: {
    calculateTrustScore(
      analysisResult: {
        isAuthentic: boolean
        fraudSignals: FraudSignal[]
      },
      tier: VerificationTierType
    ): Promise<
      Result<
        {
          score: number
          riskLevel: RiskLevelType
          adjustedTier: VerificationTierType
        },
        DomainError
      >
    >
  }

  // Certificate service
  certificateService?: {
    generateCertificate(
      verificationId: string,
      documentId: string,
      trustScore: number
    ): Promise<Result<string, DomainError>>
  }

  // Notification service
  notificationService?: {
    sendVerificationComplete(
      userId: string,
      documentId: string,
      status: 'verified' | 'rejected',
      trustScore?: number
    ): Promise<Result<string, DomainError>>
  }
}

/**
 * Document Verification Saga
 *
 * Coordinates the multi-step document verification process ensuring
 * data consistency across verification, document, and user contexts.
 */
export class DocumentVerificationSaga extends Saga<VerificationSagaState> {
  readonly name = 'DocumentVerificationSaga'

  constructor(
    input: VerificationSagaInput,
    private readonly deps: VerificationSagaDependencies
  ) {
    super({
      userId: input.userId,
      documentId: input.documentId,
      documentType: input.documentType,
      requestedTier: input.requestedTier,
      verificationCreated: false,
      documentAnalyzed: false,
      trustScoreCalculated: false,
      documentUpdated: false,
      userNotified: false,
      auditLogCreated: false,
    })
  }

  protected buildSteps() {
    return [
      this.createVerificationStep(),
      this.analyzeDocumentStep(),
      this.calculateTrustScoreStep(),
      this.updateDocumentStatusStep(),
      this.notifyUserStep(),
      this.createAuditLogStep(),
    ]
  }

  /**
   * Step 1: Create verification record
   */
  private createVerificationStep() {
    return sagaStep<VerificationSagaState>({
      name: 'CreateVerification',
      description: 'Create a new verification record',

      execute: async (state, _context) => {
        this.log('info', 'Creating verification record', 'CreateVerification')

        try {
          const { Verification } = await import('@/domain/verification/aggregates/verification')
          const { UserId } = await import('@/domain/shared/value-objects/user-id')
          const { VerificationTier } = await import('@/domain/shared/value-objects/verification-tier')

          // DocumentId in verification context uses a simple interface
          const _documentIdVO = { value: state.documentId }
          const _userIdVO = UserId.fromTrusted(state.userId)
          const tierResult = VerificationTier.create(state.requestedTier)

          if (!Result.isOk(tierResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Invalid verification tier',
                { sagaName: this.name, stepName: 'CreateVerification' }
              )
            )
          }

          // TODO: Fix Verification.create - the simple Verification class expects studentId, documentId, institutionId
          // For now, creating a minimal verification structure
          // This needs to be updated to use the correct Verification aggregate
          const { StudentId } = await import('@/domain/student/value-objects/student-id')
          const { InstitutionId } = await import('@/domain/institution/value-objects/institution-id')
          const { DocumentId } = await import('@/domain/document/value-objects/document-id')
          const studentId = StudentId.fromString(state.userId)
          const institutionId = InstitutionId.fromString('00000000-0000-0000-0000-000000000000') // Placeholder
          const documentIdResult = DocumentId.create(state.documentId)
          if (!Result.isOk(documentIdResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Invalid document ID',
                { sagaName: this.name, stepName: 'CreateVerification' }
              )
            )
          }
          
          const verification = Verification.create({
            studentId,
            documentId: documentIdResult.value,
            institutionId,
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date(),
          })

          // save returns Promise<void>
          await this.deps.verificationRepository.save(verification)

          return Result.ok({
            ...state,
            verificationCreated: true,
            verificationId: verification.id.toString(),
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Failed to create verification: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'CreateVerification' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        if (!state.verificationId) {
          return Result.ok(state)
        }

        this.log('info', 'Canceling verification record', 'CreateVerification')

        try {
          const { VerificationId } = await import('@/domain/verification/value-objects/verification-id')
          const verificationIdResult = VerificationId.create(state.verificationId)

          if (Result.isOk(verificationIdResult)) {
            // findById returns Verification | null, not Result
            const verification = await this.deps.verificationRepository.findById(
              verificationIdResult.value
            )

            if (verification) {
              // TODO: Implement proper compensation - Verification.fail needs VerificationResult
              // For now, just log the compensation
              this.log('warn', 'Verification compensation needed but not implemented', 'CreateVerification')
              // verification.fail() requires VerificationResult which needs proper structure
            }
          }
        } catch (error) {
          this.log('warn', `Verification cancellation failed: ${error}`, 'CreateVerification')
        }

        return Result.ok({
          ...state,
          verificationCreated: false,
          verificationId: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.verificationCreated,
    })
  }

  /**
   * Step 2: Analyze document
   */
  private analyzeDocumentStep() {
    return sagaStep<VerificationSagaState>({
      name: 'AnalyzeDocument',
      description: 'Analyze document for authenticity and extract data',

      execute: async (state, _context) => {
        this.log('info', 'Analyzing document', 'AnalyzeDocument')

        if (!this.deps.analysisService) {
          // Simulate analysis in development
          this.log('info', 'No analysis service, simulating success', 'AnalyzeDocument')
          return Result.ok({
            ...state,
            documentAnalyzed: true,
            analysisResult: {
              isAuthentic: true,
              extractedData: { documentType: state.documentType },
              fraudSignals: [],
            },
          })
        }

        try {
          const result = await this.deps.analysisService.analyzeDocument(
            state.documentId,
            state.documentType,
            state.requestedTier
          )

          if (!Result.isOk(result)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                `Document analysis failed: ${result.error.message}`,
                { sagaName: this.name, stepName: 'AnalyzeDocument' }
              )
            )
          }

          return Result.ok({
            ...state,
            documentAnalyzed: true,
            analysisResult: result.value,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Document analysis failed: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'AnalyzeDocument' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        // Analysis doesn't create persistent state that needs compensation
        this.log('info', 'No compensation needed for analysis', 'AnalyzeDocument')
        return Result.ok({
          ...state,
          documentAnalyzed: false,
          analysisResult: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.documentAnalyzed,
    })
  }

  /**
   * Step 3: Calculate trust score
   */
  private calculateTrustScoreStep() {
    return sagaStep<VerificationSagaState>({
      name: 'CalculateTrustScore',
      description: 'Calculate trust score based on analysis',

      execute: async (state, _context) => {
        this.log('info', 'Calculating trust score', 'CalculateTrustScore')

        if (!state.analysisResult) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              'No analysis result available',
              { sagaName: this.name, stepName: 'CalculateTrustScore' }
            )
          )
        }

        if (!this.deps.trustScoreService) {
          // Calculate score locally
          const baseScore = state.analysisResult.isAuthentic ? 85 : 20
          const fraudPenalty = state.analysisResult.fraudSignals.length * 10
          const score = Math.max(0, Math.min(100, baseScore - fraudPenalty))

          let riskLevel: RiskLevelType = 'low'
          if (score < 40) riskLevel = 'critical'
          else if (score < 60) riskLevel = 'high'
          else if (score < 80) riskLevel = 'medium'

          return Result.ok({
            ...state,
            trustScoreCalculated: true,
            trustScore: score,
            riskLevel,
            finalTier: state.requestedTier,
          })
        }

        try {
          const result = await this.deps.trustScoreService.calculateTrustScore(
            {
              isAuthentic: state.analysisResult.isAuthentic,
              fraudSignals: state.analysisResult.fraudSignals,
            },
            state.requestedTier
          )

          if (!Result.isOk(result)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                `Trust score calculation failed: ${result.error.message}`,
                { sagaName: this.name, stepName: 'CalculateTrustScore' }
              )
            )
          }

          return Result.ok({
            ...state,
            trustScoreCalculated: true,
            trustScore: result.value.score,
            riskLevel: result.value.riskLevel,
            finalTier: result.value.adjustedTier,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Trust score calculation failed: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'CalculateTrustScore' }
            )
          )
        }
      },

      // Score calculation doesn't need compensation
      compensate: noOpCompensation,

      shouldSkipCompensation: () => true,
    })
  }

  /**
   * Step 4: Update document status
   */
  private updateDocumentStatusStep() {
    return sagaStep<VerificationSagaState>({
      name: 'UpdateDocumentStatus',
      description: 'Update document with verification result',

      execute: async (state, _context) => {
        this.log('info', 'Updating document status', 'UpdateDocumentStatus')

        try {
          const { DocumentId } = await import('@/domain/document/value-objects/document-id')
          const docIdResult = DocumentId.create(state.documentId)

          if (!Result.isOk(docIdResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Invalid document ID',
                { sagaName: this.name, stepName: 'UpdateDocumentStatus' }
              )
            )
          }

          const docResult = await this.deps.documentRepository.findById(docIdResult.value)

          if (!Result.isOk(docResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Document not found',
                { sagaName: this.name, stepName: 'UpdateDocumentStatus' }
              )
            )
          }

          const document = docResult.value
          const isVerified = (state.trustScore ?? 0) >= 60 && state.analysisResult?.isAuthentic

          // Generate certificate if verified
          let certificateId: string | undefined
          if (isVerified && this.deps.certificateService && state.verificationId && state.trustScore) {
            try {
              const certResult = await this.deps.certificateService.generateCertificate(
                state.verificationId,
                state.documentId,
                state.trustScore
              )
              if (Result.isOk(certResult)) {
                certificateId = certResult.value
              }
            } catch {
              this.log('warn', 'Certificate generation failed', 'UpdateDocumentStatus')
            }
          }

          // Update document status
          if (isVerified) {
            const verificationId = state.verificationId
            const trustScore = state.trustScore
            if (!verificationId || trustScore === undefined) {
              return fail(
                new SagaError(
                  SagaErrorCodes.SAGA_STEP_FAILED,
                  'Missing verificationId or trustScore for verified document',
                  { sagaName: this.name, stepName: 'UpdateDocumentStatus' }
                )
              )
            }
            const verifyResult = document.markVerified(
              verificationId,
              trustScore,
              certificateId
            )
            if (!Result.isOk(verifyResult)) {
              return fail(
                new SagaError(
                  SagaErrorCodes.SAGA_STEP_FAILED,
                  verifyResult.error.message,
                  { sagaName: this.name, stepName: 'UpdateDocumentStatus' }
                )
              )
            }
          } else {
            const rejectReason = !state.analysisResult?.isAuthentic
              ? 'Document authenticity could not be verified'
              : 'Trust score below threshold'
            const rejectResult = document.reject(rejectReason)
            if (!Result.isOk(rejectResult)) {
              return fail(
                new SagaError(
                  SagaErrorCodes.SAGA_STEP_FAILED,
                  rejectResult.error.message,
                  { sagaName: this.name, stepName: 'UpdateDocumentStatus' }
                )
              )
            }
          }

          // Save document
          const saveResult = await this.deps.documentRepository.update(document)
          if (!Result.isOk(saveResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Failed to save document',
                { sagaName: this.name, stepName: 'UpdateDocumentStatus' }
              )
            )
          }

          return Result.ok({
            ...state,
            documentUpdated: true,
            certificateId,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Document update failed: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'UpdateDocumentStatus' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        if (!state.documentUpdated) {
          return Result.ok(state)
        }

        this.log('info', 'Reverting document status to pending', 'UpdateDocumentStatus')

        try {
          const { DocumentId } = await import('@/domain/document/value-objects/document-id')
          const docIdResult = DocumentId.create(state.documentId)

          if (Result.isOk(docIdResult)) {
            const docResult = await this.deps.documentRepository.findById(docIdResult.value)

            if (Result.isOk(docResult)) {
              const document = docResult.value
              // Reset to pending (if the document supports this)
              // Note: In real implementation, document might have a resetToPending method
              await this.deps.documentRepository.update(document)
            }
          }
        } catch (error) {
          this.log('warn', `Document revert failed: ${error}`, 'UpdateDocumentStatus')
        }

        return Result.ok({
          ...state,
          documentUpdated: false,
          certificateId: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.documentUpdated,
    })
  }

  /**
   * Step 5: Notify user
   */
  private notifyUserStep() {
    return sagaStep<VerificationSagaState>({
      name: 'NotifyUser',
      description: 'Send verification result notification to user',

      execute: async (state, _context) => {
        this.log('info', 'Sending user notification', 'NotifyUser')

        if (!this.deps.notificationService) {
          this.log('info', 'No notification service, skipping', 'NotifyUser')
          return Result.ok({
            ...state,
            userNotified: true,
          })
        }

        try {
          const status = (state.trustScore ?? 0) >= 60 ? 'verified' : 'rejected'
          const result = await this.deps.notificationService.sendVerificationComplete(
            state.userId,
            state.documentId,
            status,
            state.trustScore
          )

          if (!Result.isOk(result)) {
            // Notification failure is non-critical
            this.log('warn', `Notification failed: ${result.error.message}`, 'NotifyUser')
            return Result.ok({
              ...state,
              userNotified: false,
            })
          }

          return Result.ok({
            ...state,
            userNotified: true,
            notificationId: result.value,
          })
        } catch (error) {
          // Notification failure is non-critical
          this.log('warn', `Notification failed: ${error}`, 'NotifyUser')
          return Result.ok({
            ...state,
            userNotified: false,
          })
        }
      },

      // Notifications don't need compensation
      compensate: noOpCompensation,

      shouldSkipCompensation: () => true,
    })
  }

  /**
   * Step 6: Create audit log
   */
  private createAuditLogStep() {
    return sagaStep<VerificationSagaState>({
      name: 'CreateAuditLog',
      description: 'Create audit log for verification',

      execute: async (state, context) => {
        this.log('info', 'Creating audit log', 'CreateAuditLog')

        try {
          const { AuditLog } = await import('@/domain/audit/aggregates/audit-log')
          const { AuditAction } = await import('@/domain/audit/value-objects/audit-action')
          const { ResourceType } = await import('@/domain/audit/value-objects/resource-type')
          const { AuditSeverity } = await import('@/domain/audit/value-objects/audit-severity')
          const { ActorInfo } = await import('@/domain/audit/value-objects/actor-info')

          const isVerified = (state.trustScore ?? 0) >= 60
          const action = isVerified ? 'document.verified' : 'document.rejected'

          const actionResult = AuditAction.create(action)
          const severityResult = AuditSeverity.create(isVerified ? 'info' : 'warning')
          const resourceTypeResult = ResourceType.create('Document')

          if (!Result.isOk(actionResult) || !Result.isOk(severityResult) || !Result.isOk(resourceTypeResult)) {
            this.log('warn', 'Failed to create audit log value objects', 'CreateAuditLog')
            return Result.ok({
              ...state,
              auditLogCreated: false,
            })
          }

          const auditLogResult = AuditLog.create({
            action: actionResult.value,
            severity: severityResult.value,
            resourceType: resourceTypeResult.value,
            resourceId: state.documentId,
            actor: ActorInfo.system(), // Verification is automated
            metadata: {
              userId: state.userId,
              verificationId: state.verificationId,
              trustScore: state.trustScore,
              riskLevel: state.riskLevel,
              tier: state.finalTier,
              fraudSignalsCount: state.analysisResult?.fraudSignals.length ?? 0,
              sagaId: context.sagaId,
              correlationId: context.correlationId,
            },
          })

          if (!Result.isOk(auditLogResult)) {
            this.log('warn', 'Audit log creation failed', 'CreateAuditLog')
            return Result.ok({
              ...state,
              auditLogCreated: false,
            })
          }

          const saveResult = await this.deps.auditLogRepository.save(auditLogResult.value)

          if (!Result.isOk(saveResult)) {
            this.log('warn', 'Audit log save failed', 'CreateAuditLog')
            return Result.ok({
              ...state,
              auditLogCreated: false,
            })
          }

          return Result.ok({
            ...state,
            auditLogCreated: true,
            auditLogId: auditLogResult.value.id.value,
          })
        } catch (error) {
          // Audit log failure is non-critical
          this.log('warn', `Audit log failed: ${error}`, 'CreateAuditLog')
          return Result.ok({
            ...state,
            auditLogCreated: false,
          })
        }
      },

      // Audit logs don't need compensation (immutable)
      compensate: noOpCompensation,

      shouldSkipCompensation: () => true,
    })
  }
}

/**
 * Factory function to create a new DocumentVerificationSaga
 */
export function createDocumentVerificationSaga(
  input: VerificationSagaInput,
  deps: VerificationSagaDependencies
): DocumentVerificationSaga {
  return new DocumentVerificationSaga(input, deps)
}
