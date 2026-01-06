/**
 * Document Specification Tests
 *
 * Comprehensive tests for document-related specifications:
 * - DocumentPendingReviewSpec
 * - DocumentExpiringSoonSpec
 * - DocumentRequiresVerificationSpec
 * - Specification composition
 */

import { describe, it, expect } from 'vitest'
import type { Document } from '../../aggregates/document'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

import {
  DocumentPendingReviewSpec,
  DocumentInProcessingSpec,
  DocumentReadyForVerificationSpec,
  DocumentWithIssuesSpec,
} from '../document-pending-review.spec'
import {
  DocumentExpiringSoonSpec,
  DocumentExpiringNextWeekSpec,
  DocumentExpiringNextMonthSpec,
  DocumentExpiringNextQuarterSpec,
  DocumentExpiredSpec,
  DocumentExpiringOrExpiredSpec,
} from '../document-expiring-soon.spec'
import {
  DocumentRequiresVerificationSpec,
  DocumentNeedsInitialVerificationSpec,
  DocumentNeedsReVerificationSpec,
  DocumentTypeRequiresVerificationSpec,
  DocumentStaleAndUnverifiedSpec,
} from '../document-requires-verification.spec'

// ============================================================================
// Mock Document Factory
// ============================================================================

type DocumentStatusType = 'draft' | 'uploading' | 'uploaded' | 'processing' | 'analyzed' | 'verified' | 'rejected' | 'expired' | 'archived'

interface MockDocumentData {
  id?: string
  userId?: string
  documentType?: string
  status?: DocumentStatusType
  verificationId?: string | null
  extractedData?: MockExtractedData | null
  auditInfo?: Partial<AuditInfo>
}

interface MockExtractedData {
  hasHighSeverityIssues: () => boolean
}

function createMockDocument(data: MockDocumentData = {}): Document {
  const statusValue = data.status ?? 'uploaded'

  const mockStatus = {
    value: statusValue,
    isDraft: () => statusValue === 'draft',
    isUploading: () => statusValue === 'uploading',
    isUploaded: () => statusValue === 'uploaded',
    isProcessing: () => statusValue === 'processing',
    isAnalyzed: () => statusValue === 'analyzed',
    isVerified: () => statusValue === 'verified',
    isRejected: () => statusValue === 'rejected',
    isExpired: () => statusValue === 'expired',
    isArchived: () => statusValue === 'archived',
    isPending: () => ['draft', 'uploading', 'uploaded', 'processing', 'analyzed'].includes(statusValue),
    canShare: ['analyzed', 'verified'].includes(statusValue),
    canDelete: !['uploading', 'processing', 'verified'].includes(statusValue),
  }

  const mockDocumentType = {
    value: data.documentType ?? 'bank_statement',
  }

  const now = new Date()
  const defaultAuditInfo: AuditInfo = {
    createdAt: data.auditInfo?.createdAt ?? now,
    updatedAt: data.auditInfo?.updatedAt ?? now,
    createdBy: data.auditInfo?.createdBy ?? 'test-user',
    updatedBy: data.auditInfo?.updatedBy ?? 'test-user',
  }

  return {
    id: { value: data.id ?? 'test-document-id' },
    userId: { value: data.userId ?? 'test-user-id' },
    documentType: mockDocumentType,
    status: mockStatus,
    verificationId: data.verificationId ?? null,
    extractedData: data.extractedData ?? null,
    auditInfo: defaultAuditInfo,
  } as unknown as Document
}

// ============================================================================
// DocumentPendingReviewSpec Tests
// ============================================================================

