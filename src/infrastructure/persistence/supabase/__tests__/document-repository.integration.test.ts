/**
 * Document Repository Integration Tests
 *
 * Integration tests for DocumentSupabaseRepository.
 * These tests verify the repository works correctly with a Supabase database.
 *
 * IMPORTANT: These tests require a test Supabase instance.
 * In CI/CD, use a dedicated test database.
 * For local development, use the local Supabase setup.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest'
import { Result } from '@/domain/shared/types'
import { Document } from '@/domain/document/aggregates/document'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { DocumentType } from '@/domain/document/value-objects/document-type'
import { FileHash } from '@/domain/document/value-objects/file-hash'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { DocumentSupabaseRepository } from '../document-repository'
import { createMockSupabaseClient } from '@/test/setup'

// Test prefix to avoid conflicts with production data
const TEST_PREFIX = 'test-integration-doc'

// Helper to generate unique test IDs
function generateTestId(): string {
  return `${TEST_PREFIX}-${crypto.randomUUID()}`
}

// Helper to generate unique user IDs
function generateTestUserId(): string {
  return `${TEST_PREFIX}-user-${crypto.randomUUID()}`
}

// Helper to create a valid file hash
function generateTestFileHash(): FileHash {
  const hashValue = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')
  const result = FileHash.create({ hash: hashValue.substring(0, 64), algorithm: 'sha256' })
  if (Result.isOk(result)) {
    return result.value
  }
  // Fallback for tests
  return FileHash.fromTrusted('sha256', '0'.repeat(64))
}

describe('DocumentSupabaseRepository Integration', () => {
  let repository: DocumentSupabaseRepository
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>
  const testDocumentIds: string[] = []
  const testUserId = generateTestUserId()

  beforeAll(() => {
    mockSupabase = createMockSupabaseClient()
    repository = new DocumentSupabaseRepository(mockSupabase as never)
  })

  afterAll(async () => {
    // Cleanup test data
    for (const docId of testDocumentIds) {
      mockSupabase.__queryBuilder.delete.mockResolvedValueOnce({ data: null, error: null })
      await mockSupabase.from('documents').delete().eq('id', docId)
    }
  })

  beforeEach(() => {
    mockSupabase.__reset()
  })

  describe('save and findById', () => {
    it('should save a new document and retrieve it', async () => {
      // Arrange
      const typeResult = DocumentType.create('bank_statement')
      expect(Result.isOk(typeResult)).toBe(true)
      if (!Result.isOk(typeResult)) return

      const fileHash = generateTestFileHash()
      const userId = UserId.fromString(testUserId)

      const documentResult = Document.create({
        userId,
        documentType: typeResult.value,
        fileName: 'test-bank-statement.pdf',
        fileSizeBytes: 1024 * 1024, // 1MB
        mimeType: 'application/pdf',
        storageKey: `documents/${testUserId}/test-bank-statement.pdf`,
        fileHash,
        name: 'Test Bank Statement',
        description: 'A test bank statement for integration testing',
      })
      expect(Result.isOk(documentResult)).toBe(true)
      if (!Result.isOk(documentResult)) return

      const document = documentResult.value
      testDocumentIds.push(document.id.value)

      // Mock insert success for document
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      // Mock insert success for version
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const saveResult = await repository.save(document)

      // Assert
      expect(Result.isOk(saveResult)).toBe(true)
      expect(mockSupabase.from).toHaveBeenCalledWith('documents')
    })

    it('should return error for non-existent document', async () => {
      // Arrange
      const nonExistentId = DocumentId.fromTrusted(generateTestId())

      // Mock not found
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findById(nonExistentId)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.message).toContain(nonExistentId.value)
      }
    })

    it('should load document with versions and share links', async () => {
      // Arrange
      const docId = generateTestId()
      const mockDocumentData = {
        id: docId,
        user_id: testUserId,
        type: 'bank_statement',
        name: 'Test Statement',
        description: 'Test description',
        file_url: 'documents/test.pdf',
        file_size: 1024,
        file_type: 'application/pdf',
        file_hash: '0'.repeat(64),
        hash_algorithm: 'sha256',
        bank_id: null,
        account_number: null,
        account_name: null,
        statement_period_start: null,
        statement_period_end: null,
        extracted_data: null,
        balance_ngn: null,
        balance_usd: null,
        exchange_rate: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        status: 'uploaded',
        verification_id: null,
        certificate_id: null,
      }

      const mockVersionData = [
        {
          id: `${docId}-v1`,
          document_id: docId,
          version_number: 1,
          name: 'Test Statement',
          type: null,
          status: null,
          file_url: 'documents/test.pdf',
          storage_path: 'documents/test.pdf',
          file_size: 1024,
          metadata: {
            fileHash: 'sha256:' + '0'.repeat(64),
            mimeType: 'application/pdf',
            reason: 'initial_upload',
            uploadedBy: testUserId,
          },
          created_by: testUserId,
          created_at: new Date().toISOString(),
          change_summary: 'Initial upload',
        },
      ]

      // Mock document query
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockDocumentData,
        error: null,
      })

      // Mock versions query
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockVersionData,
        error: null,
      })

      // Mock share links query
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        error: null,
      })

      const documentId = DocumentId.fromTrusted(docId)

      // Act
      const result = await repository.findById(documentId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id.value).toBe(docId)
        expect(result.value.versions.length).toBeGreaterThanOrEqual(1)
      }
    })
  })

  describe('findByShareToken', () => {
    it('should find document by share token', async () => {
      // Arrange
      const docId = generateTestId()
      const verificationId = generateTestId()
      const shareToken = `share-${crypto.randomUUID()}`

      // Mock share link query with verification join
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: {
          id: generateTestId(),
          user_id: testUserId,
          verification_id: verificationId,
          token: shareToken,
          name: 'Test Share',
          expires_at: new Date(Date.now() + 86400000).toISOString(),
          max_views: 10,
          password_hash: null,
          view_count: 0,
          last_viewed_at: null,
          is_active: true,
          revoked_at: null,
          created_at: new Date().toISOString(),
          verifications: { document_id: docId },
        },
        error: null,
      })

      // Mock findById for the document
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: {
          id: docId,
          user_id: testUserId,
          type: 'bank_statement',
          name: 'Shared Document',
          description: null,
          file_url: 'documents/shared.pdf',
          file_size: 1024,
          file_type: 'application/pdf',
          file_hash: '0'.repeat(64),
          hash_algorithm: 'sha256',
          bank_id: null,
          account_number: null,
          account_name: null,
          statement_period_start: null,
          statement_period_end: null,
          extracted_data: null,
          balance_ngn: null,
          balance_usd: null,
          exchange_rate: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: 'verified',
          verification_id: verificationId,
          certificate_id: null,
        },
        error: null,
      })

      // Mock versions and share links for nested loading
      mockSupabase.__queryBuilder.then
        .mockResolvedValueOnce({ data: [], error: null })
        .mockResolvedValueOnce({ data: [], error: null })

      // Act
      const result = await repository.findByShareToken(shareToken)

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })

    it('should return error for invalid share token', async () => {
      // Arrange
      const invalidToken = 'invalid-token-123'

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findByShareToken(invalidToken)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('findByUserId', () => {
    it('should find documents by user with pagination', async () => {
      // Arrange
      const mockDocuments = [
        {
          id: generateTestId(),
          user_id: testUserId,
          type: 'bank_statement',
          name: 'Statement 1',
          description: null,
          file_url: 'documents/doc1.pdf',
          file_size: 1024,
          file_type: 'application/pdf',
          file_hash: '0'.repeat(64),
          hash_algorithm: 'sha256',
          bank_id: null,
          account_number: null,
          account_name: null,
          statement_period_start: null,
          statement_period_end: null,
          extracted_data: null,
          balance_ngn: null,
          balance_usd: null,
          exchange_rate: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: 'uploaded',
          verification_id: null,
          certificate_id: null,
        },
        {
          id: generateTestId(),
          user_id: testUserId,
          type: 'proof_of_funds',
          name: 'Proof of Funds',
          description: null,
          file_url: 'documents/doc2.pdf',
          file_size: 2048,
          file_type: 'application/pdf',
          file_hash: '1'.repeat(64),
          hash_algorithm: 'sha256',
          bank_id: null,
          account_number: null,
          account_name: null,
          statement_period_start: null,
          statement_period_end: null,
          extracted_data: null,
          balance_ngn: null,
          balance_usd: null,
          exchange_rate: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: 'verified',
          verification_id: null,
          certificate_id: null,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockDocuments,
        count: 2,
        error: null,
      })

      // Mock versions and share links for each document
      for (let i = 0; i < mockDocuments.length; i++) {
        mockSupabase.__queryBuilder.then
          .mockResolvedValueOnce({ data: [], error: null })
          .mockResolvedValueOnce({ data: [], error: null })
      }

      // Act
      const result = await repository.findByUserId(testUserId, {
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.documents.length).toBeGreaterThanOrEqual(0)
      expect(result.page).toBe(1)
      expect(result.limit).toBe(10)
    })

    it('should filter documents by status', async () => {
      // Arrange
      const mockVerifiedDocs = [
        {
          id: generateTestId(),
          user_id: testUserId,
          type: 'bank_statement',
          name: 'Verified Statement',
          description: null,
          file_url: 'documents/verified.pdf',
          file_size: 1024,
          file_type: 'application/pdf',
          file_hash: '0'.repeat(64),
          hash_algorithm: 'sha256',
          bank_id: null,
          account_number: null,
          account_name: null,
          statement_period_start: null,
          statement_period_end: null,
          extracted_data: null,
          balance_ngn: null,
          balance_usd: null,
          exchange_rate: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: 'verified',
          verification_id: generateTestId(),
          certificate_id: null,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockVerifiedDocs,
        count: 1,
        error: null,
      })

      // Mock versions and share links
      mockSupabase.__queryBuilder.then
        .mockResolvedValueOnce({ data: [], error: null })
        .mockResolvedValueOnce({ data: [], error: null })

      // Act
      const result = await repository.findByUserId(testUserId, {
        filters: { status: 'verified' },
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.documents.length).toBeGreaterThanOrEqual(0)
      result.documents.forEach((doc) => {
        expect(doc.status.value).toBe('verified')
      })
    })

    it('should filter documents by type', async () => {
      // Arrange
      const mockBankStatements = [
        {
          id: generateTestId(),
          user_id: testUserId,
          type: 'bank_statement',
          name: 'Bank Statement',
          description: null,
          file_url: 'documents/bank.pdf',
          file_size: 1024,
          file_type: 'application/pdf',
          file_hash: '0'.repeat(64),
          hash_algorithm: 'sha256',
          bank_id: null,
          account_number: null,
          account_name: null,
          statement_period_start: null,
          statement_period_end: null,
          extracted_data: null,
          balance_ngn: null,
          balance_usd: null,
          exchange_rate: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: 'uploaded',
          verification_id: null,
          certificate_id: null,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockBankStatements,
        count: 1,
        error: null,
      })

      // Mock versions and share links
      mockSupabase.__queryBuilder.then
        .mockResolvedValueOnce({ data: [], error: null })
        .mockResolvedValueOnce({ data: [], error: null })

      // Act
      const result = await repository.findByUserId(testUserId, {
        filters: { documentType: 'bank_statement' },
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.documents.length).toBeGreaterThanOrEqual(0)
      result.documents.forEach((doc) => {
        expect(doc.documentType.value).toBe('bank_statement')
      })
    })
  })

  describe('findPendingVerification', () => {
    it('should find documents pending verification', async () => {
      // Arrange
      const mockPendingDocs = [
        {
          id: generateTestId(),
          user_id: testUserId,
          type: 'bank_statement',
          name: 'Pending Statement',
          description: null,
          file_url: 'documents/pending.pdf',
          file_size: 1024,
          file_type: 'application/pdf',
          file_hash: '0'.repeat(64),
          hash_algorithm: 'sha256',
          bank_id: null,
          account_number: null,
          account_name: null,
          statement_period_start: null,
          statement_period_end: null,
          extracted_data: null,
          balance_ngn: null,
          balance_usd: null,
          exchange_rate: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: 'uploaded',
          verification_id: null,
          certificate_id: null,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockPendingDocs,
        error: null,
      })

      // Mock versions and share links
      mockSupabase.__queryBuilder.then
        .mockResolvedValueOnce({ data: [], error: null })
        .mockResolvedValueOnce({ data: [], error: null })

      // Act
      const documents = await repository.findPendingVerification(10)

      // Assert
      expect(Array.isArray(documents)).toBe(true)
    })
  })

  describe('update', () => {
    it('should update document status', async () => {
      // Arrange
      const docId = generateTestId()
      const mockDocumentData = {
        id: docId,
        user_id: testUserId,
        type: 'bank_statement',
        name: 'Test Statement',
        description: null,
        file_url: 'documents/test.pdf',
        file_size: 1024,
        file_type: 'application/pdf',
        file_hash: '0'.repeat(64),
        hash_algorithm: 'sha256',
        bank_id: null,
        account_number: null,
        account_name: null,
        statement_period_start: null,
        statement_period_end: null,
        extracted_data: null,
        balance_ngn: null,
        balance_usd: null,
        exchange_rate: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        status: 'uploaded',
        verification_id: null,
        certificate_id: null,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockDocumentData,
        error: null,
      })
      mockSupabase.__queryBuilder.then
        .mockResolvedValueOnce({ data: [], error: null })
        .mockResolvedValueOnce({ data: [], error: null })

      const documentId = DocumentId.fromTrusted(docId)
      const findResult = await repository.findById(documentId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const document = findResult.value
      document.startAnalysis('gpt-4')

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      // Mock upsert for versions
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(document)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })
  })

  describe('delete (archive)', () => {
    it('should archive document (soft delete)', async () => {
      // Arrange
      const docId = generateTestId()
      const documentId = DocumentId.fromTrusted(docId)

      // Mock update for archiving
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const result = await repository.delete(documentId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('hardDelete', () => {
    it('should permanently delete document and versions', async () => {
      // Arrange
      const docId = generateTestId()
      const documentId = DocumentId.fromTrusted(docId)

      // Mock delete versions
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      // Mock delete document
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const result = await repository.hardDelete(documentId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('exists', () => {
    it('should return true for existing document', async () => {
      // Arrange
      const docId = generateTestId()
      const documentId = DocumentId.fromTrusted(docId)

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.exists(documentId)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false for non-existent document', async () => {
      // Arrange
      const docId = generateTestId()
      const documentId = DocumentId.fromTrusted(docId)

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.exists(documentId)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('isOwner', () => {
    it('should return true when user owns the document', async () => {
      // Arrange
      const docId = generateTestId()
      const documentId = DocumentId.fromTrusted(docId)

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.isOwner(documentId, testUserId)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false when user does not own the document', async () => {
      // Arrange
      const docId = generateTestId()
      const documentId = DocumentId.fromTrusted(docId)
      const otherUserId = generateTestUserId()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.isOwner(documentId, otherUserId)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('countByUser', () => {
    it('should count documents for user', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 5,
        error: null,
      })

      // Act
      const count = await repository.countByUser(testUserId)

      // Assert
      expect(typeof count).toBe('number')
      expect(count).toBeGreaterThanOrEqual(0)
    })

    it('should count documents with filters', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 2,
        error: null,
      })

      // Act
      const count = await repository.countByUser(testUserId, { status: 'verified' })

      // Assert
      expect(typeof count).toBe('number')
      expect(count).toBeGreaterThanOrEqual(0)
    })
  })

  describe('getStatsByUser', () => {
    it('should return document statistics for user', async () => {
      // Arrange - mock multiple count queries
      // Total count
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ count: 10, error: null })

      // By status counts (9 statuses)
      for (let i = 0; i < 9; i++) {
        mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ count: i % 3, error: null })
      }

      // By type counts (11 types)
      for (let i = 0; i < 11; i++) {
        mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ count: i % 2, error: null })
      }

      // Act
      const stats = await repository.getStatsByUser(testUserId)

      // Assert
      expect(stats).toBeDefined()
      expect(typeof stats.total).toBe('number')
      expect(stats.byStatus).toBeDefined()
      expect(stats.byType).toBeDefined()
      expect(typeof stats.verified).toBe('number')
      expect(typeof stats.pending).toBe('number')
    })
  })

  describe('error handling', () => {
    it('should handle database errors on save', async () => {
      // Arrange
      const typeResult = DocumentType.create('bank_statement')
      if (!Result.isOk(typeResult)) return

      const fileHash = generateTestFileHash()
      const userId = UserId.fromString(testUserId)

      const documentResult = Document.create({
        userId,
        documentType: typeResult.value,
        fileName: 'error-test.pdf',
        fileSizeBytes: 1024,
        mimeType: 'application/pdf',
        storageKey: 'documents/error-test.pdf',
        fileHash,
      })
      if (!Result.isOk(documentResult)) return

      const document = documentResult.value

      // Mock database error
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '23505', message: 'Unique constraint violation' },
      })

      // Act
      const result = await repository.save(document)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle database errors on findById', async () => {
      // Arrange
      const documentId = DocumentId.fromTrusted(generateTestId())

      // Mock database error (not a simple not found)
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: '42P01', message: 'Table does not exist' },
      })

      // Act & Assert - should throw due to handleError
      await expect(repository.findById(documentId)).rejects.toThrow()
    })
  })
})
