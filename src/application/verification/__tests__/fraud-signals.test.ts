/**
 * Fraud Signal Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { RecordFraudSignalCommand, RecordFraudSignalHandler } from '../commands/record-fraud-signal'
import { Result } from '@/domain/shared/types'
import { Verification } from '@/domain/verification/aggregates/verification'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import type { IVerificationRepository } from '@/domain/verification/repositories'

// Helper to create a mock verification
function createMockVerification(): Verification {
  return Verification.create({
    documentId: DocumentId.generate(),
    userId: UserId.generate(),
    tier: VerificationTier.AI_ONLY,
  })
}

describe('RecordFraudSignalHandler', () => {
  let handler: RecordFraudSignalHandler
  let mockRepository: IVerificationRepository
  let mockVerification: Verification

  beforeEach(() => {
    mockVerification = createMockVerification()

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

    handler = new RecordFraudSignalHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully record a low severity fraud signal', async () => {
      const command = new RecordFraudSignalCommand(
        mockVerification.id.value,
        'minor_inconsistency',
        'low',
        'Minor inconsistency detected in document dates',
        'ai_analysis'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully record a critical fraud signal', async () => {
      const command = new RecordFraudSignalCommand(
        mockVerification.id.value,
        'document_tampering',
        'critical',
        'Document appears to have been digitally altered',
        'ai_analysis',
        { detectedModifications: ['balance', 'date'] }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully record medium and high severity signals', async () => {
      const commandMedium = new RecordFraudSignalCommand(
        mockVerification.id.value,
        'suspicious_pattern',
        'medium',
        'Suspicious transaction pattern detected',
        'bank_verification'
      )

      const commandHigh = new RecordFraudSignalCommand(
        mockVerification.id.value,
        'identity_mismatch',
        'high',
        'Name on bank statement does not match profile',
        'identity_verification'
      )

      const resultMedium = await handler.execute(commandMedium)
      const resultHigh = await handler.execute(commandHigh)

      expect(Result.isOk(resultMedium)).toBe(true)
      expect(Result.isOk(resultHigh)).toBe(true)
    })

    it('should reject with invalid verification ID', async () => {
      const command = new RecordFraudSignalCommand(
        '', // Invalid empty ID
        'minor_inconsistency',
        'low',
        'Test description',
        'ai_analysis'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with empty signal type', async () => {
      const command = new RecordFraudSignalCommand(
        mockVerification.id.value,
        '', // Empty signal type
        'low',
        'Test description',
        'ai_analysis'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with invalid severity', async () => {
      const command = new RecordFraudSignalCommand(
        mockVerification.id.value,
        'minor_inconsistency',
        'invalid_severity' as 'low',
        'Test description',
        'ai_analysis'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject with empty description', async () => {
      const command = new RecordFraudSignalCommand(
        mockVerification.id.value,
        'minor_inconsistency',
        'low',
        '', // Empty description
        'ai_analysis'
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
      const command = new RecordFraudSignalCommand(
        '550e8400-e29b-41d4-a716-446655440001',
        'minor_inconsistency',
        'low',
        'Test description',
        'ai_analysis'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should include evidence object when provided', async () => {
      const evidence = {
        originalBalance: 50000,
        modifiedBalance: 500000,
        detectionMethod: 'pixel_analysis',
      }

      const command = new RecordFraudSignalCommand(
        mockVerification.id.value,
        'balance_manipulation',
        'critical',
        'Balance appears to have been artificially inflated',
        'ai_analysis',
        evidence
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('verification.recordFraudSignal')
    })
  })
})