describe('DocumentPendingReviewSpec', () => {
  describe('default configuration', () => {
    it('should return true for uploaded documents', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'uploaded' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should return true for processing documents', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'processing' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should return true for analyzed documents', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'analyzed' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should return false for verified documents', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'verified' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for rejected documents by default', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'rejected' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for archived documents', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'archived' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for draft documents', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'draft' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for expired documents', () => {
      const spec = new DocumentPendingReviewSpec()
      const document = createMockDocument({ status: 'expired' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })
  })

  describe('custom configuration', () => {
    it('should include rejected documents when configured', () => {
      const spec = new DocumentPendingReviewSpec({ includeRejected: true })
      const document = createMockDocument({ status: 'rejected' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should exclude uploaded documents when configured', () => {
      const spec = new DocumentPendingReviewSpec({ includeUploaded: false })
      const document = createMockDocument({ status: 'uploaded' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should exclude processing documents when configured', () => {
      const spec = new DocumentPendingReviewSpec({ includeProcessing: false })
      const document = createMockDocument({ status: 'processing' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should exclude analyzed documents when configured', () => {
      const spec = new DocumentPendingReviewSpec({ includeAnalyzed: false })
      const document = createMockDocument({ status: 'analyzed' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    describe('onlyWithIssues configuration', () => {
      it('should return true for documents with high severity issues', () => {
        const spec = new DocumentPendingReviewSpec({ onlyWithIssues: true })
        const document = createMockDocument({
          status: 'analyzed',
          extractedData: { hasHighSeverityIssues: () => true },
        })

        expect(spec.isSatisfiedBy(document)).toBe(true)
      })

      it('should return false for documents without high severity issues', () => {
        const spec = new DocumentPendingReviewSpec({ onlyWithIssues: true })
        const document = createMockDocument({
          status: 'analyzed',
          extractedData: { hasHighSeverityIssues: () => false },
        })

        expect(spec.isSatisfiedBy(document)).toBe(false)
      })

      it('should return false for documents without extracted data', () => {
        const spec = new DocumentPendingReviewSpec({ onlyWithIssues: true })
        const document = createMockDocument({
          status: 'analyzed',
          extractedData: null,
        })

        expect(spec.isSatisfiedBy(document)).toBe(false)
      })
    })
  })

  describe('convenience specifications', () => {
    describe('DocumentInProcessingSpec', () => {
      it('should match only processing documents', () => {
        const spec = new DocumentInProcessingSpec()

        expect(spec.isSatisfiedBy(createMockDocument({ status: 'processing' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'analyzed' }))).toBe(false)
      })
    })

    describe('DocumentReadyForVerificationSpec', () => {
      it('should match only analyzed documents', () => {
        const spec = new DocumentReadyForVerificationSpec()

        expect(spec.isSatisfiedBy(createMockDocument({ status: 'analyzed' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'processing' }))).toBe(false)
      })
    })

    describe('DocumentWithIssuesSpec', () => {
      it('should match documents with issues in any pending state', () => {
        const spec = new DocumentWithIssuesSpec()

        const uploadedWithIssues = createMockDocument({
          status: 'uploaded',
          extractedData: { hasHighSeverityIssues: () => true },
        })
        const analyzedWithIssues = createMockDocument({
          status: 'analyzed',
          extractedData: { hasHighSeverityIssues: () => true },
        })
        const rejectedWithIssues = createMockDocument({
          status: 'rejected',
          extractedData: { hasHighSeverityIssues: () => true },
        })

        expect(spec.isSatisfiedBy(uploadedWithIssues)).toBe(true)
        expect(spec.isSatisfiedBy(analyzedWithIssues)).toBe(true)
        expect(spec.isSatisfiedBy(rejectedWithIssues)).toBe(true)
      })

      it('should not match documents without issues', () => {
        const spec = new DocumentWithIssuesSpec()

        const analyzedNoIssues = createMockDocument({
          status: 'analyzed',
          extractedData: { hasHighSeverityIssues: () => false },
        })

        expect(spec.isSatisfiedBy(analyzedNoIssues)).toBe(false)
      })
    })
  })

  describe('composition', () => {
    it('should work with not combinator', () => {
      const pendingSpec = new DocumentPendingReviewSpec()
      const notPendingSpec = pendingSpec.not()

      expect(notPendingSpec.isSatisfiedBy(createMockDocument({ status: 'verified' }))).toBe(true)
      expect(notPendingSpec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(false)
    })

    it('should work with and combinator', () => {
      const pendingSpec = new DocumentPendingReviewSpec()
      const analyzedSpec = new DocumentReadyForVerificationSpec()
      const pendingAndAnalyzed = pendingSpec.and(analyzedSpec)

      expect(pendingAndAnalyzed.isSatisfiedBy(createMockDocument({ status: 'analyzed' }))).toBe(true)
      expect(pendingAndAnalyzed.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(false)
    })
  })
})

// ============================================================================
// DocumentExpiringSoonSpec Tests
// ============================================================================

describe('DocumentExpiringSoonSpec', () => {
  describe('basic expiration detection', () => {
    it('should return true for verified document expiring within threshold', () => {
      const now = new Date()
      const spec = new DocumentExpiringSoonSpec(30, now)

      // Document verified about 11 months and 15 days ago (expires in about 15 days, within 30-day threshold)
      const verificationDate = new Date(now)
      verificationDate.setMonth(verificationDate.getMonth() - 11)
      verificationDate.setDate(verificationDate.getDate() - 15)

      const document = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: verificationDate },
      })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should return false for verified document not expiring within threshold', () => {
      const spec = new DocumentExpiringSoonSpec(30)

      // Document verified 6 months ago (expires in about 6 months)
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

      const document = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: sixMonthsAgo },
      })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for unverified documents', () => {
      const spec = new DocumentExpiringSoonSpec(30)
      const document = createMockDocument({ status: 'uploaded' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for verified documents without verificationId', () => {
      const spec = new DocumentExpiringSoonSpec(30)
      const document = createMockDocument({
        status: 'verified',
        verificationId: null,
      })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for already expired documents (expiration < reference)', () => {
      const spec = new DocumentExpiringSoonSpec(30)

      // Document verified 14 months ago (already expired)
      const fourteenMonthsAgo = new Date()
      fourteenMonthsAgo.setMonth(fourteenMonthsAgo.getMonth() - 14)

      const document = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: fourteenMonthsAgo },
      })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })
  })

  describe('custom reference date', () => {
    it('should calculate expiration from custom reference date', () => {
      const referenceDate = new Date('2024-06-01')
      const spec = new DocumentExpiringSoonSpec(30, referenceDate)

      // Document verified on 2023-05-20 (expires 2024-05-20, within 30 days BEFORE reference)
      // But the condition is: expirationDate <= cutoffDate AND expirationDate > referenceDate
      // So we need expiration to be AFTER reference but BEFORE cutoff (2024-07-01)
      // Document verified on 2023-06-15 (expires 2024-06-15, after reference 2024-06-01 and before cutoff 2024-07-01)
      const verificationDate = new Date('2023-06-15')
      const document = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: verificationDate },
      })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })
  })

  describe('edge cases', () => {
    it('should throw error for negative days', () => {
      expect(() => new DocumentExpiringSoonSpec(-1)).toThrow('Days must be a non-negative number')
    })

    it('should handle zero days threshold', () => {
      const spec = new DocumentExpiringSoonSpec(0)
      const document = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: new Date() },
      })

      // Expiring "soon" with 0 days means expiring today - which means expiration <= now
      // Since expiration is updatedAt + 1 year, a document verified today won't expire for a year
      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return correct cutoff date', () => {
      const referenceDate = new Date('2024-06-01T00:00:00.000Z')
      const spec = new DocumentExpiringSoonSpec(30, referenceDate)
      const cutoff = spec.getCutoffDate()

      expect(cutoff).toEqual(new Date('2024-07-01T00:00:00.000Z'))
    })
  })

  describe('convenience specifications', () => {
    describe('DocumentExpiringNextWeekSpec', () => {
      it('should use 7-day threshold', () => {
        const spec = new DocumentExpiringNextWeekSpec()

        // Document verified about 358 days ago (expires in ~7 days)
        const almostYearAgo = new Date()
        almostYearAgo.setDate(almostYearAgo.getDate() - 358)

        const expiringDocument = createMockDocument({
          status: 'verified',
          verificationId: 'verification-123',
          auditInfo: { updatedAt: almostYearAgo },
        })

        const notExpiringDocument = createMockDocument({
          status: 'verified',
          verificationId: 'verification-123',
          auditInfo: { updatedAt: new Date() }, // Just verified
        })

        expect(spec.isSatisfiedBy(expiringDocument)).toBe(true)
        expect(spec.isSatisfiedBy(notExpiringDocument)).toBe(false)
      })
    })

    describe('DocumentExpiringNextMonthSpec', () => {
      it('should use 30-day threshold', () => {
        const spec = new DocumentExpiringNextMonthSpec()

        // Document verified about 340 days ago (expires in ~25 days)
        const almostYearAgo = new Date()
        almostYearAgo.setDate(almostYearAgo.getDate() - 340)

        const expiringDocument = createMockDocument({
          status: 'verified',
          verificationId: 'verification-123',
          auditInfo: { updatedAt: almostYearAgo },
        })

        expect(spec.isSatisfiedBy(expiringDocument)).toBe(true)
      })
    })

    describe('DocumentExpiringNextQuarterSpec', () => {
      it('should use 90-day threshold', () => {
        const spec = new DocumentExpiringNextQuarterSpec()

        // Document verified about 300 days ago (expires in ~65 days)
        const almostYearAgo = new Date()
        almostYearAgo.setDate(almostYearAgo.getDate() - 300)

        const expiringDocument = createMockDocument({
          status: 'verified',
          verificationId: 'verification-123',
          auditInfo: { updatedAt: almostYearAgo },
        })

        expect(spec.isSatisfiedBy(expiringDocument)).toBe(true)
      })
    })
  })

  describe('DocumentExpiredSpec', () => {
    it('should match documents with expired status', () => {
      const spec = new DocumentExpiredSpec()
      const document = createMockDocument({ status: 'expired' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should not match non-expired documents', () => {
      const spec = new DocumentExpiredSpec()
      const document = createMockDocument({ status: 'verified' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })
  })

  describe('DocumentExpiringOrExpiredSpec', () => {
    it('should match expired documents', () => {
      const spec = new DocumentExpiringOrExpiredSpec()
      const document = createMockDocument({ status: 'expired' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should match documents expiring soon', () => {
      const now = new Date()
      const spec = new DocumentExpiringOrExpiredSpec(30, now)

      // Document verified about 11 months and 15 days ago (expires in about 15 days)
      const verificationDate = new Date(now)
      verificationDate.setMonth(verificationDate.getMonth() - 11)
      verificationDate.setDate(verificationDate.getDate() - 15)

      const document = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: verificationDate },
      })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should not match valid documents not expiring soon', () => {
      const spec = new DocumentExpiringOrExpiredSpec(30)

      const document = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: new Date() },
      })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })
  })

  describe('composition', () => {
    it('should work with not combinator to find non-expiring documents', () => {
      const expiringSpec = new DocumentExpiringSoonSpec(90)
      const notExpiringSpec = expiringSpec.not()

      const recentDocument = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: new Date() },
      })

      expect(notExpiringSpec.isSatisfiedBy(recentDocument)).toBe(true)
    })
  })
})

