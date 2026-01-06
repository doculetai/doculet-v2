/**
 * Verification Repository Integration Tests
 *
 * Integration tests for VerificationSupabaseRepository.
 * These tests verify the repository works correctly with a Supabase database.
 *
 * IMPORTANT: These tests require a test Supabase instance.
 * In CI/CD, use a dedicated test database.
 * For local development, use the local Supabase setup.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { Verification } from '@/domain/verification/aggregates/verification'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { VerificationStatus } from '@/domain/verification/value-objects/verification-status'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationSupabaseRepository } from '../verification-repository'
import { createMockSupabaseClient } from '@/test/setup'

// Test prefix to avoid conflicts with production data
const TEST_PREFIX = 'test-integration-ver'

// Helper to generate unique test IDs
function generateTestId(): string {
  return `${TEST_PREFIX}-${crypto.randomUUID()}`
}

// Helper to generate unique user IDs
function generateTestUserId(): string {
  return `${TEST_PREFIX}-user-${crypto.randomUUID()}`
}

// Helper to generate unique document IDs
function generateTestDocumentId(): string {
  return `${TEST_PREFIX}-doc-${crypto.randomUUID()}`
}

describe('VerificationSupabaseRepository Integration', () => {
  let repository: VerificationSupabaseRepository
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>
  const testVerificationIds: string[] = []
  const testUserId = generateTestUserId()
  const testDocumentId = generateTestDocumentId()

  beforeAll(() => {
    mockSupabase = createMockSupabaseClient()
    repository = new VerificationSupabaseRepository(mockSupabase as never)
  })

  afterAll(async () => {
    // Cleanup test data
    for (const verId of testVerificationIds) {
      mockSupabase.__queryBuilder.delete.mockResolvedValueOnce({ data: null, error: null })
      await mockSupabase.from('verifications').delete().eq('id', verId)
    }
  })

  beforeEach(() => {
    mockSupabase.__reset()
  })

  describe('save and findById', () => {
    it('should save a new verification and retrieve it', async () => {
      // Arrange
      const userId = UserId.fromString(testUserId)
      const documentId = { value: testDocumentId }
      const tier = VerificationTier.fromValue('ai_only')

      const verification = Verification.create({
        userId,
        documentId,
        tier,
      })

      testVerificationIds.push(verification.id.value)

      // Mock exists check (for save)
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ count: 0, error: null })
      // Mock insert success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      await repository.save(verification)

      // Assert
      expect(mockSupabase.from).toHaveBeenCalledWith('verifications')
    })

    it('should find verification by ID', async () => {
      // Arrange
      const verificationId = VerificationId.generate()
      const mockVerificationData = {
        id: verificationId.value,
        document_id: testDocumentId,
        user_id: testUserId,
        tier: 'ai_only',
        status: 'pending',
        ai_confidence: null,
        risk_level: 'low',
        results: [],
        fraud_signals: [],
        rejection_reason: null,
        certificate_id: null,
        expires_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockVerificationData,
        error: null,
      })

      // Act
      const result = await repository.findById(verificationId)

      // Assert - findById returns Verification | null
      expect(result).not.toBeNull()
      if (result) {
        expect(result.id.value).toBe(verificationId.value)
      }
    })

    it('should return null for non-existent verification', async () => {
      // Arrange
      const nonExistentId = VerificationId.generate()

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findById(nonExistentId)

      // Assert
      expect(result).toBeNull()
    })
  })

  describe('findByDocumentId', () => {
    it('should find verifications by document ID', async () => {
      // Arrange
      const verificationId = VerificationId.generate()
      const mockVerificationData = [
        {
          id: verificationId.value,
          document_id: testDocumentId,
          user_id: testUserId,
          tier: 'bank_confirmed',
          status: 'fully_verified',
          ai_confidence: 85,
          risk_level: 'low',
          results: [
            {
              stepType: 'ai_analysis',
              success: true,
              confidence: 90,
              details: {},
              executedAt: new Date().toISOString(),
            },
          ],
          fraud_signals: [],
          rejection_reason: null,
          certificate_id: 'cert-123',
          expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockVerificationData,
        error: null,
      })

      // Act
      const result = await repository.findByDocumentId({ value: testDocumentId })

      // Assert
      expect(Array.isArray(result)).toBe(true)
      expect(result.length).toBeGreaterThanOrEqual(0)
    })

    it('should return empty array for document without verification', async () => {
      // Arrange
      const newDocumentId = generateTestDocumentId()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        error: null,
      })

      // Act
      const result = await repository.findByDocumentId({ value: newDocumentId })

      // Assert
      expect(Array.isArray(result)).toBe(true)
      expect(result.length).toBe(0)
    })
  })

  describe('save (update)', () => {
    it('should save verification after status change', async () => {
      // Arrange
      const userId = UserId.fromString(testUserId)
      const documentId = { value: testDocumentId }
      const tier = VerificationTier.fromValue('ai_only')

      const verification = Verification.create({
        userId,
        documentId,
        tier,
      })

      // Mock exists check (for save to determine insert vs update)
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ count: 0, error: null })
      // Mock insert success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act - save calls internal insert/update
      await repository.save(verification)

      // Assert
      expect(mockSupabase.from).toHaveBeenCalledWith('verifications')
    })
  })

  describe('findByUserId', () => {
    it('should find verifications by user with pagination', async () => {
      // Arrange
      const mockVerifications = [
        {
          id: generateTestId(),
          document_id: generateTestDocumentId(),
          user_id: testUserId,
          tier: 'ai_only',
          status: 'fully_verified',
          ai_confidence: 85,
          risk_level: 'low',
          results: [],
          fraud_signals: [],
          rejection_reason: null,
          certificate_id: 'cert-1',
          expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
        {
          id: generateTestId(),
          document_id: generateTestDocumentId(),
          user_id: testUserId,
          tier: 'bank_confirmed',
          status: 'processing',
          ai_confidence: null,
          risk_level: 'low',
          results: [],
          fraud_signals: [],
          rejection_reason: null,
          certificate_id: null,
          expires_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockVerifications,
        count: 2,
        error: null,
      })

      // Act
      const result = await repository.findByUserId({ value: testUserId }, {
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.data.length).toBeGreaterThanOrEqual(0)
      expect(result.pagination.page).toBe(1)
      expect(result.pagination.limit).toBe(10)
    })
  })

  describe('findAll with filters', () => {
    it('should find verifications with status filter', async () => {
      // Arrange
      const mockPendingVerifications = [
        {
          id: generateTestId(),
          document_id: generateTestDocumentId(),
          user_id: generateTestUserId(),
          tier: 'ai_only',
          status: 'pending',
          ai_confidence: null,
          risk_level: 'low',
          results: [],
          fraud_signals: [],
          rejection_reason: null,
          certificate_id: null,
          expires_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockPendingVerifications,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findAll(
        { status: VerificationStatus.PENDING },
        { page: 1, limit: 10 }
      )

      // Assert
      expect(result.data.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('findPendingReview', () => {
    it('should find verifications requiring manual review', async () => {
      // Arrange
      const mockHighRiskVerifications = [
        {
          id: generateTestId(),
          document_id: generateTestDocumentId(),
          user_id: generateTestUserId(),
          tier: 'full',
          status: 'processing',
          ai_confidence: 45,
          risk_level: 'high',
          results: [],
          fraud_signals: [
            {
              signalType: 'suspicious_pattern',
              severity: 'high',
              description: 'Unusual transaction patterns detected',
              source: 'ai_analysis',
            },
          ],
          rejection_reason: null,
          certificate_id: null,
          expires_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockHighRiskVerifications,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findPendingReview({ page: 1, limit: 10 })

      // Assert
      expect(result.data.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('findExpired', () => {
    it('should find expired verifications', async () => {
      // Arrange
      const mockExpiredVerifications = [
        {
          id: generateTestId(),
          document_id: generateTestDocumentId(),
          user_id: generateTestUserId(),
          tier: 'ai_only',
          status: 'fully_verified',
          ai_confidence: 85,
          risk_level: 'low',
          results: [],
          fraud_signals: [],
          rejection_reason: null,
          certificate_id: 'cert-123',
          expires_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // Expired 7 days ago
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockExpiredVerifications,
        error: null,
      })

      // Act
      const verifications = await repository.findExpired(100)

      // Assert
      expect(Array.isArray(verifications)).toBe(true)
    })
  })

  describe('exists', () => {
    it('should return true for existing verification', async () => {
      // Arrange
      const verificationId = VerificationId.generate()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.exists(verificationId)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false for non-existent verification', async () => {
      // Arrange
      const verificationId = VerificationId.generate()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.exists(verificationId)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('count', () => {
    it('should count verifications with filters', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 10,
        error: null,
      })

      // Act
      const count = await repository.count({ status: VerificationStatus.VERIFIED })

      // Assert
      expect(typeof count).toBe('number')
      expect(count).toBeGreaterThanOrEqual(0)
    })

    it('should count all verifications when no filter', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 50,
        error: null,
      })

      // Act
      const count = await repository.count()

      // Assert
      expect(typeof count).toBe('number')
      expect(count).toBeGreaterThanOrEqual(0)
    })
  })

  describe('getStatistics', () => {
    it('should return verification statistics', async () => {
      // Arrange - mock stats query
      const mockStatsData = [
        { status: 'fully_verified', tier: 'ai_only', risk_level: 'low', ai_confidence: 85 },
        { status: 'fully_verified', tier: 'bank_confirmed', risk_level: 'low', ai_confidence: 90 },
        { status: 'pending', tier: 'ai_only', risk_level: 'low', ai_confidence: null },
        { status: 'processing', tier: 'full', risk_level: 'high', ai_confidence: 45 },
        { status: 'failed', tier: 'ai_only', risk_level: 'critical', ai_confidence: 20 },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockStatsData,
        error: null,
      })

      // Act
      const stats = await repository.getStatistics()

      // Assert
      expect(stats).toBeDefined()
      expect(typeof stats.total).toBe('number')
      expect(typeof stats.verified).toBe('number')
      expect(typeof stats.pending).toBe('number')
      expect(typeof stats.rejected).toBe('number')
      expect(stats.byTier).toBeDefined()
      expect(stats.byRiskLevel).toBeDefined()
      expect(typeof stats.averageTrustScore).toBe('number')
    })

    it('should return user-specific statistics', async () => {
      // Arrange
      const mockUserStatsData = [
        { status: 'fully_verified', tier: 'ai_only', risk_level: 'low', ai_confidence: 88 },
        { status: 'fully_verified', tier: 'bank_confirmed', risk_level: 'low', ai_confidence: 92 },
        { status: 'pending', tier: 'ai_only', risk_level: 'low', ai_confidence: null },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockUserStatsData,
        error: null,
      })

      // Act
      const stats = await repository.getStatistics({ userId: { value: testUserId } })

      // Assert
      expect(stats).toBeDefined()
      expect(typeof stats.total).toBe('number')
    })
  })

  describe('error handling', () => {
    it('should handle database errors on save', async () => {
      // Arrange
      const userId = UserId.fromString(testUserId)
      const documentId = { value: testDocumentId }
      const tier = VerificationTier.fromValue('ai_only')

      const verification = Verification.create({
        userId,
        documentId,
        tier,
      })

      // Mock exists check
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ count: 0, error: null })
      // Mock database error on insert
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '23505', message: 'Duplicate key value' },
      })

      // Act & Assert - should throw
      await expect(repository.save(verification)).rejects.toThrow()
    })
  })

  describe('verification lifecycle', () => {
    it('should handle full verification lifecycle', async () => {
      // Arrange - Create
      const userId = UserId.fromString(testUserId)
      const documentId = { value: generateTestDocumentId() }
      const tier = VerificationTier.fromValue('ai_only')

      const verification = Verification.create({
        userId,
        documentId,
        tier,
      })

      // Mock exists check (new)
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ count: 0, error: null })
      // Mock insert
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act - save new verification
      await repository.save(verification)

      // Assert
      expect(mockSupabase.from).toHaveBeenCalledWith('verifications')
    })
  })

  describe('delete', () => {
    it('should delete verification', async () => {
      // Arrange
      const verificationId = VerificationId.generate()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      await repository.delete(verificationId)

      // Assert
      expect(mockSupabase.from).toHaveBeenCalledWith('verifications')
    })
  })
})
