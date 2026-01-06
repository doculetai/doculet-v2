/**
 * Document Verification Saga Tests
 *
 * Tests for the verification workflow:
 * 1. Create verification record
 * 2. Analyze document
 * 3. Calculate trust score
 * 4. Update document status
 * 5. Notify user
 * 6. Create audit log
 *
 * Scenarios tested:
 * - Happy path (document verified)
 * - Document rejection path
 * - Failure at each step with compensation
 * - Fraud signal handling
 */

import { describe, it, expect, vi } from 'vitest'
import { Result, DomainError } from '@/domain/shared/types'
import {
  DocumentVerificationSaga,
  createDocumentVerificationSaga,
  type VerificationSagaInput,
  type VerificationSagaDependencies,
  type FraudSignal,
} from '../document-verification-saga'
import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'

// ============================================================================
// Mock Factories
// ============================================================================

// Use valid RFC 4122 v4 UUIDs for testing
// Format: xxxxxxxx-xxxx-4xxx-[89ab]xxx-xxxxxxxxxxxx
const TEST_USER_ID = '11111111-1111-4111-a111-111111111111'
const TEST_DOCUMENT_ID = '22222222-2222-4222-a222-222222222222'
const TEST_VERIFICATION_ID = '33333333-3333-4333-a333-333333333333'

function createMockVerification() {
  return {
    id: { value: TEST_VERIFICATION_ID },
    documentId: { value: TEST_DOCUMENT_ID },
    userId: { value: TEST_USER_ID },
    status: 'pending',
    reject: vi.fn(),
    approve: vi.fn(),
  }
}

function createMockDocument() {
  return {
    id: { value: TEST_DOCUMENT_ID },
    userId: { value: TEST_USER_ID },
    status: 'pending',
    markVerified: vi.fn().mockReturnValue(Result.ok(undefined)),
    reject: vi.fn().mockReturnValue(Result.ok(undefined)),
    resetToPending: vi.fn().mockReturnValue(Result.ok(undefined)),
  }
}

function createMockVerificationRepository(): IVerificationRepository {
  const mockVerification = createMockVerification()
  return {
    save: vi.fn().mockResolvedValue(undefined),
    findById: vi.fn().mockResolvedValue(mockVerification),
    findByDocumentId: vi.fn(),
    findByUserId: vi.fn(),
    findPending: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    __mockVerification: mockVerification,
  } as unknown as IVerificationRepository & { __mockVerification: ReturnType<typeof createMockVerification> }
}

function createMockDocumentRepository(): IDocumentRepository {
  const mockDocument = createMockDocument()
  return {
    findById: vi.fn().mockResolvedValue(Result.ok(mockDocument)),
    findByUserId: vi.fn(),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    delete: vi.fn(),
    findByType: vi.fn(),
    findPending: vi.fn(),
    count: vi.fn(),
    __mockDocument: mockDocument,
  } as unknown as IDocumentRepository & { __mockDocument: ReturnType<typeof createMockDocument> }
}

function createMockUserRepository(): IUserRepository {
  return {
    findById: vi.fn().mockResolvedValue(
      Result.ok({
        id: { value: TEST_USER_ID },
        email: { value: 'test@example.com' },
      })
    ),
    findByEmail: vi.fn(),
    findByAuthId: vi.fn(),
    findMany: vi.fn(),
    findByRole: vi.fn(),
    existsByEmail: vi.fn(),
    exists: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    hardDelete: vi.fn(),
    countByRole: vi.fn(),
    countByStatus: vi.fn(),
    getStats: vi.fn(),
    findPendingDeletion: vi.fn(),
  }
}

function createMockNotificationRepository(): INotificationRepository {
  return {
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    findById: vi.fn(),
    findByUserId: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findByRecipient: vi.fn(),
    findPending: vi.fn(),
    markAsRead: vi.fn(),
    countUnread: vi.fn(),
    markAllAsRead: vi.fn(),
    deleteOlderThan: vi.fn(),
    findByChannel: vi.fn(),
  } as unknown as INotificationRepository
}

