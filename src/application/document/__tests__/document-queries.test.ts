/**
 * Document Query Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { GetDocumentByIdQuery, GetDocumentByIdHandler } from '../queries/get-document-by-id'
import { GetUserDocumentsQuery, GetUserDocumentsHandler } from '../queries/get-user-documents'
import { GetDocumentStatusQuery, GetDocumentStatusHandler } from '../queries/get-document-status'
import { Result } from '@/domain/shared/types'
import { Document } from '@/domain/document/aggregates/document'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { DocumentType } from '@/domain/document/value-objects/document-type'
import { DocumentStatus } from '@/domain/document/value-objects/document-status'
import { FileHash } from '@/domain/document/value-objects/file-hash'
import { DocumentVersion } from '@/domain/document/entities/document-version'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

// Valid UUIDs for testing
const TEST_DOC_ID = '550e8400-e29b-41d4-a716-446655440000'
const TEST_DOC_ID_2 = '550e8400-e29b-41d4-a716-446655440001'
const TEST_USER_ID = '550e8400-e29b-41d4-a716-446655440002'
const TEST_OTHER_USER_ID = '550e8400-e29b-41d4-a716-446655440003'
const TEST_VERSION_ID = '550e8400-e29b-41d4-a716-446655440004'
// Valid SHA-256 hash (64 hex characters)
const TEST_FILE_HASH = 'abc123def456789abc123def456789abcdef0123456789abcdef0123456789ab'

function createMockDocument(overrides: Partial<{
  id: string
  userId: string
  status: DocumentStatus
}> = {}) {
  const docId = DocumentId.fromString(overrides.id ?? TEST_DOC_ID)
  const userId = UserId.fromString(overrides.userId ?? TEST_USER_ID)

  // Create a mock version
  const versionResult = DocumentVersion.createInitial({
    documentId: docId.value,
    fileHash: FileHash.fromHash(TEST_FILE_HASH, 'sha256'),
    fileName: 'test.pdf',
    fileSizeBytes: 1024,
    mimeType: 'application/pdf',
    storageKey: 'storage/test.pdf',
    uploadedBy: userId.value,
  })

  const version = Result.isOk(versionResult) ? versionResult.value : null

  return Document.reconstitute({
    id: docId,
    userId,
    documentType: DocumentType.fromString('bank_statement'),
    status: overrides.status ?? DocumentStatus.uploaded(),
    name: 'Test Document',
    description: null,
    currentVersionId: version?.id.value ?? TEST_VERSION_ID,
    versions: version ? [version] : [],
    extractedData: null,
    shareLinks: [],
    verificationId: null,
    certificateId: null,
    auditInfo: {
      createdAt: new Date(),
      createdBy: userId.value,
      updatedAt: new Date(),
      updatedBy: userId.value,
    },
    version: 1,
  })
}

describe('GetDocumentByIdHandler', () => {
  let handler: GetDocumentByIdHandler
  let mockRepository: IDocumentRepository
  let mockDocument: Document

  beforeEach(() => {
    mockDocument = createMockDocument()

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockDocument)),
      findByShareToken: vi.fn(),
      findByUserId: vi.fn(),
      findPendingVerification: vi.fn(),
      exists: vi.fn(),
      isOwner: vi.fn(),
      save: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      hardDelete: vi.fn(),
      countByUser: vi.fn(),
      getStatsByUser: vi.fn(),
    }

    handler = new GetDocumentByIdHandler(mockRepository)
  })

  describe('execute', () => {
    it('should return document DTO for valid ID', async () => {
      const query = new GetDocumentByIdQuery(TEST_DOC_ID)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id).toBe(TEST_DOC_ID)
        expect(result.value.userId).toBe(TEST_USER_ID)
        expect(result.value.documentType).toBe('bank_statement')
      }
    })

    it('should reject with invalid document ID', async () => {
      const query = new GetDocumentByIdQuery('')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should return not found for non-existent document', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Not found' })
      )

      const query = new GetDocumentByIdQuery(TEST_DOC_ID)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should reject unauthorized access', async () => {
      const query = new GetDocumentByIdQuery(TEST_DOC_ID, TEST_OTHER_USER_ID)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_UNAUTHORIZED')
      }
    })

    it('should allow access by document owner', async () => {
      const query = new GetDocumentByIdQuery(TEST_DOC_ID, TEST_USER_ID)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('handlesQuery', () => {
    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('document.getDocumentById')
    })
  })
})

describe('GetUserDocumentsHandler', () => {
  let handler: GetUserDocumentsHandler
  let mockRepository: IDocumentRepository

  beforeEach(() => {
    const mockDocuments = [
      createMockDocument({ id: TEST_DOC_ID }),
      createMockDocument({ id: TEST_DOC_ID_2 }),
    ]

    mockRepository = {
      findById: vi.fn(),
      findByShareToken: vi.fn(),
      findByUserId: vi.fn().mockResolvedValue({
        documents: mockDocuments,
        total: 2,
        page: 1,
        limit: 20,
        hasMore: false,
      }),
      findPendingVerification: vi.fn(),
      exists: vi.fn(),
      isOwner: vi.fn(),
      save: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      hardDelete: vi.fn(),
      countByUser: vi.fn(),
      getStatsByUser: vi.fn(),
    }

    handler = new GetUserDocumentsHandler(mockRepository)
  })

  describe('execute', () => {
    it('should return paginated documents for user', async () => {
      const query = new GetUserDocumentsQuery(TEST_USER_ID)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.items).toHaveLength(2)
        expect(result.value.total).toBe(2)
        expect(result.value.hasMore).toBe(false)
      }
    })

    it('should reject with empty user ID', async () => {
      const query = new GetUserDocumentsQuery('')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should support filtering options', async () => {
      const query = new GetUserDocumentsQuery(TEST_USER_ID, {
        status: 'verified',
        documentType: 'bank_statement',
        page: 1,
        limit: 10,
      })

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.findByUserId).toHaveBeenCalledWith(
        TEST_USER_ID,
        expect.objectContaining({
          filters: expect.objectContaining({
            status: 'verified',
            documentType: 'bank_statement',
          }),
          page: 1,
          limit: 10,
        })
      )
    })
  })

  describe('handlesQuery', () => {
    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('document.getUserDocuments')
    })
  })
})

describe('GetDocumentStatusHandler', () => {
  let handler: GetDocumentStatusHandler
  let mockRepository: IDocumentRepository

  beforeEach(() => {
    const verifiedDocument = createMockDocument({
      status: DocumentStatus.verified(),
    })

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(verifiedDocument)),
      findByShareToken: vi.fn(),
      findByUserId: vi.fn(),
      findPendingVerification: vi.fn(),
      exists: vi.fn(),
      isOwner: vi.fn(),
      save: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      hardDelete: vi.fn(),
      countByUser: vi.fn(),
      getStatsByUser: vi.fn(),
    }

    handler = new GetDocumentStatusHandler(mockRepository)
  })

  describe('execute', () => {
    it('should return status DTO for verified document', async () => {
      const query = new GetDocumentStatusQuery(TEST_DOC_ID)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.documentId).toBe(TEST_DOC_ID)
        expect(result.value.status).toBe('verified')
        expect(result.value.isVerified).toBe(true)
        expect(result.value.isRejected).toBe(false)
      }
    })
  })

  describe('handlesQuery', () => {
    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('document.getDocumentStatus')
    })
  })
})
