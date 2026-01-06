/**
 * Share Link Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CreateShareLinkCommand, CreateShareLinkHandler } from '../commands/create-share-link'
import { RevokeShareLinkCommand, RevokeShareLinkHandler } from '../commands/revoke-share-link'
import { Result } from '@/domain/shared/types'
import { Document } from '@/domain/document/aggregates/document'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { DocumentType } from '@/domain/document/value-objects/document-type'
import { DocumentStatus } from '@/domain/document/value-objects/document-status'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IDocumentRepository } from '@/domain/document/repositories'

// Valid UUIDs for testing
const TEST_DOC_ID = '550e8400-e29b-41d4-a716-446655440000'
const TEST_USER_ID = '550e8400-e29b-41d4-a716-446655440001'
const TEST_OTHER_USER_ID = '550e8400-e29b-41d4-a716-446655440002'
const TEST_VERSION_ID = '550e8400-e29b-41d4-a716-446655440003'
const TEST_VERIFICATION_ID = '550e8400-e29b-41d4-a716-446655440004'
const TEST_SHARE_LINK_ID = '550e8400-e29b-41d4-a716-446655440005'

describe('CreateShareLinkHandler', () => {
  let handler: CreateShareLinkHandler
  let mockRepository: IDocumentRepository
  let mockDocument: Document

  beforeEach(() => {
    // Create a mock verified document that can be shared
    mockDocument = Document.reconstitute({
      id: DocumentId.fromString(TEST_DOC_ID),
      userId: UserId.fromString(TEST_USER_ID),
      documentType: DocumentType.fromString('bank_statement'),
      status: DocumentStatus.verified(),
      name: 'Test Document',
      description: null,
      currentVersionId: TEST_VERSION_ID,
      versions: [],
      extractedData: null,
      shareLinks: [],
      verificationId: TEST_VERIFICATION_ID,
      certificateId: null,
      auditInfo: {
        createdAt: new Date(),
        createdBy: TEST_USER_ID,
        updatedAt: new Date(),
        updatedBy: TEST_USER_ID,
      },
      version: 1,
    })

    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockDocument)),
      findByShareToken: vi.fn(),
      findByUserId: vi.fn(),
      findPendingVerification: vi.fn(),
      exists: vi.fn(),
      isOwner: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      hardDelete: vi.fn(),
      countByUser: vi.fn(),
      getStatsByUser: vi.fn(),
    }

    handler = new CreateShareLinkHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully create a share link', async () => {
      const command = new CreateShareLinkCommand(
        TEST_DOC_ID,
        TEST_USER_ID,
        'My Share Link'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBeDefined()
      }
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should reject creation for non-existent document', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Not found' })
      )

      const command = new CreateShareLinkCommand(
        TEST_DOC_ID,
        TEST_USER_ID
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should reject creation by non-owner', async () => {
      const command = new CreateShareLinkCommand(
        TEST_DOC_ID,
        TEST_OTHER_USER_ID // Different from document owner
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_UNAUTHORIZED')
      }
    })

    it('should create share link with custom settings', async () => {
      const command = new CreateShareLinkCommand(
        TEST_DOC_ID,
        TEST_USER_ID,
        'Protected Link',
        {
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          maxViews: 10,
          requiresEmail: true,
          allowedDomains: ['university.edu'],
        }
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })
  })
})

describe('RevokeShareLinkHandler', () => {
  let handler: RevokeShareLinkHandler
  let mockRepository: IDocumentRepository

  beforeEach(() => {
    // This would need a document with an existing share link
    // For simplicity, we'll test the error cases
    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.fail({ message: 'Not found' })),
      findByShareToken: vi.fn(),
      findByUserId: vi.fn(),
      findPendingVerification: vi.fn(),
      exists: vi.fn(),
      isOwner: vi.fn(),
      save: vi.fn(),
      update: vi.fn().mockResolvedValue(Result.ok(undefined)),
      delete: vi.fn(),
      hardDelete: vi.fn(),
      countByUser: vi.fn(),
      getStatsByUser: vi.fn(),
    }

    handler = new RevokeShareLinkHandler(mockRepository)
  })

  describe('execute', () => {
    it('should reject revocation for non-existent document', async () => {
      const command = new RevokeShareLinkCommand(
        TEST_DOC_ID,
        TEST_SHARE_LINK_ID,
        TEST_USER_ID
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should reject revocation with invalid document ID', async () => {
      const command = new RevokeShareLinkCommand(
        '', // Invalid empty ID
        TEST_SHARE_LINK_ID,
        TEST_USER_ID
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('document.revokeShareLink')
    })
  })
})