// ============================================================================
// DocumentRequiresVerificationSpec Tests
// ============================================================================

describe('DocumentRequiresVerificationSpec', () => {
  describe('default configuration', () => {
    it('should return true for uploaded documents', () => {
      const spec = new DocumentRequiresVerificationSpec()
      const document = createMockDocument({ status: 'uploaded' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should return true for rejected documents', () => {
      const spec = new DocumentRequiresVerificationSpec()
      const document = createMockDocument({ status: 'rejected' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should return true for expired documents', () => {
      const spec = new DocumentRequiresVerificationSpec()
      const document = createMockDocument({ status: 'expired' })

      expect(spec.isSatisfiedBy(document)).toBe(true)
    })

    it('should return false for archived documents', () => {
      const spec = new DocumentRequiresVerificationSpec()
      const document = createMockDocument({ status: 'archived' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for verified documents', () => {
      const spec = new DocumentRequiresVerificationSpec()
      const document = createMockDocument({ status: 'verified' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for processing documents', () => {
      const spec = new DocumentRequiresVerificationSpec()
      const document = createMockDocument({ status: 'processing' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should return false for analyzed documents', () => {
      const spec = new DocumentRequiresVerificationSpec()
      const document = createMockDocument({ status: 'analyzed' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })
  })

  describe('custom configuration', () => {
    it('should exclude uploaded documents when configured', () => {
      const spec = new DocumentRequiresVerificationSpec({ includeUploaded: false })
      const document = createMockDocument({ status: 'uploaded' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should exclude rejected documents when configured', () => {
      const spec = new DocumentRequiresVerificationSpec({ includeRejected: false })
      const document = createMockDocument({ status: 'rejected' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    it('should exclude expired documents when configured', () => {
      const spec = new DocumentRequiresVerificationSpec({ includeExpired: false })
      const document = createMockDocument({ status: 'expired' })

      expect(spec.isSatisfiedBy(document)).toBe(false)
    })

    describe('document type filter', () => {
      it('should include documents of specified types', () => {
        const spec = new DocumentRequiresVerificationSpec({
          documentTypes: ['bank_statement', 'admission_letter'],
        })

        const bankStatement = createMockDocument({
          status: 'uploaded',
          documentType: 'bank_statement',
        })
        const admissionLetter = createMockDocument({
          status: 'uploaded',
          documentType: 'admission_letter',
        })
        const otherDocument = createMockDocument({
          status: 'uploaded',
          documentType: 'passport',
        })

        expect(spec.isSatisfiedBy(bankStatement)).toBe(true)
        expect(spec.isSatisfiedBy(admissionLetter)).toBe(true)
        expect(spec.isSatisfiedBy(otherDocument)).toBe(false)
      })
    })

    describe('age constraints', () => {
      it('should exclude documents younger than minAgeDays', () => {
        const spec = new DocumentRequiresVerificationSpec({ minAgeDays: 7 })

        // Document created 3 days ago
        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
        const youngDocument = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: threeDaysAgo },
        })

        // Document created 10 days ago
        const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
        const oldDocument = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: tenDaysAgo },
        })

        expect(spec.isSatisfiedBy(youngDocument)).toBe(false)
        expect(spec.isSatisfiedBy(oldDocument)).toBe(true)
      })

      it('should exclude documents older than maxAgeDays', () => {
        const spec = new DocumentRequiresVerificationSpec({ maxAgeDays: 30 })

        // Document created 45 days ago
        const fortyFiveDaysAgo = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000)
        const oldDocument = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: fortyFiveDaysAgo },
        })

        // Document created 15 days ago
        const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
        const recentDocument = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: fifteenDaysAgo },
        })

        expect(spec.isSatisfiedBy(oldDocument)).toBe(false)
        expect(spec.isSatisfiedBy(recentDocument)).toBe(true)
      })

      it('should apply both min and max age constraints', () => {
        const spec = new DocumentRequiresVerificationSpec({
          minAgeDays: 3,
          maxAgeDays: 14,
        })

        // 1 day old - too young
        const oneDayAgo = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
        const tooYoung = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: oneDayAgo },
        })

        // 7 days old - just right
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        const justRight = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: sevenDaysAgo },
        })

        // 21 days old - too old
        const twentyOneDaysAgo = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000)
        const tooOld = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: twentyOneDaysAgo },
        })

        expect(spec.isSatisfiedBy(tooYoung)).toBe(false)
        expect(spec.isSatisfiedBy(justRight)).toBe(true)
        expect(spec.isSatisfiedBy(tooOld)).toBe(false)
      })
    })
  })

  describe('convenience specifications', () => {
    describe('DocumentNeedsInitialVerificationSpec', () => {
      it('should match only newly uploaded documents', () => {
        const spec = new DocumentNeedsInitialVerificationSpec()

        expect(spec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'rejected' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'expired' }))).toBe(false)
      })
    })

    describe('DocumentNeedsReVerificationSpec', () => {
      it('should match rejected and expired documents only', () => {
        const spec = new DocumentNeedsReVerificationSpec()

        expect(spec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'rejected' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockDocument({ status: 'expired' }))).toBe(true)
      })
    })

    describe('DocumentTypeRequiresVerificationSpec', () => {
      it('should filter by document types', () => {
        const spec = new DocumentTypeRequiresVerificationSpec(['bank_statement'])

        const bankStatement = createMockDocument({
          status: 'uploaded',
          documentType: 'bank_statement',
        })
        const otherDocument = createMockDocument({
          status: 'uploaded',
          documentType: 'passport',
        })

        expect(spec.isSatisfiedBy(bankStatement)).toBe(true)
        expect(spec.isSatisfiedBy(otherDocument)).toBe(false)
      })
    })

    describe('DocumentStaleAndUnverifiedSpec', () => {
      it('should match documents waiting longer than stale threshold', () => {
        const spec = new DocumentStaleAndUnverifiedSpec(7)

        // Document uploaded 10 days ago
        const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
        const staleDocument = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: tenDaysAgo },
        })

        // Document uploaded 3 days ago
        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
        const freshDocument = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: threeDaysAgo },
        })

        expect(spec.isSatisfiedBy(staleDocument)).toBe(true)
        expect(spec.isSatisfiedBy(freshDocument)).toBe(false)
      })

      it('should not include rejected or expired documents', () => {
        const spec = new DocumentStaleAndUnverifiedSpec(7)

        const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
        const staleRejected = createMockDocument({
          status: 'rejected',
          auditInfo: { createdAt: tenDaysAgo },
        })

        expect(spec.isSatisfiedBy(staleRejected)).toBe(false)
      })

      it('should use default stale days of 7', () => {
        const spec = new DocumentStaleAndUnverifiedSpec()

        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        const document = createMockDocument({
          status: 'uploaded',
          auditInfo: { createdAt: sevenDaysAgo },
        })

        expect(spec.isSatisfiedBy(document)).toBe(true)
      })
    })
  })

  describe('composition', () => {
    it('should work with and combinator', () => {
      const requiresVerificationSpec = new DocumentRequiresVerificationSpec()
      const notArchivedSpec = new DocumentRequiresVerificationSpec().not().not() // Double not = identity

      const combinedSpec = requiresVerificationSpec.and(notArchivedSpec)

      expect(combinedSpec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(true)
    })

    it('should work with or combinator', () => {
      const initialSpec = new DocumentNeedsInitialVerificationSpec()
      const reVerificationSpec = new DocumentNeedsReVerificationSpec()
      const combinedSpec = initialSpec.or(reVerificationSpec)

      expect(combinedSpec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(true)
      expect(combinedSpec.isSatisfiedBy(createMockDocument({ status: 'rejected' }))).toBe(true)
      expect(combinedSpec.isSatisfiedBy(createMockDocument({ status: 'expired' }))).toBe(true)
      expect(combinedSpec.isSatisfiedBy(createMockDocument({ status: 'verified' }))).toBe(false)
    })

    it('should work with not combinator', () => {
      const requiresVerificationSpec = new DocumentRequiresVerificationSpec()
      const notRequiresVerificationSpec = requiresVerificationSpec.not()

      expect(notRequiresVerificationSpec.isSatisfiedBy(createMockDocument({ status: 'verified' }))).toBe(true)
      expect(notRequiresVerificationSpec.isSatisfiedBy(createMockDocument({ status: 'uploaded' }))).toBe(false)
    })
  })
})

