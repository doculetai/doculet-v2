/**
 * Upload Document Command Tests
 *
 * Example application layer test demonstrating how to test CQRS command handlers.
 * Follows Arrange-Act-Assert pattern with mock repository factories.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { UploadDocumentCommand, UploadDocumentHandler } from '../upload-document'
import { Result } from '@/domain/shared/types'
import type { IDocumentRepository } from '@/domain/document/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// ============================================================================
// Mock Repository Factory
// ============================================================================

/**
 * Creates a mock document repository with all methods stubbed.
 * Allows test-specific overrides via vi.fn() configuration.
 */
function createMockDocumentRepository(): IDocumentRepository {
  return {
    findById: vi.fn(),
    findByShareToken: vi.fn(),
    findByUserId: vi.fn(),
    findPendingVerification: vi.fn(),
    exists: vi.fn().mockResolvedValue(false),
    isOwner: vi.fn(),
    save: vi.fn().mockResolvedValue(Result.ok(undefined)),
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    delete: vi.fn(),
    hardDelete: vi.fn(),
    countByUser: vi.fn(),
    getStatsByUser: vi.fn(),
  }
}

// ============================================================================
// Test Data Factories
// ============================================================================

// Valid UUID v4 for testing
const VALID_USER_ID = '123e4567-e89b-42d3-a456-426614174000'

// Valid SHA-256 hash (64 hex characters)
const VALID_FILE_HASH = 'abc123def456789012345678901234567890abcdef0123456789abcdef012345'

/**
 * Create a valid upload command with sensible defaults.
 * Allows overriding specific properties for test scenarios.
 */
function createValidUploadCommand(overrides: Partial<{
  userId: string
  documentType: 'bank_statement' | 'proof_of_funds' | 'tax_return' | 'payslip' | 'other'
  fileName: string
  fileSizeBytes: number
  mimeType: string
  storageKey: string
  fileHash: string
  name?: string
  description?: string
}> = {}): UploadDocumentCommand {
  return new UploadDocumentCommand(
    overrides.userId ?? VALID_USER_ID,
    overrides.documentType ?? 'bank_statement',
    overrides.fileName ?? 'statement-january-2024.pdf',
    overrides.fileSizeBytes ?? 1024 * 1024, // 1MB
    overrides.mimeType ?? 'application/pdf',
    overrides.storageKey ?? 'documents/user-123/statement.pdf',
    overrides.fileHash ?? VALID_FILE_HASH,
    overrides.name,
    overrides.description
  )
}

// ============================================================================
// Tests
// ============================================================================

describe('UploadDocumentHandler', () => {
  let handler: UploadDocumentHandler
  let mockRepository: IDocumentRepository

  beforeEach(() => {
    // Arrange: Create fresh mock repository for each test
    mockRepository = createMockDocumentRepository()
    handler = new UploadDocumentHandler(mockRepository)
  })

  describe('successful upload', () => {
    it('should successfully upload a bank statement document', async () => {
      // Arrange
      const command = createValidUploadCommand({
        documentType: 'bank_statement',
        fileName: 'gtbank-statement-jan-2024.pdf',
      })

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeDefined()
        expect(typeof result.value).toBe('string') // Returns document ID
        expect(result.value.length).toBeGreaterThan(0)
      }
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully upload a proof of funds document', async () => {
      // Arrange
      const command = createValidUploadCommand({
        documentType: 'proof_of_funds',
        fileName: 'proof-of-funds.pdf',
      })

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should successfully upload with optional name and description', async () => {
      // Arrange
      const command = createValidUploadCommand({
        name: 'January 2024 Bank Statement',
        description: 'Monthly statement from GTBank for sponsorship application',
      })

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)

      // Verify the saved document includes metadata
      const savedDocument = (mockRepository.save as ReturnType<typeof vi.fn>).mock.calls[0][0]
      expect(savedDocument.name).toBe('January 2024 Bank Statement')
      expect(savedDocument.description).toBe('Monthly statement from GTBank for sponsorship application')
    })

    it('should generate a unique document ID', async () => {
      // Arrange
      const command1 = createValidUploadCommand({ fileName: 'document1.pdf' })
      const command2 = createValidUploadCommand({ fileName: 'document2.pdf' })

      // Act
      const result1 = await handler.execute(command1)
      const result2 = await handler.execute(command2)

      // Assert
      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)
      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value).not.toBe(result2.value)
      }
    })
  })

  describe('validation errors', () => {
    it('should reject upload with empty user ID', async () => {
      // Arrange
      const command = createValidUploadCommand({ userId: '' })

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid user ID')
      }
      expect(mockRepository.save).not.toHaveBeenCalled()
    })

    it('should reject upload with invalid document type', async () => {
      // Arrange
      const command = createValidUploadCommand({
        documentType: 'invalid_document_type' as 'bank_statement',
      })

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid document type')
      }
      expect(mockRepository.save).not.toHaveBeenCalled()
    })

    it('should reject upload with invalid file hash (too short)', async () => {
      // Arrange
      const command = createValidUploadCommand({
        fileHash: 'abc', // Too short for SHA-256
      })

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid file hash')
      }
      expect(mockRepository.save).not.toHaveBeenCalled()
    })

    it('should reject upload with empty file hash', async () => {
      // Arrange
      const command = createValidUploadCommand({ fileHash: '' })

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })

  describe('persistence errors', () => {
    it('should handle repository save failure gracefully', async () => {
      // Arrange
      const command = createValidUploadCommand()
      mockRepository.save = vi.fn().mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Connection timeout' })
      )

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toContain('Failed to save document')
      }
    })

    it('should propagate repository error message', async () => {
      // Arrange
      const command = createValidUploadCommand()
      const errorMessage = 'Unique constraint violation on file_hash'
      mockRepository.save = vi.fn().mockResolvedValue(
        Result.fail({ code: 'CONSTRAINT_ERROR', message: errorMessage })
      )

      // Act
      const result = await handler.execute(command)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toContain(errorMessage)
      }
    })
  })

  describe('handler metadata', () => {
    it('should have correct command type', () => {
      // Assert
      expect(handler.handlesCommand).toBe('document.upload')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      // Arrange & Act
      const command = createValidUploadCommand()

      // Assert
      expect(command.commandType).toBe('document.upload')
    })

    it('should store all properties correctly', () => {
      // Arrange & Act
      const command = new UploadDocumentCommand(
        'user-id-123',
        'bank_statement',
        'statement.pdf',
        2048,
        'application/pdf',
        'storage/key',
        'abc123hash',
        'My Statement',
        'Description here',
        'correlation-456'
      )

      // Assert
      expect(command.userId).toBe('user-id-123')
      expect(command.documentType).toBe('bank_statement')
      expect(command.fileName).toBe('statement.pdf')
      expect(command.fileSizeBytes).toBe(2048)
      expect(command.mimeType).toBe('application/pdf')
      expect(command.storageKey).toBe('storage/key')
      expect(command.fileHash).toBe('abc123hash')
      expect(command.name).toBe('My Statement')
      expect(command.description).toBe('Description here')
      expect(command.correlationId).toBe('correlation-456')
    })

    it('should allow optional name and description', () => {
      // Arrange & Act
      const command = createValidUploadCommand()

      // Assert
      expect(command.name).toBeUndefined()
      expect(command.description).toBeUndefined()
    })
  })
})