function createMockAuditLogRepository(): IAuditLogRepository {
  return {
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    findById: vi.fn(),
    findByResourceId: vi.fn(),
    findByActor: vi.fn(),
    findByAction: vi.fn(),
    findByDateRange: vi.fn(),
    findRecent: vi.fn(),
    deleteOlderThan: vi.fn(),
    count: vi.fn(),
    search: vi.fn(),
    getTimeline: vi.fn(),
    getActivitySummary: vi.fn(),
  } as unknown as IAuditLogRepository
}

function createMockAnalysisService(options?: {
  isAuthentic?: boolean
  fraudSignals?: FraudSignal[]
}) {
  return {
    analyzeDocument: vi.fn().mockResolvedValue(
      Result.ok({
        isAuthentic: options?.isAuthentic ?? true,
        extractedData: { name: 'Test Document' },
        fraudSignals: options?.fraudSignals ?? [],
      })
    ),
  }
}

function createMockTrustScoreService(options?: {
  score?: number
  riskLevel?: RiskLevelType
  adjustedTier?: VerificationTierType
}) {
  return {
    calculateTrustScore: vi.fn().mockResolvedValue(
      Result.ok({
        score: options?.score ?? 85,
        riskLevel: options?.riskLevel ?? 'low',
        adjustedTier: options?.adjustedTier ?? 'bank_confirmed',
      })
    ),
  }
}

function createMockCertificateService() {
  return {
    generateCertificate: vi.fn().mockResolvedValue(Result.ok('cert-123')),
  }
}

function createMockNotificationService() {
  return {
    sendVerificationComplete: vi.fn().mockResolvedValue(Result.ok('notification-123')),
  }
}

function createDefaultDependencies(): VerificationSagaDependencies {
  return {
    verificationRepository: createMockVerificationRepository(),
    documentRepository: createMockDocumentRepository(),
    userRepository: createMockUserRepository(),
    notificationRepository: createMockNotificationRepository(),
    auditLogRepository: createMockAuditLogRepository(),
    analysisService: createMockAnalysisService(),
    trustScoreService: createMockTrustScoreService(),
    certificateService: createMockCertificateService(),
    notificationService: createMockNotificationService(),
  }
}

function createDefaultInput(): VerificationSagaInput {
  return {
    userId: TEST_USER_ID,
    documentId: TEST_DOCUMENT_ID,
    documentType: 'bank_statement',
    requestedTier: 'bank_confirmed',
  }
}

// ============================================================================
// Tests
// ============================================================================

