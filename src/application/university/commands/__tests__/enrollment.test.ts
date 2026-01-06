/**
 * Enrollment Command Handler Tests
 *
 * Comprehensive tests for enrollment commands:
 * - CreateEnrollmentHandler
 * - ConfirmEnrollmentHandler
 * - DeferEnrollmentHandler
 * - CancelEnrollmentHandler
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateEnrollmentCommand, CreateEnrollmentHandler } from '../create-enrollment'
import { ConfirmEnrollmentCommand, ConfirmEnrollmentHandler } from '../confirm-enrollment'
import { DeferEnrollmentCommand, DeferEnrollmentHandler } from '../defer-enrollment'
import { CancelEnrollmentCommand, CancelEnrollmentHandler } from '../cancel-enrollment'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'
import type { IEnrollmentRepository } from '@/domain/university/repositories/enrollment-repository'
import { AppErrorCodes } from '@/application/shared/errors'

describe('CreateEnrollmentHandler', () => {
  let handler: CreateEnrollmentHandler
  let mockEnrollmentRepository: IEnrollmentRepository
  let mockApplicationRepository: IApplicationRepository
  let validApplicationId: string
  let validStudentId: string

  beforeEach(() => {
    validApplicationId = UserId.generate().value
    validStudentId = UserId.generate().value

    const mockApplication = {
      id: { value: validApplicationId },
      studentId: { value: validStudentId },
      universityId: { value: 'university-1' },
      programId: { value: 'program-1' },
      intake: { season: 'fall', year: new Date().getFullYear() + 1 },
      isAccepted: true,
      enrollmentDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      markEnrolled: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockApplicationRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockApplication)),
      findByStudentId: vi.fn(),
      findByProgramId: vi.fn(),
      findMany: vi.fn(),
      existsByStudentAndProgram: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    mockEnrollmentRepository = {
      findById: vi.fn(),
      findByStudentId: vi.fn(),
      findByApplicationId: vi.fn(),
      existsByApplicationId: vi.fn().mockResolvedValue(false),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new CreateEnrollmentHandler(mockEnrollmentRepository, mockApplicationRepository)
  })

  describe('execute', () => {
    it('should create enrollment successfully', async () => {
      const command = new CreateEnrollmentCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeTruthy()
      }
      expect(mockEnrollmentRepository.save).toHaveBeenCalled()
      expect(mockApplicationRepository.update).toHaveBeenCalled()
    })

    it('should reject non-existent application', async () => {
      mockApplicationRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new CreateEnrollmentCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject unauthorized student', async () => {
      const command = new CreateEnrollmentCommand(validApplicationId, 'other-student')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should reject non-accepted application', async () => {
      const mockApplication = {
        id: { value: validApplicationId },
        studentId: { value: validStudentId },
        isAccepted: false,
      }
      mockApplicationRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockApplication))

      const command = new CreateEnrollmentCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('accepted')
      }
    })

    it('should reject duplicate enrollment', async () => {
      mockEnrollmentRepository.existsByApplicationId = vi.fn().mockResolvedValue(true)

      const command = new CreateEnrollmentCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })
  })
})

describe('ConfirmEnrollmentHandler', () => {
  let handler: ConfirmEnrollmentHandler
  let mockRepository: IEnrollmentRepository
  let validEnrollmentId: string
  let validStudentId: string

  beforeEach(() => {
    validEnrollmentId = UserId.generate().value
    validStudentId = UserId.generate().value

    const mockEnrollment = {
      id: { value: validEnrollmentId },
      studentId: { value: validStudentId },
      isActive: false,
      activate: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockEnrollment)),
      findByStudentId: vi.fn(),
      findByApplicationId: vi.fn(),
      existsByApplicationId: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new ConfirmEnrollmentHandler(mockRepository)
  })

  describe('execute', () => {
    it('should confirm enrollment successfully', async () => {
      const command = new ConfirmEnrollmentCommand(validEnrollmentId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject unauthorized student', async () => {
      const command = new ConfirmEnrollmentCommand(validEnrollmentId, 'other-student')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should reject already active enrollment', async () => {
      const mockEnrollment = {
        id: { value: validEnrollmentId },
        studentId: { value: validStudentId },
        isActive: true,
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockEnrollment))

      const command = new ConfirmEnrollmentCommand(validEnrollmentId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})

describe('DeferEnrollmentHandler', () => {
  let handler: DeferEnrollmentHandler
  let mockRepository: IEnrollmentRepository
  let validEnrollmentId: string
  let validStudentId: string

  beforeEach(() => {
    validEnrollmentId = UserId.generate().value
    validStudentId = UserId.generate().value

    const mockEnrollment = {
      id: { value: validEnrollmentId },
      studentId: { value: validStudentId },
      isDeferred: false,
      defer: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockEnrollment)),
      findByStudentId: vi.fn(),
      findByApplicationId: vi.fn(),
      existsByApplicationId: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new DeferEnrollmentHandler(mockRepository)
  })

  describe('execute', () => {
    it('should defer enrollment successfully', async () => {
      const command = new DeferEnrollmentCommand(
        validEnrollmentId,
        validStudentId,
        'fall',
        2026,
        'Personal reasons'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject unauthorized student', async () => {
      const command = new DeferEnrollmentCommand(
        validEnrollmentId,
        'other-student',
        'fall',
        2026
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should reject already deferred enrollment', async () => {
      const mockEnrollment = {
        id: { value: validEnrollmentId },
        studentId: { value: validStudentId },
        isDeferred: true,
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockEnrollment))

      const command = new DeferEnrollmentCommand(
        validEnrollmentId,
        validStudentId,
        'fall',
        2026
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})

describe('CancelEnrollmentHandler', () => {
  let handler: CancelEnrollmentHandler
  let mockRepository: IEnrollmentRepository
  let validEnrollmentId: string
  let validStudentId: string

  beforeEach(() => {
    validEnrollmentId = UserId.generate().value
    validStudentId = UserId.generate().value

    const mockEnrollment = {
      id: { value: validEnrollmentId },
      studentId: { value: validStudentId },
      isWithdrawn: false,
      isCompleted: false,
      withdraw: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockEnrollment)),
      findByStudentId: vi.fn(),
      findByApplicationId: vi.fn(),
      existsByApplicationId: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new CancelEnrollmentHandler(mockRepository)
  })

  describe('execute', () => {
    it('should cancel enrollment by student successfully', async () => {
      const command = new CancelEnrollmentCommand(
        validEnrollmentId,
        validStudentId,
        'student',
        'Changed plans'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject unauthorized student', async () => {
      const command = new CancelEnrollmentCommand(
        validEnrollmentId,
        'other-student',
        'student'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should reject already withdrawn enrollment', async () => {
      const mockEnrollment = {
        id: { value: validEnrollmentId },
        studentId: { value: validStudentId },
        isWithdrawn: true,
        isCompleted: false,
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockEnrollment))

      const command = new CancelEnrollmentCommand(
        validEnrollmentId,
        validStudentId,
        'student'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject completed enrollment', async () => {
      const mockEnrollment = {
        id: { value: validEnrollmentId },
        studentId: { value: validStudentId },
        isWithdrawn: false,
        isCompleted: true,
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockEnrollment))

      const command = new CancelEnrollmentCommand(
        validEnrollmentId,
        validStudentId,
        'student'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})
