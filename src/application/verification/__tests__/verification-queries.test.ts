/**
 * Verification Query Handler Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { GetVerificationByIdQuery, GetVerificationByIdHandler } from '../queries/get-verification-by-id'
import { GetDocumentVerificationsQuery, GetDocumentVerificationsHandler } from '../queries/get-document-verifications'
import { GetVerificationStatusQuery, GetVerificationStatusHandler } from '../queries/get-verification-status'
import { GetPendingReviewsQuery, GetPendingReviewsHandler } from '../queries/get-pending-reviews'
import { GetVerificationStatisticsQuery, GetVerificationStatisticsHandler } from '../queries/get-verification-statistics'
import { GetFraudSignalsQuery, GetFraudSignalsHandler } from '../queries/get-fraud-signals'
import { Result } from '@/domain/shared/types'
import { Verification } from '@/domain/verification/aggregates/verification'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IVerificationRepository, VerificationStatistics } from '@/domain/verification/repositories'

// Helper to create a mock verification
function createMockVerification(): Verification {
  const documentId = DocumentId.generate()
  const userId = UserId.generate()
  const tier = VerificationTier.AI_ONLY

  // Verification.create returns Verification directly, not Result
  return Verification.create({
    documentId,
    userId,
    tier,
  })
}

describe('Verification Query Handlers', () => {
  let mockRepository: IVerificationRepository
  let mockVerification: Verification
  let mockStatistics: VerificationStatistics

  beforeEach(() => {
    mockVerification = createMockVerification()

    mockStatistics = {
      total: 100,
      verified: 75,
      rejected: 10,
      pending: 10,
      expired: 5,
      averageTrustScore: 0.85,
      byTier: {
        ai_only: 50,
        bank_confirmed: 30,
        full: 20,
      },
      byRiskLevel: {
        low: 60,
        medium: 25,
        high: 10,
        critical: 5,
      },
    }

    // Create mock repository
    mockRepository = {
      findById: vi.fn().mockResolvedValue(mockVerification),
      findByDocumentId: vi.fn().mockResolvedValue([mockVerification]),
      findByUserId: vi.fn(),
      findAll: vi.fn(),
      findPendingReview: vi.fn().mockResolvedValue({
        items: [mockVerification],
        total: 1,
        page: 1,
        limit: 20,
        hasMore: false,
      }),
      findExpired: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
      exists: vi.fn(),
      count: vi.fn(),
      getStatistics: vi.fn().mockResolvedValue(mockStatistics),
    }
  })

  describe('GetVerificationByIdHandler', () => {
    let handler: GetVerificationByIdHandler

    beforeEach(() => {
      handler = new GetVerificationByIdHandler(mockRepository)
    })

    it('should return verification DTO for valid ID', async () => {
      const query = new GetVerificationByIdQuery(mockVerification.id.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id).toBe(mockVerification.id.value)
        expect(result.value.documentId).toBe(mockVerification.documentId.value)
        expect(result.value.userId).toBe(mockVerification.userId.value)
        expect(result.value.tier).toBe('ai_only')
      }
    })

    it('should return error for invalid ID format', async () => {
      const query = new GetVerificationByIdQuery('')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should return error when verification not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(null)
      const query = new GetVerificationByIdQuery('non-existent-id')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('verification.getById')
    })
  })

  describe('GetDocumentVerificationsHandler', () => {
    let handler: GetDocumentVerificationsHandler

    beforeEach(() => {
      handler = new GetDocumentVerificationsHandler(mockRepository)
    })

    it('should return verification summaries for valid document ID', async () => {
      const query = new GetDocumentVerificationsQuery(mockVerification.documentId.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveLength(1)
        expect(result.value[0].documentId).toBe(mockVerification.documentId.value)
      }
    })

    it('should return empty array when no verifications found', async () => {
      mockRepository.findByDocumentId = vi.fn().mockResolvedValue([])
      const query = new GetDocumentVerificationsQuery('doc-999')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveLength(0)
      }
    })

    it('should return error for invalid document ID', async () => {
      const query = new GetDocumentVerificationsQuery('')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('verification.getByDocument')
    })
  })

  describe('GetVerificationStatusHandler', () => {
    let handler: GetVerificationStatusHandler

    beforeEach(() => {
      handler = new GetVerificationStatusHandler(mockRepository)
    })

    it('should return verification status DTO', async () => {
      const query = new GetVerificationStatusQuery(mockVerification.id.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.verificationId).toBe(mockVerification.id.value)
        expect(result.value.documentId).toBe(mockVerification.documentId.value)
        expect(result.value.tier).toBe('ai_only')
        expect(typeof result.value.isComplete).toBe('boolean')
        expect(typeof result.value.isFailed).toBe('boolean')
        expect(typeof result.value.isPending).toBe('boolean')
      }
    })

    it('should return error when verification not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(null)
      const query = new GetVerificationStatusQuery('non-existent-id')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('verification.getStatus')
    })
  })

  describe('GetPendingReviewsHandler', () => {
    let handler: GetPendingReviewsHandler

    beforeEach(() => {
      handler = new GetPendingReviewsHandler(mockRepository)
    })

    it('should return paginated pending reviews', async () => {
      const query = new GetPendingReviewsQuery({ page: 1, limit: 20 })
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.items).toHaveLength(1)
        expect(result.value.total).toBe(1)
        expect(result.value.page).toBe(1)
        expect(result.value.limit).toBe(20)
      }
    })

    it('should use default pagination when not provided', async () => {
      const query = new GetPendingReviewsQuery()
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.findPendingReview).toHaveBeenCalledWith({ page: 1, limit: 20 })
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('verification.getPendingReviews')
    })
  })

  describe('GetVerificationStatisticsHandler', () => {
    let handler: GetVerificationStatisticsHandler

    beforeEach(() => {
      handler = new GetVerificationStatisticsHandler(mockRepository)
    })

    it('should return verification statistics', async () => {
      const query = new GetVerificationStatisticsQuery()
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.total).toBe(100)
        expect(result.value.verified).toBe(75)
        expect(result.value.rejected).toBe(10)
        expect(result.value.averageTrustScore).toBe(0.85)
        expect(result.value.byTier.ai_only).toBe(50)
        expect(result.value.byRiskLevel.critical).toBe(5)
      }
    })

    it('should filter by user ID when provided', async () => {
      const query = new GetVerificationStatisticsQuery(undefined, 'user-123')
      await handler.execute(query)

      expect(mockRepository.getStatistics).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: expect.anything(),
        })
      )
    })

    it('should filter by time range when provided', async () => {
      const timeRange = {
        from: '2024-01-01',
        to: '2024-12-31',
      }
      const query = new GetVerificationStatisticsQuery(timeRange)
      await handler.execute(query)

      expect(mockRepository.getStatistics).toHaveBeenCalledWith(
        expect.objectContaining({
          dateFrom: expect.any(Date),
          dateTo: expect.any(Date),
        })
      )
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('verification.getStatistics')
    })
  })

  describe('GetFraudSignalsHandler', () => {
    let handler: GetFraudSignalsHandler

    beforeEach(() => {
      handler = new GetFraudSignalsHandler(mockRepository)
    })

    it('should return fraud signals for verification', async () => {
      const query = new GetFraudSignalsQuery(mockVerification.id.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(Array.isArray(result.value)).toBe(true)
      }
    })

    it('should return error when verification not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(null)
      const query = new GetFraudSignalsQuery('non-existent-id')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should return error for invalid verification ID', async () => {
      const query = new GetFraudSignalsQuery('')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('verification.getFraudSignals')
    })
  })
})
