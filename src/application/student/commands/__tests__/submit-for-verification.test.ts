/**
 * Submit For Verification Command Handler Tests
 *
 * Comprehensive tests for the SubmitForVerificationHandler ensuring:
 * - Profile completion check
 * - Status transitions
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { SubmitForVerificationCommand, SubmitForVerificationHandler } from '../submit-for-verification'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IStudentRepository } from '@/domain/student/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

describe('SubmitForVerificationHandler', () => {
  let handler: SubmitForVerificationHandler
  let mockRepository: IStudentRepository
  let validStudentId: string

  beforeEach(() => {
    validStudentId = UserId.generate().value

    // Create mock student with completed profile
    const mockStudent = {
      id: { value: validStudentId },
      isProfileComplete: true,
      documentIds: ['doc-1', 'doc-2'],
      submitForVerification: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockStudent)),
      findByUserId: vi.fn(),
      findMany: vi.fn(),
      findByStatus: vi.fn(),
      findByUniversity: vi.fn(),
      exists: vi.fn(),
      existsByUserId: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      countByStatus: vi.fn(),
      getStats: vi.fn(),
      findPendingVerification: vi.fn(),
      findBySponsorshipId: vi.fn(),
      findByEnrollmentId: vi.fn(),
      findNeedingVerification: vi.fn(),
      findByExpectedGraduation: vi.fn(),
    }

    handler = new SubmitForVerificationHandler(mockRepository)
  })

  describe('execute', () => {
    it('should submit for verification successfully', async () => {
      const command = new SubmitForVerificationCommand(validStudentId)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.findById).toHaveBeenCalled()
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject invalid student ID format', async () => {
      const command = new SubmitForVerificationCommand('invalid-id')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject non-existent student', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new SubmitForVerificationCommand(validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject student with incomplete profile', async () => {
      const mockStudent = {
        id: { value: validStudentId },
        isProfileComplete: false, // Profile not complete
        documentIds: ['doc-1'],
        submitForVerification: vi.fn(),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockStudent))

      const command = new SubmitForVerificationCommand(validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('completed')
      }
    })

    it('should handle domain submission errors', async () => {
      const mockStudent = {
        id: { value: validStudentId },
        isProfileComplete: true,
        documentIds: ['doc-1'],
        submitForVerification: vi.fn().mockReturnValue(
          Result.fail(new Error('Already submitted'))
        ),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockStudent))

      const command = new SubmitForVerificationCommand(validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should handle repository update errors', async () => {
      mockRepository.update = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new SubmitForVerificationCommand(validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})
