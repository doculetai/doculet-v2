/**
 * Start Verification Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { StartVerificationCommand, StartVerificationHandler } from '../commands/start-verification'
import { Result } from '@/domain/shared/types'
import type { IVerificationRepository } from '@/domain/verification/repositories'

describe('StartVerificationHandler', () => {
  let handler: StartVerificationHandler
  let mockRepository: IVerificationRepository

  beforeEach(() => {
    // Create mock repository
    mockRepository = {
      findById: vi.fn(),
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

    handler = new StartVerificationHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully start a verification with ai_only tier', async () => {
      const command = new StartVerificationCommand(
        '550e8400-e29b-41d4-a716-446655440000', // Valid document UUID
        '550e8400-e29b-41d4-a716-446655440001', // Valid user UUID
        'ai_only'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeDefined()
        expect(typeof result.value).toBe('string')
      }
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully start a verification with bank_confirmed tier', async () => {
      const command = new StartVerificationCommand(
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001',
        'bank_confirmed'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully start a verification with full tier', async () => {
      const command = new StartVerificationCommand(
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001',
        'full'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should reject verification with invalid document ID', async () => {
      const command = new StartVerificationCommand(
        '', // Invalid empty document ID
        'user-456',
        'ai_only'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject verification with invalid user ID', async () => {
      const command = new StartVerificationCommand(
        '550e8400-e29b-41d4-a716-446655440000',
        '', // Invalid empty user ID
        'ai_only'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject verification with invalid tier', async () => {
      const command = new StartVerificationCommand(
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001',
        'invalid_tier' as 'ai_only'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should include optional external request ID', async () => {
      const command = new StartVerificationCommand(
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001',
        'ai_only',
        'external-request-789'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('verification.startVerification')
    })
  })
})
