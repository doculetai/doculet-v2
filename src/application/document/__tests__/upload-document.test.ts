/**
 * Upload Document Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { UploadDocumentCommand, UploadDocumentHandler } from '../commands/upload-document'
import { Result } from '@/domain/shared/types'
import type { IDocumentRepository } from '@/domain/document/repositories'

// Valid UUIDs for testing
const TEST_USER_ID = '550e8400-e29b-41d4-a716-446655440000'
const _TEST_USER_ID_2 = '550e8400-e29b-41d4-a716-446655440001'
// Valid SHA-256 hash (64 hex characters)
const TEST_FILE_HASH = 'abc123def456789abc123def456789abcdef0123456789abcdef0123456789ab'

describe('UploadDocumentHandler', () => {
  let handler: UploadDocumentHandler
  let mockRepository: IDocumentRepository

  beforeEach(() => {
    // Create mock repository
    mockRepository = {
      findById: vi.fn(),
      findByShareToken: vi.fn(),
      findByUserId: vi.fn(),
      findPendingVerification: vi.fn(),
      exists: vi.fn(),
      isOwner: vi.fn(),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      delete: vi.fn(),
      hardDelete: vi.fn(),
      countByUser: vi.fn(),
      getStatsByUser: vi.fn(),
    }

    handler = new UploadDocumentHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully upload a document with valid inputs', async () => {
      const command = new UploadDocumentCommand(
        TEST_USER_ID,
        'bank_statement',
        'statement.pdf',
        1024 * 1024, // 1MB
        'application/pdf',
        'storage/key/statement.pdf',
        TEST_FILE_HASH
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeDefined()
        expect(typeof result.value).toBe('string')
      }
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should reject upload with invalid user ID', async () => {
      const command = new UploadDocumentCommand(
        '', // Invalid empty user ID
        'bank_statement',
        'statement.pdf',
        1024,
        'application/pdf',
        'storage/key/statement.pdf',
        TEST_FILE_HASH
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject upload with invalid document type', async () => {
      const command = new UploadDocumentCommand(
        TEST_USER_ID,
        'invalid_type' as 'bank_statement',
        'statement.pdf',
        1024,
        'application/pdf',
        'storage/key/statement.pdf',
        TEST_FILE_HASH
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject upload with invalid file hash', async () => {
      const command = new UploadDocumentCommand(
        TEST_USER_ID,
        'bank_statement',
        'statement.pdf',
        1024,
        'application/pdf',
        'storage/key/statement.pdf',
        'invalid' // Too short hash
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should handle repository save failure', async () => {
      mockRepository.save = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Database error' })
      )

      const command = new UploadDocumentCommand(
        TEST_USER_ID,
        'bank_statement',
        'statement.pdf',
        1024 * 1024,
        'application/pdf',
        'storage/key/statement.pdf',
        TEST_FILE_HASH
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('PERSISTENCE_ERROR')
      }
    })

    it('should include optional name and description', async () => {
      const command = new UploadDocumentCommand(
        TEST_USER_ID,
        'bank_statement',
        'statement.pdf',
        1024 * 1024,
        'application/pdf',
        'storage/key/statement.pdf',
        TEST_FILE_HASH,
        'My Bank Statement', // name
        'January 2024 statement' // description
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('document.upload')
    })
  })
})
