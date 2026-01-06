/**
 * Document Aggregate Root Tests
 *
 * Comprehensive tests for the Document aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - Invariants are enforced
 * - DDD patterns are properly implemented
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Document } from '../document'
import { DocumentId } from '../../value-objects/document-id'
import { DocumentType } from '../../value-objects/document-type'
import { DocumentStatus } from '../../value-objects/document-status'
import { FileHash } from '../../value-objects/file-hash'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import {
  DocumentUploadedEvent,
  DocumentAnalysisStartedEvent,
  DocumentVerifiedEvent,
  DocumentRejectedEvent,
} from '../../events/document-events'

describe('Document', () => {
  let validUserId: UserId
  let validDocumentType: DocumentType
  let validFileHash: FileHash

  beforeEach(() => {
    validUserId = UserId.generate()
    validDocumentType = DocumentType.create('bank_statement').value
    // SHA-256 requires a 64-character hex string
    validFileHash = FileHash.create('a'.repeat(64)).value
  })

  describe('create factory method', () => {
    it('should create a new document with required fields', () => {
      const result = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const document = result.value
        expect(document.userId.equals(validUserId)).toBe(true)
        expect(document.documentType.equals(validDocumentType)).toBe(true)
        expect(document.status.value).toBe('pending')
        expect(document.versionCount).toBe(1)
      }
    })

    it('should create document with name and description', () => {
      const result = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
        name: 'Bank Statement',
        description: 'January 2024 statement',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.name).toBe('Bank Statement')
        expect(result.value.description).toBe('January 2024 statement')
      }
    })

    it('should raise DocumentUploadedEvent on creation', () => {
      const result = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const events = result.value.domainEvents
        expect(events).toHaveLength(1)
        expect(events[0]).toBeInstanceOf(DocumentUploadedEvent)
      }
    })

    it('should create document with initial version', () => {
      const result = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.versionCount).toBe(1)
        expect(result.value.currentVersion).toBeDefined()
        expect(result.value.currentVersion.fileName).toBe('test-document.pdf')
      }
    })
  })

  describe('startAnalysis', () => {
    it('should start document analysis', () => {
      const document = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      }).value
      document.clearDomainEvents()

      document.startAnalysis()

      expect(document.status.value).toBe('processing')
      const events = document.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(DocumentAnalysisStartedEvent)
    })

    it('should not start analysis if already processing', () => {
      const document = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      }).value
      document.startAnalysis()
      document.clearDomainEvents()

      document.startAnalysis()

      expect(document.domainEvents).toHaveLength(0)
    })
  })

  describe('markVerified', () => {
    it('should mark document as verified', () => {
      const document = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      }).value
      document.startAnalysis()
      document.clearDomainEvents()

      document.markVerified()

      expect(document.status.value).toBe('verified')
      const events = document.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(DocumentVerifiedEvent)
    })
  })

  describe('reject', () => {
    it('should reject document with reason', () => {
      const document = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      }).value
      document.startAnalysis()
      document.clearDomainEvents()

      const reason = 'Document quality too low'
      document.reject(reason)

      expect(document.status.value).toBe('rejected')
      const events = document.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(DocumentRejectedEvent)
    })
  })

  describe('addVersion', () => {
    it('should add a new document version', () => {
      const document = Document.create({
        userId: validUserId,
        documentType: validDocumentType,
        fileName: 'test-document.pdf',
        fileSizeBytes: 1024 * 100,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test.pdf',
        fileHash: validFileHash,
      }).value
      const initialVersionCount = document.versionCount
      document.clearDomainEvents()

      // SHA-256 requires a 64-character hex string
      const newFileHash = FileHash.create('b'.repeat(64)).value
      document.addVersion({
        fileName: 'test-document-v2.pdf',
        fileSizeBytes: 1024 * 150,
        mimeType: 'application/pdf',
        storageKey: 'documents/test/test-v2.pdf',
        fileHash: newFileHash,
        reason: 'Updated document',
      })

      expect(document.versionCount).toBe(initialVersionCount + 1)
      expect(document.currentVersion.fileName).toBe('test-document-v2.pdf')
      const events = document.domainEvents
      expect(events.length).toBeGreaterThan(0)
    })
  })
})

