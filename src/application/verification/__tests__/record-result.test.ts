/**
 * Record Verification Result Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { RecordVerificationResultCommand, RecordVerificationResultHandler } from '../commands/record-result'
import { Result } from '@/domain/shared/types'
import { Verification } from '@/domain/verification/aggregates/verification'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import type { IVerificationRepository } from '@/domain/verification/repositories'

// Helper to create a mock verification
function createMockVerification(_id: string): Verification {
  return Verification.create({
    documentId: DocumentId.generate(),
    userId: UserId.generate(),
    tier: VerificationTier.AI_ONLY,
  })
}

describe('RecordVerificationResultHandler', () => {
  let handler: RecordVerificationResultHandler
  let mockRepository: IVerificationRepository
  let mockVerification: Verification

  beforeEach(() => {
    mockVerification = createMockVerification('ver-123')

    // Create mock repository
    mockRepository = {
      findById: vi.fn().mockResolvedValue(mockVerification),
      findByDocumentId: vi.fn(),
      findByUserId: vi.fn(),
      findAll: vi.fn(),
      findPendingReview: vi.fn(),
      findExpired: vi.fn(),
      save: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn(),
      exists: vi.fn(),
      count: vi.fn(),
      getStatistics: vi.fn(),
    }

    handler = new RecordVerificationResultHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully record a successful verification result', async () => {
      const command = new RecordVerificationResultCommand(
        mockVerification.id.value,
        'ai_analysis',
        true,
        0.95,
        150
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully record a failed verification result', async () => {
      const command = new RecordVerificationResultCommand(
        mockVerification.id.value,
        'bank_verification',
        false,
        0.3,
        2500,
        'Bank account could not be verified'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should reject with invalid verification ID', async () => {
      const command = new RecordVerificationResultCommand(
        '', // Invalid empty ID
        'ai_analysis',
        true,
        0.95,
        150
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with empty step type', async () => {
      const command = new RecordVerificationResultCommand(
        mockVerification.id.value,
        '', // Empty step type
        true,
        0.95,
        150
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with invalid confidence score (out of range)', async () => {
      const command = new RecordVerificationResultCommand(
        mockVerification.id.value,
        'ai_analysis',
        true,
        150, // Invalid - must be 0-100
        150
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with negative confidence score', async () => {
      const command = new RecordVerificationResultCommand(
        mockVerification.id.value,
        'ai_analysis',
        true,
        -0.5, // Invalid - must be >= 0
        150
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject when verification not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(null)

      // Use valid UUID format so we test the not-found case (not validation failure)
      const command = new RecordVerificationResultCommand(
        '550e8400-e29b-41d4-a716-446655440001',
        'ai_analysis',
        true,
        0.95,
        150
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('verification.recordResult')
    })
  })
})
