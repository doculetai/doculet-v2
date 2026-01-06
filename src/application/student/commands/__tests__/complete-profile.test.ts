/**
 * Complete Profile Command Handler Tests
 *
 * Comprehensive tests for the CompleteProfileHandler ensuring:
 * - Profile completion with all required fields
 * - Validation of input data
 * - Student lookup and update
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CompleteProfileCommand, CompleteProfileHandler } from '../complete-profile'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IStudentRepository } from '@/domain/student/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// Helper to create mock student
const createMockStudent = (id: string, overrides?: any) => ({
  id: { value: id },
  isProfileComplete: false,
  completeProfile: vi.fn().mockReturnValue(Result.ok(undefined)),
  ...overrides,
})

// Use a future year for intake
const CURRENT_YEAR = new Date().getFullYear()
const FUTURE_INTAKE_YEAR = CURRENT_YEAR + 1

describe('CompleteProfileHandler', () => {
  let handler: CompleteProfileHandler
  let mockRepository: IStudentRepository
  let validStudentId: string
  let mockStudent: ReturnType<typeof createMockStudent>

  beforeEach(() => {
    validStudentId = UserId.generate().value
    mockStudent = createMockStudent(validStudentId)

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

    handler = new CompleteProfileHandler(mockRepository)
  })

  describe('execute', () => {
    it('should complete profile successfully', async () => {
      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.findById).toHaveBeenCalled()
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject invalid student ID format', async () => {
      const command = new CompleteProfileCommand(
        'invalid-id',
        'University of Lagos',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'full_time'
      )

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

      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject empty target university', async () => {
      const command = new CompleteProfileCommand(
        validStudentId,
        '',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('university')
      }
    })

    it('should reject empty target program', async () => {
      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        '',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('program')
      }
    })

    it('should reject past intake year', async () => {
      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        'Computer Science',
        2020, // Past year
        'undergraduate',
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('year')
      }
    })

    it('should reject invalid academic level', async () => {
      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'invalid_level' as any,
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid study mode', async () => {
      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'invalid_mode' as any
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should handle domain validation errors', async () => {
      const errorMockStudent = createMockStudent(validStudentId, {
        isProfileComplete: true,
        completeProfile: vi.fn().mockReturnValue(
          Result.fail(new Error('Profile already completed'))
        ),
      })
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(errorMockStudent))

      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'full_time'
      )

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

      const command = new CompleteProfileCommand(
        validStudentId,
        'University of Lagos',
        'Computer Science',
        FUTURE_INTAKE_YEAR,
        'undergraduate',
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})
