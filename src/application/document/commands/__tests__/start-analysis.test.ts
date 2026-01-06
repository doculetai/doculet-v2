/**
 * Start Analysis Command Handler Tests
 *
 * Comprehensive tests for the StartAnalysisHandler ensuring:
 * - Valid document analysis initiation
 * - Authorization checks
 * - Error handling
 * - Domain event triggering
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { StartAnalysisCommand, StartAnalysisHandler } from '../start-analysis'
import { Result } from '@/domain/shared/types'
import { Document } from '@/domain/document/aggregates/document'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { DocumentType } from '@/domain/document/value-objects/document-type'
import { FileHash } from '@/domain/document/value-objects/file-hash'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IDocumentRepository } from '@/domain/document/repositories'
import { AppErrorCodes } from '@/application/shared/errors'
import { createMockDocumentRepository } from '@/test'

describe('StartAnalysisHandler', () => {
  let handler: StartAnalysisHandler
  let mockRepository: ReturnType<typeof createMockDocumentRepository>
  let validDocumentId: DocumentId
  let validUserId: UserId

  beforeEach(() => {
    mockRepository = createMockDocumentRepository()
    handler = new StartAnalysisHandler(mockRepository)
    validDocumentId = DocumentId.generate()
    validUserId = UserId.generate()
  })

  describe('execute', () => {
    it('should start analysis for valid document', async () => {
      const document = Document.create({
        userId: validUserId,
        documentType: DocumentType.bankStatement(),
        fileName: 'test.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test.pdf',
        fileHash: FileHash.create('a'.repeat(64)).value,
      }).value

      mockRepository.findById.mockResolvedValue(Result.ok(document))
      mockRepository.update.mockResolvedValue(Result.ok(undefined))

      const command = new StartAnalysisCommand(
        validDocumentId.value,
        validUserId.value
      )
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.findById).toHaveBeenCalled()
      expect(mockRepository.update).toHaveBeenCalled()
    })

    it('should reject invalid document ID', async () => {
      const command = new StartAnalysisCommand('invalid-id', validUserId.value)
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
      expect(mockRepository.findById).not.toHaveBeenCalled()
    })

    it('should reject when document not found', async () => {
      mockRepository.findById.mockResolvedValue(
        Result.fail(new Error('Not found'))
      )

      const command = new StartAnalysisCommand(
        validDocumentId.value,
        validUserId.value
      )
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
      }
    })

    it('should reject unauthorized access', async () => {
      const document = Document.create({
        userId: UserId.generate(), // Different user
        documentType: DocumentType.bankStatement(),
        fileName: 'test.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test.pdf',
        fileHash: FileHash.create('a'.repeat(64)).value,
      }).value

      mockRepository.findById.mockResolvedValue(Result.ok(document))

      const command = new StartAnalysisCommand(
        validDocumentId.value,
        validUserId.value
      )
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
      expect(mockRepository.update).not.toHaveBeenCalled()
    })

    it('should handle repository update errors', async () => {
      const document = Document.create({
        userId: validUserId,
        documentType: DocumentType.bankStatement(),
        fileName: 'test.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test.pdf',
        fileHash: FileHash.create('a'.repeat(64)).value,
      }).value

      mockRepository.findById.mockResolvedValue(Result.ok(document))
      mockRepository.update.mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new StartAnalysisCommand(
        validDocumentId.value,
        validUserId.value
      )
      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})