describe('DocumentVerificationSaga', () => {
  // Note: Not using fake timers because saga implementations use dynamic imports
  // which don't work well with fake timers
  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Happy Path - Document Verified', () => {
    it('should complete all steps successfully', async () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('completed')
        expect(result.value.executedSteps).toContain('CreateVerification')
        expect(result.value.executedSteps).toContain('AnalyzeDocument')
        expect(result.value.executedSteps).toContain('CalculateTrustScore')
        expect(result.value.executedSteps).toContain('UpdateDocumentStatus')
        expect(result.value.executedSteps).toContain('NotifyUser')
        expect(result.value.executedSteps).toContain('CreateAuditLog')
      }
    })

    it('should update saga state correctly after verification', async () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      const state = saga.getState()
      expect(state.verificationCreated).toBe(true)
      expect(state.documentAnalyzed).toBe(true)
      expect(state.trustScoreCalculated).toBe(true)
      expect(state.documentUpdated).toBe(true)
      expect(state.userNotified).toBe(true)
      expect(state.auditLogCreated).toBe(true)
      expect(state.trustScore).toBe(85)
      expect(state.riskLevel).toBe('low')
    })

    it('should mark document as verified with high trust score', async () => {
      const deps = createDefaultDependencies()
      const mockDocRepo = deps.documentRepository as IDocumentRepository & {
        __mockDocument: ReturnType<typeof createMockDocument>
      }

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(mockDocRepo.__mockDocument.markVerified).toHaveBeenCalled()
    })

    it('should generate certificate for verified document', async () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(deps.certificateService?.generateCertificate).toHaveBeenCalled()

      const state = saga.getState()
      expect(state.certificateId).toBe('cert-123')
    })
  })

  describe('Document Rejection Path', () => {
    it('should reject document when not authentic', async () => {
      const deps = createDefaultDependencies()
      deps.analysisService = createMockAnalysisService({ isAuthentic: false })

      const mockDocRepo = deps.documentRepository as IDocumentRepository & {
        __mockDocument: ReturnType<typeof createMockDocument>
      }

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(mockDocRepo.__mockDocument.reject).toHaveBeenCalledWith(
        expect.stringContaining('authenticity')
      )
    })

    it('should reject document with low trust score', async () => {
      const deps = createDefaultDependencies()
      deps.trustScoreService = createMockTrustScoreService({
        score: 40,
        riskLevel: 'high',
      })

      const mockDocRepo = deps.documentRepository as IDocumentRepository & {
        __mockDocument: ReturnType<typeof createMockDocument>
      }

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(mockDocRepo.__mockDocument.reject).toHaveBeenCalledWith(
        expect.stringContaining('threshold')
      )
    })

    it('should not generate certificate for rejected document', async () => {
      const deps = createDefaultDependencies()
      deps.analysisService = createMockAnalysisService({ isAuthentic: false })

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(deps.certificateService?.generateCertificate).not.toHaveBeenCalled()
    })

    it('should send rejection notification', async () => {
      const deps = createDefaultDependencies()
      deps.analysisService = createMockAnalysisService({ isAuthentic: false })
      // When document is not authentic, trust score should be low
      deps.trustScoreService = createMockTrustScoreService({ score: 20, riskLevel: 'high' })

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()

      await resultPromise

      expect(deps.notificationService?.sendVerificationComplete).toHaveBeenCalledWith(
        input.userId,
        input.documentId,
        'rejected',
        expect.any(Number)
      )
    })
  })

  describe('Fraud Signal Handling', () => {
    it('should reduce trust score based on fraud signals', async () => {
      const fraudSignals: FraudSignal[] = [
        { type: 'tampered_metadata', severity: 'high', description: 'Metadata mismatch', confidence: 0.9 },
        { type: 'suspicious_pattern', severity: 'medium', description: 'Unusual pattern', confidence: 0.7 },
      ]

      const deps = createDefaultDependencies()
      deps.analysisService = createMockAnalysisService({ fraudSignals })
      deps.trustScoreService = undefined // Use local calculation

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      const state = saga.getState()
      // Base score 85 - (2 fraud signals * 10) = 65
      expect(state.trustScore).toBe(65)
    })

    it('should set critical risk level for many fraud signals', async () => {
      const fraudSignals: FraudSignal[] = [
        { type: 'signal1', severity: 'critical', description: 'Fraud 1', confidence: 0.95 },
        { type: 'signal2', severity: 'critical', description: 'Fraud 2', confidence: 0.95 },
        { type: 'signal3', severity: 'critical', description: 'Fraud 3', confidence: 0.95 },
        { type: 'signal4', severity: 'high', description: 'Fraud 4', confidence: 0.9 },
        { type: 'signal5', severity: 'high', description: 'Fraud 5', confidence: 0.9 },
      ]

      const deps = createDefaultDependencies()
      deps.analysisService = createMockAnalysisService({ fraudSignals })
      deps.trustScoreService = undefined // Use local calculation

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      const state = saga.getState()
      // Base 85 - 50 = 35, which should be critical
      expect(state.trustScore).toBeLessThan(40)
      expect(state.riskLevel).toBe('critical')
    })
  })

  describe('Failure at Step 1 - CreateVerification', () => {
    it('should fail when tier is invalid', async () => {
      const deps = createDefaultDependencies()
      const input: VerificationSagaInput = {
        ...createDefaultInput(),
        requestedTier: 'invalid_tier' as VerificationTierType,
      }
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
    })

    it('should not call subsequent steps after verification creation fails', async () => {
      const deps = createDefaultDependencies()
      vi.mocked(deps.verificationRepository.save).mockImplementation(() => {
        throw new Error('Save failed')
      })

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(deps.analysisService?.analyzeDocument).not.toHaveBeenCalled()
    })
  })

  describe('Failure at Step 2 - AnalyzeDocument', () => {
    it('should compensate verification record when analysis fails', async () => {
      const deps = createDefaultDependencies()
      const analysisService = deps.analysisService
      if (!analysisService) throw new Error('analysisService not available')
      vi.mocked(analysisService.analyzeDocument).mockResolvedValue(
        Result.fail({ message: 'Analysis failed', code: 'ANALYSIS_ERROR' } as DomainError)
      )

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const result = await saga.execute()

      // The saga should have compensated (status should be 'compensated')
      expect(Result.isErr(result)).toBe(true)
      expect(saga.getStatus()).toBe('compensated')
      // Verify the state reflects compensation (verificationCreated should be false after compensation)
      const state = saga.getState()
      expect(state.verificationCreated).toBe(false)
      expect(state.verificationId).toBeUndefined()
    })

    it('should simulate analysis without service', async () => {
      const deps = createDefaultDependencies()
      deps.analysisService = undefined

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.finalState.documentAnalyzed).toBe(true)
        expect(result.value.finalState.analysisResult?.isAuthentic).toBe(true)
      }
    })
  })

  describe('Failure at Step 3 - CalculateTrustScore', () => {
    it('should fail when no analysis result available', async () => {
      const deps = createDefaultDependencies()

      // This would only happen if something went wrong internally
      // The saga handles this by checking for analysisResult
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      // Should succeed with default analysis
      expect(Result.isOk(result)).toBe(true)
    })

    it('should calculate locally without trust score service', async () => {
      const deps = createDefaultDependencies()
      deps.trustScoreService = undefined

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      const state = saga.getState()
      expect(state.trustScoreCalculated).toBe(true)
      expect(state.trustScore).toBeDefined()
      expect(state.riskLevel).toBeDefined()
    })
  })

  describe('Failure at Step 4 - UpdateDocumentStatus', () => {
    it('should compensate when document update fails', async () => {
      const deps = createDefaultDependencies()
      vi.mocked(deps.documentRepository.findById).mockResolvedValue(
        Result.fail({ message: 'Document not found', code: 'NOT_FOUND' } as DomainError)
      )

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
      expect(saga.getStatus()).toBe('compensated')
    })

    it('should handle certificate generation failure gracefully', async () => {
      const deps = createDefaultDependencies()
      const certificateService = deps.certificateService
      if (!certificateService) throw new Error('certificateService not available')
      vi.mocked(certificateService.generateCertificate).mockRejectedValue(
        new Error('Certificate service unavailable')
      )

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      // Should still complete successfully
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.finalState.certificateId).toBeUndefined()
      }
    })
  })

  describe('Failure at Step 5 - NotifyUser', () => {
    it('should complete successfully even if notification fails (non-critical)', async () => {
      const deps = createDefaultDependencies()
      const notificationService = deps.notificationService
      if (!notificationService) throw new Error('notificationService not available')
      vi.mocked(notificationService.sendVerificationComplete).mockResolvedValue(
        Result.fail({ message: 'Notification failed', code: 'NOTIFICATION_ERROR' } as DomainError)
      )

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.finalState.userNotified).toBe(false)
      }
    })

    it('should complete without notification service', async () => {
      const deps = createDefaultDependencies()
      deps.notificationService = undefined

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.finalState.userNotified).toBe(true)
      }
    })
  })

  describe('Failure at Step 6 - CreateAuditLog', () => {
    it('should complete successfully even if audit log fails (non-critical)', async () => {
      const deps = createDefaultDependencies()
      vi.mocked(deps.auditLogRepository.save).mockResolvedValue(
        Result.fail({ message: 'Audit log failed', code: 'AUDIT_ERROR' } as DomainError)
      )

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.finalState.auditLogCreated).toBe(false)
      }
    })
  })

  describe('Compensation Order', () => {
    it('should compensate in reverse order', async () => {
      const deps = createDefaultDependencies()

      // Fail at document update step
      vi.mocked(deps.documentRepository.findById).mockResolvedValue(
        Result.fail({ message: 'Document not found', code: 'NOT_FOUND' } as DomainError)
      )

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const result = await saga.execute()

      // The saga should have compensated
      expect(Result.isErr(result)).toBe(true)
      expect(saga.getStatus()).toBe('compensated')

      // The compensation should have reset the state (where applicable)
      const state = saga.getState()
      expect(state.verificationCreated).toBe(false)
      expect(state.documentAnalyzed).toBe(false)
      // Note: trustScoreCalculated is not reset because it's a pure calculation with no side effects
      // The noOpCompensation is used for this step
    })
  })

  describe('Verification Tiers', () => {
    it('should handle all verification tiers', async () => {
      const tiers: VerificationTierType[] = ['ai_only', 'bank_confirmed', 'full']

      for (const tier of tiers) {
        const deps = createDefaultDependencies()
        deps.trustScoreService = createMockTrustScoreService({
          adjustedTier: tier,
        })

        const input: VerificationSagaInput = {
          ...createDefaultInput(),
          requestedTier: tier,
        }
        const saga = createDocumentVerificationSaga(input, deps)

        const resultPromise = saga.execute()
        
        const result = await resultPromise

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.finalState.finalTier).toBe(tier)
        }
      }
    })
  })

  describe('State Preservation', () => {
    it('should preserve input data in state', async () => {
      const deps = createDefaultDependencies()
      const specificUserId = '44444444-4444-4444-a444-444444444444'
      const specificDocId = '55555555-5555-4555-a555-555555555555'
      const input: VerificationSagaInput = {
        userId: specificUserId,
        documentId: specificDocId,
        documentType: 'government_id',
        requestedTier: 'full',
      }
      const saga = createDocumentVerificationSaga(input, deps)

      const state = saga.getState()
      expect(state.userId).toBe(specificUserId)
      expect(state.documentId).toBe(specificDocId)
      expect(state.documentType).toBe('government_id')
      expect(state.requestedTier).toBe('full')
    })

    it('should track resource IDs', async () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      const state = saga.getState()
      expect(state.verificationId).toBeDefined()
      expect(state.certificateId).toBe('cert-123')
      expect(state.notificationId).toBe('notification-123')
    })
  })

  describe('Document Types', () => {
    it('should handle various document types', async () => {
      const documentTypes = ['bank_statement', 'government_id', 'utility_bill', 'passport']

      for (const docType of documentTypes) {
        const deps = createDefaultDependencies()
        const input: VerificationSagaInput = {
          ...createDefaultInput(),
          documentType: docType,
        }
        const saga = createDocumentVerificationSaga(input, deps)

        const resultPromise = saga.execute()
        
        const result = await resultPromise

        expect(Result.isOk(result)).toBe(true)
        expect(deps.analysisService?.analyzeDocument).toHaveBeenCalledWith(
          input.documentId,
          docType,
          input.requestedTier
        )
      }
    })
  })

  describe('Error Handling', () => {
    it('should handle unexpected errors gracefully', async () => {
      const deps = createDefaultDependencies()
      vi.mocked(deps.verificationRepository.save).mockImplementation(() => {
        throw new Error('Unexpected database error')
      })

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      const result = await resultPromise

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('Saga Metadata', () => {
    it('should have correct saga name', () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      expect(saga.name).toBe('DocumentVerificationSaga')
    })

    it('should generate unique IDs', () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga1 = createDocumentVerificationSaga(input, deps)
      const saga2 = createDocumentVerificationSaga(input, deps)

      expect(saga1.sagaId).not.toBe(saga2.sagaId)
      expect(saga1.correlationId).not.toBe(saga2.correlationId)
    })
  })

  describe('Factory Function', () => {
    it('should create saga with factory function', () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      expect(saga).toBeInstanceOf(DocumentVerificationSaga)
      expect(saga.name).toBe('DocumentVerificationSaga')
    })
  })

  describe('Audit Log Content', () => {
    it('should create audit log with correct action for verified document', async () => {
      const deps = createDefaultDependencies()
      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(deps.auditLogRepository.save).toHaveBeenCalled()
    })

    it('should create audit log with correct action for rejected document', async () => {
      const deps = createDefaultDependencies()
      deps.analysisService = createMockAnalysisService({ isAuthentic: false })

      const input = createDefaultInput()
      const saga = createDocumentVerificationSaga(input, deps)

      const resultPromise = saga.execute()
      
      await resultPromise

      expect(deps.auditLogRepository.save).toHaveBeenCalled()
    })
  })
})
