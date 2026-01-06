/**
 * Get Verification By ID Query Tests
 *
 * Example application layer test demonstrating how to test CQRS query handlers.
 * Follows Arrange-Act-Assert pattern with mock repository factories.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { GetVerificationByIdQuery, GetVerificationByIdHandler } from '../get-verification-by-id'
import { Result } from '@/domain/shared/types'
import { Verification } from '@/domain/verification/aggregates/verification'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { VerificationStatus } from '@/domain/verification/value-objects/verification-status'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// ============================================================================
// Test Constants
// ============================================================================

// Valid UUIDs for testing
const VALID_VERIFICATION_ID = '123e4567-e89b-42d3-a456-426614174001'
const VALID_DOCUMENT_ID = '123e4567-e89b-42d3-a456-426614174002'
const VALID_USER_ID = '123e4567-e89b-42d3-a456-426614174003'

// ============================================================================
// Mock Repository Factory
// ============================================================================

/**
 * Creates a mock verification repository with all methods stubbed.
 * Query handlers typically need read-only methods.
 */
function createMockVerificationRepository(): IVerificationRepository {
  return {
    findById: vi.fn(),
    findByDocumentId: vi.fn(),
    findByUserId: vi.fn(),
    findAll: vi.fn(),
    findPendingReview: vi.fn(),
    findExpired: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
    exists: vi.fn(),
    count: vi.fn(),
    getStatistics: vi.fn(),
  }
}

// ============================================================================
// Test Data Factories
// ============================================================================

/**
 * Create a mock Verification aggregate for testing.
 * Uses the reconstitute method to simulate loading from persistence.
 */
function createMockVerification(overrides: Partial<{
  id: string
  documentId: string
  userId: string
  tier: 'ai_only' | 'bank_confirmed' | 'full'
  status: 'pending' | 'in_progress' | 'ai_complete' | 'bank_complete' | 'identity_complete' | 'verified' | 'rejected' | 'expired'
  trustScore: number | null
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
}> = {}): Verification {
  const now = new Date()
  const id = overrides.id ?? VALID_VERIFICATION_ID
  const userId = overrides.userId ?? VALID_USER_ID

  return Verification.reconstitute({
    id: VerificationId.fromString(id),
    documentId: { value: overrides.documentId ?? VALID_DOCUMENT_ID },
    userId: UserId.fromTrusted(userId),
    tier: VerificationTier.fromString(overrides.tier ?? 'ai_only'),
    status: VerificationStatus.fromString(overrides.status ?? 'pending'),
    trustScore: overrides.trustScore !== undefined && overrides.trustScore !== null
      ? { value: overrides.trustScore, confidenceLevel: 'high' as const }
      : null,
    riskLevel: RiskLevel.fromString(overrides.riskLevel ?? 'low'),
    results: [],
    fraudSignals: [],
    rejectionReason: null,
    certificateId: null,
    expiresAt: null,
    audit: {
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId,
    },
    version: 1,
  })
}

// ============================================================================
// Tests
// ============================================================================

