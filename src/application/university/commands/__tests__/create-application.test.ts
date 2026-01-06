/**
 * Create Application Command Handler Tests
 *
 * Comprehensive tests for the CreateApplicationHandler ensuring:
 * - Valid application creation
 * - Program validation
 * - Duplicate prevention
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateApplicationCommand, CreateApplicationHandler } from '../create-application'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'
import type { IProgramRepository } from '@/domain/university/repositories/program-repository'
import { AppErrorCodes } from '@/application/shared/errors'

describe('CreateApplicationHandler', () => {
  let handler: CreateApplicationHandler
  let mockApplicationRepository: IApplicationRepository
  let mockProgramRepository: IProgramRepository
  let validStudentId: string
  let validProgramId: string
  let validUniversityId: string

  beforeEach(() => {
    validStudentId = UserId.generate().value
    validProgramId = ProgramId.generate().value
    validUniversityId = UserId.generate().value

    // Create mock program
    const mockProgram = {
      id: { value: validProgramId },
      isActive: true,
      fundingRequirement: null,
    }

    mockApplicationRepository = {
      findById: vi.fn(),
      findByStudentId: vi.fn(),
      findByProgramId: vi.fn(),
      findMany: vi.fn(),
      existsByStudentAndProgram: vi.fn().mockResolvedValue(false),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    mockProgramRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockProgram)),
      findByUniversityId: vi.fn(),
      findMany: vi.fn(),
      exists: vi.fn(),
      save: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new CreateApplicationHandler(mockApplicationRepository, mockProgramRepository)
  })

  describe('execute', () => {
    it('should create application successfully', async () => {
      const command = new CreateApplicationCommand(
        validStudentId,
        validUniversityId,
        validProgramId,
        'fall',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeTruthy()
        expect(typeof result.value).toBe('string')
      }
      expect(mockProgramRepository.findById).toHaveBeenCalled()
      expect(mockApplicationRepository.save).toHaveBeenCalled()
    })

    it('should reject missing student ID', async () => {
      const command = new CreateApplicationCommand(
        '',
        validUniversityId,
        validProgramId,
        'fall',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject missing program ID', async () => {
      const command = new CreateApplicationCommand(
        validStudentId,
        validUniversityId,
        '',
        'fall',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject non-existent program', async () => {
      mockProgramRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new CreateApplicationCommand(
        validStudentId,
        validUniversityId,
        validProgramId,
        'fall',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject inactive program', async () => {
      const mockInactiveProgram = {
        id: { value: validProgramId },
        isActive: false,
        fundingRequirement: null,
      }
      mockProgramRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockInactiveProgram))

      const command = new CreateApplicationCommand(
        validStudentId,
        validUniversityId,
        validProgramId,
        'fall',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('not currently accepting')
      }
    })

    it('should reject duplicate application', async () => {
      mockApplicationRepository.existsByStudentAndProgram = vi.fn().mockResolvedValue(true)

      const command = new CreateApplicationCommand(
        validStudentId,
        validUniversityId,
        validProgramId,
        'fall',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already have an application')
      }
    })

    it('should reject invalid intake season', async () => {
      const command = new CreateApplicationCommand(
        validStudentId,
        validUniversityId,
        validProgramId,
        'invalid' as any,
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should handle repository save errors', async () => {
      mockApplicationRepository.save = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new CreateApplicationCommand(
        validStudentId,
        validUniversityId,
        validProgramId,
        'fall',
        new Date().getFullYear() + 1
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should accept all valid intake seasons', async () => {
      const seasons = ['fall', 'spring', 'summer', 'winter'] as const

      for (const season of seasons) {
        const command = new CreateApplicationCommand(
          validStudentId,
          validUniversityId,
          validProgramId,
          season,
          new Date().getFullYear() + 1
        )

        const result = await handler.execute(command)
        expect(Result.isOk(result)).toBe(true)
      }
    })
  })
})