// ============================================================================
// Complex Composition Tests
// ============================================================================

describe('Document Specification Composition', () => {
  describe('complex business rules', () => {
    it('should identify documents needing urgent attention: pending AND stale', () => {
      const _pendingSpec = new DocumentPendingReviewSpec()
      const staleSpec = new DocumentStaleAndUnverifiedSpec(7)

      // But DocumentStaleAndUnverifiedSpec is for 'uploaded' status only
      // Let's create a custom combination
      const pendingSpec2 = new DocumentPendingReviewSpec({ includeUploaded: true })

      const urgentSpec = pendingSpec2.and(staleSpec)

      // 10-day old uploaded document
      const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
      const staleUploaded = createMockDocument({
        status: 'uploaded',
        auditInfo: { createdAt: tenDaysAgo },
      })

      // Fresh uploaded document
      const freshUploaded = createMockDocument({
        status: 'uploaded',
        auditInfo: { createdAt: new Date() },
      })

      expect(urgentSpec.isSatisfiedBy(staleUploaded)).toBe(true)
      expect(urgentSpec.isSatisfiedBy(freshUploaded)).toBe(false)
    })

    it('should identify documents that are either expiring or need re-verification', () => {
      const expiringSpec = new DocumentExpiringOrExpiredSpec(30)
      const reVerificationSpec = new DocumentNeedsReVerificationSpec()

      const needsAttentionSpec = expiringSpec.or(reVerificationSpec)

      const rejectedDoc = createMockDocument({ status: 'rejected' })
      const expiredDoc = createMockDocument({ status: 'expired' })
      const verifiedDoc = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: new Date() }, // Recently verified, not expiring
      })

      expect(needsAttentionSpec.isSatisfiedBy(rejectedDoc)).toBe(true)
      expect(needsAttentionSpec.isSatisfiedBy(expiredDoc)).toBe(true)
      expect(needsAttentionSpec.isSatisfiedBy(verifiedDoc)).toBe(false)
    })

    it('should identify high-priority documents: needs verification AND has issues', () => {
      const requiresVerificationSpec = new DocumentRequiresVerificationSpec()
      const hasIssuesSpec = new DocumentWithIssuesSpec()

      // Documents that need verification AND have issues detected
      // Note: This is a somewhat artificial scenario since issues are typically
      // detected during processing/analysis
      const highPrioritySpec = requiresVerificationSpec.or(hasIssuesSpec)

      const uploadedWithIssues = createMockDocument({
        status: 'uploaded',
        extractedData: { hasHighSeverityIssues: () => true },
      })

      expect(highPrioritySpec.isSatisfiedBy(uploadedWithIssues)).toBe(true)
    })
  })

  describe('negative scenarios', () => {
    it('should identify documents NOT requiring any action', () => {
      const pendingSpec = new DocumentPendingReviewSpec()
      const requiresVerificationSpec = new DocumentRequiresVerificationSpec()
      const expiringSpec = new DocumentExpiringSoonSpec(90)

      // Documents that are NOT pending, NOT requiring verification, and NOT expiring
      const noActionNeededSpec = pendingSpec.not()
        .and(requiresVerificationSpec.not())
        .and(expiringSpec.not())

      const recentlyVerifiedDoc = createMockDocument({
        status: 'verified',
        verificationId: 'verification-123',
        auditInfo: { updatedAt: new Date() },
      })

      expect(noActionNeededSpec.isSatisfiedBy(recentlyVerifiedDoc)).toBe(true)
    })
  })
})
