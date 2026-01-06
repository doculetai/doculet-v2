/**
 * Document Test Fixtures
 *
 * Provides test data factories for documents across all types and states.
 */

import { generateTestId } from '@/test'

export type DocumentType =
  | 'bank_statement'
  | 'identity_document'
  | 'proof_of_address'
  | 'sponsor_letter'
  | 'transcript'
  | 'diploma'
  | 'certificate'
  | 'other'

export type DocumentStatus = 'pending' | 'processing' | 'verified' | 'rejected' | 'expired' | 'archived'

export interface TestDocument {
  id: string
  userId: string
  documentType: DocumentType
  fileName: string
  fileSizeBytes: number
  mimeType: string
  storageKey: string
  fileHash: string
  status: DocumentStatus
  verifiedAt?: Date
  rejectedAt?: Date
  rejectionReason?: string
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

/**
 * Base document factory
 */
function createBaseDocument(overrides: Partial<TestDocument> = {}): TestDocument {
  const now = new Date()
  const id = overrides.id ?? generateTestId()
  const userId = overrides.userId ?? generateTestId('user')
  
  return {
    id,
    userId,
    documentType: overrides.documentType ?? 'bank_statement',
    fileName: overrides.fileName ?? 'test-document.pdf',
    fileSizeBytes: overrides.fileSizeBytes ?? 1024 * 100, // 100KB
    mimeType: overrides.mimeType ?? 'application/pdf',
    storageKey: overrides.storageKey ?? `documents/${userId}/${id}.pdf`,
    fileHash: overrides.fileHash ?? `sha256:${generateTestId()}`,
    status: overrides.status ?? 'pending',
    verifiedAt: overrides.verifiedAt,
    rejectedAt: overrides.rejectedAt,
    rejectionReason: overrides.rejectionReason,
    metadata: overrides.metadata,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  }
}

/**
 * Bank statement fixtures
 */
export const BankStatementFixtures = {
  /**
   * Newly uploaded bank statement
   */
  pending: (overrides: Partial<TestDocument> = {}): TestDocument => {
    return createBaseDocument({
      documentType: 'bank_statement',
      fileName: 'bank-statement-jan-2024.pdf',
      status: 'pending',
      ...overrides,
    })
  },

  /**
   * Bank statement being processed
   */
  processing: (overrides: Partial<TestDocument> = {}): TestDocument => {
    return createBaseDocument({
      documentType: 'bank_statement',
      fileName: 'bank-statement-jan-2024.pdf',
      status: 'processing',
      ...overrides,
    })
  },

  /**
   * Verified bank statement
   */
  verified: (overrides: Partial<TestDocument> = {}): TestDocument => {
    const now = new Date()
    return createBaseDocument({
      documentType: 'bank_statement',
      fileName: 'bank-statement-jan-2024.pdf',
      status: 'verified',
      verifiedAt: overrides.verifiedAt ?? now,
      metadata: {
        accountNumber: '1234567890',
        bankName: 'Test Bank',
        balance: 50000,
        currency: 'NGN',
        ...overrides.metadata,
      },
      ...overrides,
    })
  },

  /**
   * Rejected bank statement
   */
  rejected: (overrides: Partial<TestDocument> = {}): TestDocument => {
    const now = new Date()
    return createBaseDocument({
      documentType: 'bank_statement',
      fileName: 'bank-statement-jan-2024.pdf',
      status: 'rejected',
      rejectedAt: overrides.rejectedAt ?? now,
      rejectionReason: overrides.rejectionReason ?? 'Document quality too low',
      ...overrides,
    })
  },
}

/**
 * Identity document fixtures
 */
export const IdentityDocumentFixtures = {
  /**
   * Pending identity document
   */
  pending: (overrides: Partial<TestDocument> = {}): TestDocument => {
    return createBaseDocument({
      documentType: 'identity_document',
      fileName: 'national-id.pdf',
      status: 'pending',
      ...overrides,
    })
  },

  /**
   * Verified identity document
   */
  verified: (overrides: Partial<TestDocument> = {}): TestDocument => {
    const now = new Date()
    return createBaseDocument({
      documentType: 'identity_document',
      fileName: 'national-id.pdf',
      status: 'verified',
      verifiedAt: overrides.verifiedAt ?? now,
      metadata: {
        documentNumber: 'ABC123456',
        issueDate: '2020-01-01',
        expiryDate: '2030-01-01',
        ...overrides.metadata,
      },
      ...overrides,
    })
  },
}

/**
 * Sponsor letter fixtures
 */
export const SponsorLetterFixtures = {
  /**
   * Pending sponsor letter
   */
  pending: (overrides: Partial<TestDocument> = {}): TestDocument => {
    return createBaseDocument({
      documentType: 'sponsor_letter',
      fileName: 'sponsor-letter.pdf',
      status: 'pending',
      ...overrides,
    })
  },

  /**
   * Verified sponsor letter
   */
  verified: (overrides: Partial<TestDocument> = {}): TestDocument => {
    const now = new Date()
    return createBaseDocument({
      documentType: 'sponsor_letter',
      fileName: 'sponsor-letter.pdf',
      status: 'verified',
      verifiedAt: overrides.verifiedAt ?? now,
      ...overrides,
    })
  },
}

/**
 * Get all test documents
 */
export function getAllTestDocuments(): TestDocument[] {
  return [
    BankStatementFixtures.pending(),
    BankStatementFixtures.processing(),
    BankStatementFixtures.verified(),
    BankStatementFixtures.rejected(),
    IdentityDocumentFixtures.pending(),
    IdentityDocumentFixtures.verified(),
    SponsorLetterFixtures.pending(),
    SponsorLetterFixtures.verified(),
  ]
}

/**
 * Get test documents for a specific user
 */
export function getTestDocumentsForUser(userId: string): TestDocument[] {
  return [
    BankStatementFixtures.pending({ userId }),
    BankStatementFixtures.verified({ userId }),
    IdentityDocumentFixtures.verified({ userId }),
  ]
}

