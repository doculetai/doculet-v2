/**
 * Add Document Command Handler Tests
 *
 * Comprehensive tests for the AddDocumentHandler ensuring:
 * - Adding documents to student profile
 * - Document ownership validation
 * - Duplicate document prevention
 * - Error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { AddDocumentCommand, AddDocumentHandler } from '../add-document'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IStudentRepository } from '@/domain/student/repositories'
import type { IDocumentRepository } from '@/domain/document/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

describe('AddDocumentHandler', () => {
  let handler: AddDocumentHandler
  let mockStudentRepository: IStudentRepository
  let mockDocumentRepository: IDocumentRepository
  let validStudentId: string
  let validDocumentId: string

  beforeEach(() => {
    validStudentId = UserId.generate().value
    validDocumentId = UserId.generate().value

    // Create mock student
    const mockStudent = {
      id: { value: validStudentId, equals: (other: any) => other?.value === validStudentId },
      addDocument: vi.fn().mockReturnValue(Result.ok(undefined)),
    }

    // Create mock document
    const mockDocument = {
      id: { value: validDocumentId },
      userId: {
        value: validStudentId,
        equals: (other: any) => other?.value === validStudentId
      },
    }

    mockStudentRepository = {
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

    mockDocumentRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockDocument)),
      findByUserId: vi.fn(),
      findMany: vi.fn(),
      save: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      existsForUser: vi.fn(),
      findByHash: vi.fn(),
      findExpiring: vi.fn(),
      getStats: vi.fn(),
    }

    handler = new AddDocumentHandler(mockStudentRepository, mockDocumentRepository)
  })

  describe('execute', () => {
    it('should add document to student successfully', async () => {
      const command = new AddDocumentCommand(
        validStudentId,
        validDocumentId,
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockStudentRepository.findById).toHaveBeenCalled()
      expect(mockDocumentRepository.findById).toHaveBeenCalled()
      expect(mockStudentRepository.update).toHaveBeenCalled()
    })

    it('should reject invalid student ID format', async () => {
      const command = new AddDocumentCommand(
        'invalid-id',
        validDocumentId,
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid document ID format', async () => {
      const command = new AddDocumentCommand(
        validStudentId,
        'invalid-id',
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject non-existent student', async () => {
      mockStudentRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new AddDocumentCommand(
        validStudentId,
        validDocumentId,
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject non-existent document', async () => {
      mockDocumentRepository.findById = vi.fn().mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new AddDocumentCommand(
        validStudentId,
        validDocumentId,
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should reject document not owned by student', async () => {
      const otherUserId = UserId.generate().value
      const mockDocument = {
        id: { value: validDocumentId },
        userId: {
          value: otherUserId,
          equals: (other: any) => other?.value === otherUserId
        },
      }
      mockDocumentRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockDocument))

      const command = new AddDocumentCommand(
        validStudentId,
        validDocumentId,
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('does not belong')
      }
    })

    it('should handle domain conflict errors', async () => {
      const mockStudent = {
        id: { value: validStudentId, equals: (other: any) => other?.value === validStudentId },
        addDocument: vi.fn().mockReturnValue(
          Result.fail(new Error('Document already added'))
        ),
      }
      mockStudentRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockStudent))

      const command = new AddDocumentCommand(
        validStudentId,
        validDocumentId,
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should handle repository update errors', async () => {
      mockStudentRepository.update = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new AddDocumentCommand(
        validStudentId,
        validDocumentId,
        'passport'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should accept all valid document types', async () => {
      const documentTypes = [
        'passport',
        'transcript',
        'degree_certificate',
        'english_proficiency',
        'financial_statement',
        'recommendation_letter',
        'personal_statement',
        'cv',
        'birth_certificate',
        'medical_report',
        'other',
      ] as const

      for (const docType of documentTypes) {
        const command = new AddDocumentCommand(
          validStudentId,
          validDocumentId,
          docType
        )

        const result = await handler.execute(command)
        expect(Result.isOk(result)).toBe(true)
      }
    })
  })
})
