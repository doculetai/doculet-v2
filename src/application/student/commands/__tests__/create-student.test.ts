/**
 * Create Student Command Handler Tests
 *
 * Comprehensive tests for the CreateStudentHandler ensuring:
 * - Valid student creation
 * - User validation
 * - Role validation
 * - Duplicate student prevention
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateStudentCommand, CreateStudentHandler } from '../create-student'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { User } from '@/domain/user/aggregates/user'
import { UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import type { IStudentRepository } from '@/domain/student/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

describe('CreateStudentHandler', () => {
  let handler: CreateStudentHandler
  let mockStudentRepository: IStudentRepository
  let mockUserRepository: IUserRepository
  let validUserId: string

  beforeEach(() => {
    validUserId = UserId.generate().value

    // Create mock student repository
    mockStudentRepository = {
      findById: vi.fn(),
      findByUserId: vi.fn().mockResolvedValue(Result.fail(new Error('Not found'))),
      findMany: vi.fn(),
      findByStatus: vi.fn(),
      findByUniversity: vi.fn(),
      exists: vi.fn(),
      existsByUserId: vi.fn(),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      countByStatus: vi.fn(),
      getStats: vi.fn(),
      findPendingVerification: vi.fn(),
      findBySponsorshipId: vi.fn(),
      findByEnrollmentId: vi.fn(),
      findNeedingVerification: vi.fn(),
      findByExpectedGraduation: vi.fn(),
    }

    // Create mock user repository with a student user
    const mockStudentUser = {
      id: { value: validUserId },
      role: { isStudent: () => true, isSponsor: () => false, isUniversity: () => false },
    } as unknown as User

    mockUserRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockStudentUser)),
      findByEmail: vi.fn(),
      findByReferralCode: vi.fn(),
      existsByEmail: vi.fn(),
      save: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
      countByRole: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new CreateStudentHandler(mockStudentRepository, mockUserRepository)
  })

  describe('execute', () => {
    it('should create a new student successfully', async () => {
      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeTruthy()
        expect(typeof result.value).toBe('string')
      }
      expect(mockUserRepository.findById).toHaveBeenCalled()
      expect(mockStudentRepository.save).toHaveBeenCalled()
    })

    it('should create student with optional academic info', async () => {
      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1,
        'undergraduate',
        'full_time'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockStudentRepository.save).toHaveBeenCalled()
    })

    it('should reject invalid user ID format', async () => {
      const command = new CreateStudentCommand(
        'invalid-user-id',
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject non-existent user', async () => {
      mockUserRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('User not found'))
      )

      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject user without student role', async () => {
      const mockSponsorUser = {
        id: { value: validUserId },
        role: { isStudent: () => false, isSponsor: () => true, isUniversity: () => false },
      } as unknown as User

      mockUserRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockSponsorUser))

      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('student role')
      }
    })

    it('should reject duplicate student profile', async () => {
      mockStudentRepository.findByUserId = vi.fn().mockResolvedValue(
        Result.ok({} as any) // Existing student
      )

      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already exists')
      }
    })

    it('should handle repository save errors', async () => {
      mockStudentRepository.save = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should reject invalid academic level', async () => {
      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1,
        'invalid_level' as any
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid study mode', async () => {
      const command = new CreateStudentCommand(
        validUserId,
        'University of Lagos',
        'Computer Science',
        new Date().getFullYear() + 1,
        'undergraduate',
        'invalid_mode' as any
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})
