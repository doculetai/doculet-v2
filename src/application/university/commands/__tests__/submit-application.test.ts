/**
 * Submit Application Command Handler Tests
 *
 * Comprehensive tests for the SubmitApplicationHandler ensuring:
 * - Valid application submission
 * - Authorization validation
 * - Document attachment validation
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { SubmitApplicationCommand, SubmitApplicationHandler } from '../submit-application'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IApplicationRepository } from '@/domain/university/repositories/application-repository'
import { AppErrorCodes } from '@/application/shared/errors'

describe('SubmitApplicationHandler', () => {
  let handler: SubmitApplicationHandler
  let mockRepository: IApplicationRepository
  let validApplicationId: string
  let validStudentId: string

  beforeEach(() => {
    validApplicationId = UserId.generate().value
    validStudentId = UserId.generate().value

    // Create mock application
    const mockApplication = {
      id: { value: validApplicationId },
      studentId: { value: validStudentId },
      attachedDocumentIds: ['doc-1', 'doc-2'],
      submit: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    mockRepository = {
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

    handler = new SubmitApplicationHandler(mockRepository)
  })

  describe('execute', () => {
    it('should submit application successfully', async () => {
      const command = new SubmitApplicationCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.findById).toHaveBeenCalled()
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject non-existent application', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new SubmitApplicationCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject unauthorized student', async () => {
      const otherStudentId = UserId.generate().value

      const command = new SubmitApplicationCommand(validApplicationId, otherStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('Only the applicant')
      }
    })

    it('should reject application without documents', async () => {
      const mockApplication = {
        id: { value: validApplicationId },
        studentId: { value: validStudentId },
        attachedDocumentIds: [], // No documents
        submit: vi.fn(),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockApplication))

      const command = new SubmitApplicationCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('attach at least one document')
      }
    })

    it('should handle domain submission errors', async () => {
      const mockApplication = {
        id: { value: validApplicationId },
        studentId: { value: validStudentId },
        attachedDocumentIds: ['doc-1'],
        submit: vi.fn().mockReturnValue(
          Result.fail(new Error('Already submitted'))
        ),
      }
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockApplication))

      const command = new SubmitApplicationCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should handle repository update errors', async () => {
      mockRepository.update = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new SubmitApplicationCommand(validApplicationId, validStudentId)

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})
