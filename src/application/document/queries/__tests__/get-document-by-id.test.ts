/**
 * Get Document By ID Query Handler Tests
 *
 * Comprehensive tests for the GetDocumentByIdHandler ensuring:
 * - Valid document retrieval
 * - Authorization checks
 * - Error handling
 * - DTO mapping
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { GetDocumentByIdQuery, GetDocumentByIdHandler } from '../get-document-by-id'
import { Result } from '@/domain/shared/types'
import { Document } from '@/domain/document/aggregates/document'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { DocumentType } from '@/domain/document/value-objects/document-type'
import { FileHash } from '@/domain/document/value-objects/file-hash'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { createMockDocumentRepository } from '@/test'
import { AppErrorCodes } from '@/application/shared/errors'

describe('GetDocumentByIdHandler', () => {
  let handler: GetDocumentByIdHandler
  let mockRepository: ReturnType<typeof createMockDocumentRepository>
  let validDocumentId: DocumentId
  let validUserId: UserId
  let testDocument: Document

  beforeEach(() => {
    mockRepository = createMockDocumentRepository()
    handler = new GetDocumentByIdHandler(mockRepository)
    validDocumentId = DocumentId.generate()
    validUserId = UserId.generate()

    testDocument = Document.create({
      userId: validUserId,
      documentType: DocumentType.bankStatement(),
      fileName: 'test.pdf',
      fileSizeBytes: 1024 * 100,
      mimeType: 'application/pdf',
      storageKey: 'documents/test.pdf',
      fileHash: FileHash.create('a'.repeat(64)).value,
    }).value
  })

  describe('execute', () => {
    it('should return document DTO for valid document', async () => {
      mockRepository.findById.mockResolvedValue(Result.ok(testDocument))

      const query = new GetDocumentByIdQuery(validDocumentId.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id).toBe(validDocumentId.value)
        expect(result.value.userId).toBe(validUserId.value)
        expect(result.value.documentType).toBe('bank_statement')
      }
      expect(mockRepository.findById).toHaveBeenCalledWith(validDocumentId)
    })

    it('should reject invalid document ID', async () => {
      const query = new GetDocumentByIdQuery('invalid-id')
      const result = await handler.execute(query)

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

      const query = new GetDocumentByIdQuery(validDocumentId.value)
      const result = await handler.execute(query)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
      }
    })

    it('should enforce authorization when requestingUserId provided', async () => {
      const differentUserId = UserId.generate()
      mockRepository.findById.mockResolvedValue(Result.ok(testDocument))

      const query = new GetDocumentByIdQuery(
        validDocumentId.value,
        differentUserId.value
      )
      const result = await handler.execute(query)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should allow access when requestingUserId matches document owner', async () => {
      mockRepository.findById.mockResolvedValue(Result.ok(testDocument))

      const query = new GetDocumentByIdQuery(
        validDocumentId.value,
        validUserId.value
      )
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should allow access without requestingUserId (public access)', async () => {
      mockRepository.findById.mockResolvedValue(Result.ok(testDocument))

      const query = new GetDocumentByIdQuery(validDocumentId.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should map document to DTO correctly', async () => {
      mockRepository.findById.mockResolvedValue(Result.ok(testDocument))

      const query = new GetDocumentByIdQuery(validDocumentId.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const dto = result.value
        expect(dto).toHaveProperty('id')
        expect(dto).toHaveProperty('userId')
        expect(dto).toHaveProperty('documentType')
        expect(dto).toHaveProperty('status')
        expect(dto).toHaveProperty('currentVersion')
        expect(dto).toHaveProperty('createdAt')
        expect(dto).toHaveProperty('updatedAt')
      }
    })
  })
})

