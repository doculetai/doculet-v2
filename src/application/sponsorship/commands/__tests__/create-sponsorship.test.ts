/**
 * Create Sponsorship Command Handler Tests
 *
 * Comprehensive tests for the CreateSponsorshipHandler ensuring:
 * - Valid sponsorship creation
 * - Self-sponsorship prevention
 * - Duplicate prevention
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateSponsorshipCommand, CreateSponsorshipHandler } from '../create-sponsorship'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import { AppErrorCodes } from '@/application/shared/errors'

describe('CreateSponsorshipHandler', () => {
  let handler: CreateSponsorshipHandler
  let mockRepository: ISponsorshipRepository
  let validSponsorId: string
  let validStudentId: string

  beforeEach(() => {
    validSponsorId = UserId.generate().value
    validStudentId = UserId.generate().value

    mockRepository = {
      findById: vi.fn(),
      findByStudentAndSponsor: vi.fn(),
      findByStudentId: vi.fn(),
      findBySponsorId: vi.fn(),
      findFlagged: vi.fn(),
      existsBetween: vi.fn().mockResolvedValue(false),
      exists: vi.fn(),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      countByStudent: vi.fn(),
      countBySponsor: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new CreateSponsorshipHandler(mockRepository)
  })

  describe('execute', () => {
    it('should create sponsorship successfully', async () => {
      const command = new CreateSponsorshipCommand(
        validSponsorId,
        validStudentId,
        'parent',
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeTruthy()
        expect(typeof result.value).toBe('string')
      }
      expect(mockRepository.save).toHaveBeenCalled()
    })

    it('should create sponsorship with commitment', async () => {
      const command = new CreateSponsorshipCommand(
        validSponsorId,
        validStudentId,
        'parent',
        validSponsorId,
        {
          amountCents: 500000, // 5000 NGN
          currency: 'NGN',
          period: 'per_month', // Use valid period from domain
        }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalled()
    })

    it('should reject missing sponsor ID', async () => {
      const command = new CreateSponsorshipCommand(
        '',
        validStudentId,
        'parent',
        ''
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject missing student ID', async () => {
      const command = new CreateSponsorshipCommand(
        validSponsorId,
        '',
        'parent',
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject self-sponsorship', async () => {
      const command = new CreateSponsorshipCommand(
        validStudentId,
        validStudentId, // Same as sponsor
        'parent',
        validStudentId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('cannot sponsor themselves')
      }
    })

    it('should reject duplicate sponsorship', async () => {
      mockRepository.existsBetween = vi.fn().mockResolvedValue(true)

      const command = new CreateSponsorshipCommand(
        validSponsorId,
        validStudentId,
        'parent',
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already exists')
      }
    })

    it('should reject invalid relationship type', async () => {
      const command = new CreateSponsorshipCommand(
        validSponsorId,
        validStudentId,
        'invalid_relationship' as any,
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should handle repository save errors', async () => {
      mockRepository.save = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new CreateSponsorshipCommand(
        validSponsorId,
        validStudentId,
        'parent',
        validSponsorId
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should accept all valid relationship types', async () => {
      // Valid relationships from domain value object
      const relationships = [
        'parent',
        'grandparent',
        'sibling',
        'uncle_aunt',
        'cousin',
        'spouse',
        'employer',
        'scholarship',
        'government',
        'organization',
        'friend',
        'self',
        'other',
      ] as const

      for (const relationship of relationships) {
        // Generate new IDs for each iteration to avoid conflicts
        const sponsorId = UserId.generate().value
        const studentId = UserId.generate().value
        mockRepository.existsBetween = vi.fn().mockResolvedValue(false)
        mockRepository.save = vi.fn().mockResolvedValue(Result.ok(undefined))

        const command = new CreateSponsorshipCommand(
          sponsorId,
          studentId,
          relationship as any,
          sponsorId
        )

        const result = await handler.execute(command)
        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should accept all valid commitment periods', async () => {
      // Valid periods from domain value object
      const periods = ['one_time', 'per_semester', 'per_year', 'per_month', 'total'] as const

      for (const period of periods) {
        // Generate new IDs for each iteration to avoid conflicts
        const sponsorId = UserId.generate().value
        const studentId = UserId.generate().value
        mockRepository.existsBetween = vi.fn().mockResolvedValue(false)
        mockRepository.save = vi.fn().mockResolvedValue(Result.ok(undefined))

        const command = new CreateSponsorshipCommand(
          sponsorId,
          studentId,
          'parent',
          sponsorId,
          {
            amountCents: 100000,
            currency: 'NGN',
            period: period as any,
          }
        )

        const result = await handler.execute(command)
        expect(Result.isOk(result)).toBe(true)
      }
    })
  })
})