describe('GetVerificationByIdHandler', () => {
  let handler: GetVerificationByIdHandler
  let mockRepository: IVerificationRepository

  beforeEach(() => {
    // Arrange: Create fresh mock repository for each test
    mockRepository = createMockVerificationRepository()
    handler = new GetVerificationByIdHandler(mockRepository)
  })

  describe('successful query', () => {
    it('should return verification DTO when found', async () => {
      // Arrange
      const mockVerification = createMockVerification({
        id: VALID_VERIFICATION_ID,
        documentId: VALID_DOCUMENT_ID,
        userId: VALID_USER_ID,
        tier: 'ai_only',
        status: 'pending',
        riskLevel: 'low',
      })
      mockRepository.findById = vi.fn().mockResolvedValue(mockVerification)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id).toBe(VALID_VERIFICATION_ID)
        expect(result.value.documentId).toBe(VALID_DOCUMENT_ID)
        expect(result.value.userId).toBe(VALID_USER_ID)
        expect(result.value.tier).toBe('ai_only')
        expect(result.value.status).toBe('pending')
        expect(result.value.riskLevel).toBe('low')
      }
    })

    it('should return verified verification with trust score', async () => {
      // Arrange
      const mockVerification = createMockVerification({
        status: 'verified',
        trustScore: 85,
        riskLevel: 'low',
      })
      mockRepository.findById = vi.fn().mockResolvedValue(mockVerification)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('verified')
        expect(result.value.trustScore).toBe(85)
      }
    })

    it('should return rejected verification with risk level', async () => {
      // Arrange
      const mockVerification = createMockVerification({
        status: 'rejected',
        riskLevel: 'high',
      })
      mockRepository.findById = vi.fn().mockResolvedValue(mockVerification)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('rejected')
        expect(result.value.riskLevel).toBe('high')
      }
    })

    it('should include empty arrays for results and fraud signals', async () => {
      // Arrange
      const mockVerification = createMockVerification()
      mockRepository.findById = vi.fn().mockResolvedValue(mockVerification)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.results).toEqual([])
        expect(result.value.fraudSignals).toEqual([])
        expect(result.value.hasCriticalFraud).toBe(false)
      }
    })

    it('should map dates to ISO strings', async () => {
      // Arrange
      const mockVerification = createMockVerification()
      mockRepository.findById = vi.fn().mockResolvedValue(mockVerification)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        // createdAt should be an ISO date string
        expect(typeof result.value.createdAt).toBe('string')
        expect(result.value.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
      }
    })
  })

  describe('not found handling', () => {
    it('should return error when verification not found', async () => {
      // Arrange
      mockRepository.findById = vi.fn().mockResolvedValue(null)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toContain('Verification not found')
      }
    })

    it('should include verification ID in not found error message', async () => {
      // Arrange
      mockRepository.findById = vi.fn().mockResolvedValue(null)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.message).toContain(VALID_VERIFICATION_ID)
      }
    })
  })

  describe('validation errors', () => {
    it('should reject query with empty verification ID', async () => {
      // Arrange
      const query = new GetVerificationByIdQuery('')

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid verification ID')
      }
      expect(mockRepository.findById).not.toHaveBeenCalled()
    })

    it('should reject query with whitespace-only verification ID', async () => {
      // Arrange
      const query = new GetVerificationByIdQuery('   ')

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
      expect(mockRepository.findById).not.toHaveBeenCalled()
    })

    it('should reject query with invalid UUID format', async () => {
      // Arrange
      const query = new GetVerificationByIdQuery('invalid-uuid-format')

      // Act
      const result = await handler.execute(query)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
      expect(mockRepository.findById).not.toHaveBeenCalled()
    })
  })

  describe('handler metadata', () => {
    it('should have correct query type', () => {
      // Assert
      expect(handler.handlesQuery).toBe('verification.getById')
    })
  })

  describe('query properties', () => {
    it('should set query type correctly', () => {
      // Arrange & Act
      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Assert
      expect(query.queryType).toBe('verification.getById')
    })

    it('should store verification ID correctly', () => {
      // Arrange & Act
      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Assert
      expect(query.verificationId).toBe(VALID_VERIFICATION_ID)
    })

    it('should support optional correlation ID', () => {
      // Arrange & Act
      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID, 'correlation-123')

      // Assert
      expect(query.correlationId).toBe('correlation-123')
    })
  })

  describe('repository interaction', () => {
    it('should call repository with correct verification ID', async () => {
      // Arrange
      const mockVerification = createMockVerification()
      mockRepository.findById = vi.fn().mockResolvedValue(mockVerification)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      await handler.execute(query)

      // Assert
      expect(mockRepository.findById).toHaveBeenCalledTimes(1)
      const calledWith = (mockRepository.findById as ReturnType<typeof vi.fn>).mock.calls[0][0]
      expect(calledWith.value).toBe(VALID_VERIFICATION_ID.toLowerCase())
    })

    it('should only call findById once per query', async () => {
      // Arrange
      const mockVerification = createMockVerification()
      mockRepository.findById = vi.fn().mockResolvedValue(mockVerification)

      const query = new GetVerificationByIdQuery(VALID_VERIFICATION_ID)

      // Act
      await handler.execute(query)

      // Assert
      expect(mockRepository.findById).toHaveBeenCalledTimes(1)
    })
  })
})
