/**
 * Document Mapper
 *
 * Maps between Document aggregate and Supabase documents table.
 * Handles the complexity of nested entities (versions, share links, extracted data).
 *
 * NOTE: This mapper handles the core document fields. Nested entities
 * (DocumentVersion[], ShareLink[]) are loaded separately by the repository.
 */

import { Document } from '@/domain/document/aggregates/document'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { DocumentType } from '@/domain/document/value-objects/document-type'
import { DocumentStatus } from '@/domain/document/value-objects/document-status'
import type { HashAlgorithm } from '@/domain/document/value-objects/file-hash'
import { DocumentVersion, type VersionReason } from '@/domain/document/entities/document-version'
import { ExtractedData, type ExtractedFinancialData, type ExtractedIdentityData, type DetectedIssue } from '@/domain/document/entities/extracted-data'
import { ShareLink } from '@/domain/document/entities/share-link'
import { ShareSettings, type ShareAccess } from '@/domain/document/value-objects/share-settings'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Money, type Currency } from '@/domain/shared/value-objects/money'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

/**
 * Database row type for documents table
 */
export interface DocumentPersistenceData {
  id: string
  user_id: string
  type: string
  name: string
  description: string | null
  file_url: string
  file_size: number | null
  file_type: string | null
  file_hash: string | null
  hash_algorithm: string | null
  bank_id: string | null
  account_number: string | null
  account_name: string | null
  statement_period_start: string | null
  statement_period_end: string | null
  extracted_data: ExtractedDataJson | null
  balance_ngn: number | null
  balance_usd: number | null
  exchange_rate: number | null
  created_at: string
  updated_at: string
  // Extended fields from migrations
  integrity_verified_at?: string | null
  integrity_status?: string | null
  raw_api_response?: unknown | null
  // Status field (may be stored separately or as column)
  status?: string
  // Verification and certificate references
  verification_id?: string | null
  certificate_id?: string | null
}

/**
 * Database row type for document_versions table
 */
export interface DocumentVersionPersistenceData {
  id: string
  document_id: string
  version_number: number
  name: string
  type: string | null
  status: string | null
  file_url: string | null
  storage_path: string | null
  file_size: number | null
  metadata: VersionMetadataJson | null
  created_by: string | null
  created_at: string
  change_summary: string | null
}

/**
 * Database row type for share_links table
 */
export interface ShareLinkPersistenceData {
  id: string
  user_id: string
  verification_id: string
  token: string
  name: string | null
  expires_at: string
  max_views: number | null
  password_hash: string | null
  view_count: number
  last_viewed_at: string | null
  is_active: boolean
  revoked_at: string | null
  created_at: string
  // Document ID for domain mapping (loaded via join)
  document_id?: string
}

/**
 * JSON structure for extracted data
 */
interface ExtractedDataJson {
  id?: string
  documentId?: string
  aiModel?: string
  confidence?: number
  extractedAt?: string
  rawText?: string
  financialData?: {
    accountNumber?: string
    bankName?: string
    accountHolderName?: string
    statementPeriodStart?: string
    statementPeriodEnd?: string
    openingBalance?: { amountInSmallestUnit: number; currency: string }
    closingBalance?: { amountInSmallestUnit: number; currency: string }
    totalCredits?: { amountInSmallestUnit: number; currency: string }
    totalDebits?: { amountInSmallestUnit: number; currency: string }
    averageBalance?: { amountInSmallestUnit: number; currency: string }
    currency?: string
  }
  identityData?: {
    fullName?: string
    dateOfBirth?: string
    documentNumber?: string
    expiryDate?: string
    nationality?: string
    gender?: string
  }
  detectedIssues?: DetectedIssue[]
  metadata?: Record<string, unknown>
}

/**
 * JSON structure for version metadata
 */
interface VersionMetadataJson {
  fileHash?: string
  hashAlgorithm?: string
  mimeType?: string
  reason?: string
  notes?: string
  uploadedBy?: string
}

/**
 * Helper to safely create Money from stored data
 */
function createMoney(data: { amountInSmallestUnit: number; currency: string } | undefined): Money | undefined {
  if (!data) return undefined
  const result = Money.fromSmallestUnit(data.amountInSmallestUnit, data.currency as Currency)
  return Result.isOk(result) ? result.value : undefined
}

/**
 * Mapper for Document aggregate
 */
export class DocumentMapper {
  /**
   * Convert database row to domain aggregate
   * NOTE: Versions and share links must be loaded separately and passed in
   */
  static toDomain(
    row: DocumentPersistenceData,
    versions: DocumentVersionPersistenceData[] = [],
    shareLinks: ShareLinkPersistenceData[] = []
  ): Document | null {
    // Create document type
    const typeResult = DocumentType.create(row.type)
    if (!Result.isOk(typeResult)) {
      console.error('Failed to create DocumentType:', typeResult.error.message)
      return null
    }

    // Create document status (default to 'uploaded' if not present)
    const statusResult = DocumentStatus.create(row.status || 'uploaded')
    if (!Result.isOk(statusResult)) {
      console.error('Failed to create DocumentStatus:', statusResult.error.message)
      return null
    }

    // Create document ID
    const documentId = DocumentId.fromTrusted(row.id)

    // Create user ID
    const userId = UserId.fromString(row.user_id)

    // Map versions
    const domainVersions = this.mapVersionsToDomain(row, versions)
    if (domainVersions.length === 0) {
      console.error('Document must have at least one version')
      return null
    }

    // Find current version (highest version number)
    const currentVersion = domainVersions.reduce((a, b) =>
      a.versionNumber > b.versionNumber ? a : b
    )

    // Map extracted data
    const extractedData = this.mapExtractedDataToDomain(row)

    // Map share links
    const domainShareLinks = this.mapShareLinksToDomain(row.id, shareLinks)

    // Build audit info
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.user_id,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.user_id,
    }

    // Reconstitute aggregate
    return Document.reconstitute({
      id: documentId,
      userId,
      documentType: typeResult.value,
      status: statusResult.value,
      name: row.name || null,
      description: row.description,
      currentVersionId: currentVersion.id.value,
      versions: domainVersions,
      extractedData,
      shareLinks: domainShareLinks,
      verificationId: row.verification_id ?? null,
      certificateId: row.certificate_id ?? null,
      auditInfo,
      version: 1, // Aggregate version for optimistic locking
    })
  }

  /**
   * Map version rows to domain entities
   */
  private static mapVersionsToDomain(
    documentRow: DocumentPersistenceData,
    versionRows: DocumentVersionPersistenceData[]
  ): DocumentVersion[] {
    // If no version rows, create a synthetic version from the document row
    if (versionRows.length === 0) {
      const syntheticVersion = this.createSyntheticVersion(documentRow)
      return syntheticVersion ? [syntheticVersion] : []
    }

    return versionRows
      .map((row) => this.mapVersionToDomain(row, documentRow))
      .filter((v): v is DocumentVersion => v !== null)
  }

  /**
   * Create a synthetic version from document row (for legacy documents without versions)
   */
  private static createSyntheticVersion(row: DocumentPersistenceData): DocumentVersion | null {
    // Get hash value and algorithm
    const hashValue = row.file_hash || '0'.repeat(64) // Placeholder if no hash
    const hashAlgorithm = (row.hash_algorithm as HashAlgorithm) || 'sha256'

    // Type assertion needed due to intersection type issue in reconstitute signature
    const versionProps: Parameters<typeof DocumentVersion.reconstitute>[0] = {
      id: row.id, // Use document ID for synthetic version
      documentId: row.id,
      versionNumber: 1,
      fileHash: { algorithm: hashAlgorithm, hash: hashValue },
      fileName: row.name,
      fileSizeBytes: row.file_size || 0,
      mimeType: row.file_type || 'application/octet-stream',
      storageKey: row.file_url,
      uploadedBy: row.user_id,
      uploadedAt: new Date(row.created_at),
      reason: 'initial_upload' as VersionReason,
      notes: undefined,
      isCurrentVersion: true,
    }
    const versionResult = DocumentVersion.reconstitute(versionProps)

    return Result.isOk(versionResult) ? versionResult.value : null
  }

  /**
   * Map a single version row to domain entity
   */
  private static mapVersionToDomain(
    row: DocumentVersionPersistenceData,
    documentRow: DocumentPersistenceData
  ): DocumentVersion | null {
    const metadata = row.metadata || {}

    // Get file hash from metadata or document row
    let hashValue = metadata.fileHash || documentRow.file_hash || '0'.repeat(64)
    let hashAlgorithm = (metadata.hashAlgorithm || documentRow.hash_algorithm || 'sha256') as HashAlgorithm

    // Handle prefixed hash format (e.g., "sha256:abc123...")
    if (hashValue.includes(':')) {
      const [algo, hash] = hashValue.split(':')
      hashAlgorithm = (algo as HashAlgorithm) || hashAlgorithm
      hashValue = hash || hashValue
    }

    // Type assertion needed due to intersection type issue in reconstitute signature
    const versionProps: Parameters<typeof DocumentVersion.reconstitute>[0] = {
      id: row.id,
      documentId: row.document_id,
      versionNumber: row.version_number,
      fileHash: { algorithm: hashAlgorithm, hash: hashValue },
      fileName: row.name,
      fileSizeBytes: row.file_size || 0,
      mimeType: metadata.mimeType || documentRow.file_type || 'application/octet-stream',
      storageKey: row.storage_path || row.file_url || '',
      uploadedBy: metadata.uploadedBy || row.created_by || documentRow.user_id,
      uploadedAt: new Date(row.created_at),
      reason: (metadata.reason as VersionReason) || 'initial_upload',
      notes: metadata.notes || row.change_summary || undefined,
      isCurrentVersion: true, // Repository will set this based on highest version
    }
    const versionResult = DocumentVersion.reconstitute(versionProps)

    return Result.isOk(versionResult) ? versionResult.value : null
  }

  /**
   * Map extracted data JSON to domain entity
   */
  private static mapExtractedDataToDomain(row: DocumentPersistenceData): ExtractedData | null {
    const data = row.extracted_data
    if (!data) return null

    // Map financial data
    let financialData: ExtractedFinancialData | undefined
    if (data.financialData) {
      const fd = data.financialData
      financialData = {
        accountNumber: fd.accountNumber,
        bankName: fd.bankName,
        accountHolderName: fd.accountHolderName,
        statementPeriodStart: fd.statementPeriodStart ? new Date(fd.statementPeriodStart) : undefined,
        statementPeriodEnd: fd.statementPeriodEnd ? new Date(fd.statementPeriodEnd) : undefined,
        openingBalance: createMoney(fd.openingBalance),
        closingBalance: createMoney(fd.closingBalance),
        totalCredits: createMoney(fd.totalCredits),
        totalDebits: createMoney(fd.totalDebits),
        averageBalance: createMoney(fd.averageBalance),
        currency: (fd.currency as Currency) || 'NGN',
      }
    }

    // Map identity data
    let identityData: ExtractedIdentityData | undefined
    if (data.identityData) {
      const id = data.identityData
      identityData = {
        fullName: id.fullName,
        dateOfBirth: id.dateOfBirth ? new Date(id.dateOfBirth) : undefined,
        documentNumber: id.documentNumber,
        expiryDate: id.expiryDate ? new Date(id.expiryDate) : undefined,
        nationality: id.nationality,
        gender: id.gender,
      }
    }

    // Type assertion needed due to intersection type issue in reconstitute signature
    const extractedDataProps: Parameters<typeof ExtractedData.reconstitute>[0] = {
      id: data.id || row.id,
      documentId: data.documentId || row.id,
      extractedAt: data.extractedAt ? new Date(data.extractedAt) : new Date(row.updated_at),
      aiModel: data.aiModel || 'unknown',
      confidence: data.confidence || 0,
      rawText: data.rawText,
      financialData,
      identityData,
      detectedIssues: data.detectedIssues || [],
      metadata: data.metadata || {},
    }
    return ExtractedData.reconstitute(extractedDataProps)
  }

  /**
   * Map share link rows to domain entities
   */
  private static mapShareLinksToDomain(
    documentId: string,
    rows: ShareLinkPersistenceData[]
  ): ShareLink[] {
    return rows
      .filter((row) => row.document_id === documentId || row.verification_id)
      .map((row) => this.mapShareLinkToDomain(documentId, row))
      .filter((link): link is ShareLink => link !== null)
  }

  /**
   * Map a single share link row to domain entity
   */
  private static mapShareLinkToDomain(
    documentId: string,
    row: ShareLinkPersistenceData
  ): ShareLink | null {
    // Build share settings
    const access: Partial<ShareAccess> = {
      maxViews: row.max_views,
      expiresAt: row.expires_at ? new Date(row.expires_at) : null,
      requiresEmail: false, // Not stored in current schema
      allowedDomains: [],
      requiresPassword: !!row.password_hash,
    }

    const settingsResult = ShareSettings.create({
      access,
      password: row.password_hash ?? undefined,
    })

    if (!Result.isOk(settingsResult)) {
      // Use default settings on failure
      console.warn('Failed to create ShareSettings, using defaults')
    }

    const settings = Result.isOk(settingsResult) ? settingsResult.value : ShareSettings.default()

    // Type assertion needed due to intersection type issue in reconstitute signature
    const shareLinkProps: Parameters<typeof ShareLink.reconstitute>[0] = {
      id: row.id,
      token: row.token,
      documentId: row.document_id || documentId,
      settings,
      createdBy: row.user_id,
      createdAt: new Date(row.created_at),
      name: row.name ?? undefined,
      viewCount: row.view_count,
      views: [], // Views loaded separately if needed
      revokedAt: row.revoked_at ? new Date(row.revoked_at) : undefined,
      revokedBy: undefined, // Not stored in current schema
    }
    const shareLinkResult = ShareLink.reconstitute(shareLinkProps)

    return Result.isOk(shareLinkResult) ? shareLinkResult.value : null
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(document: Document): Omit<DocumentPersistenceData, 'created_at' | 'updated_at'> {
    const currentVersion = document.currentVersion
    const extractedData = document.extractedData

    return {
      id: document.id.value,
      user_id: document.userId.value,
      type: document.documentType.value,
      name: document.name || currentVersion.fileName,
      description: document.description,
      file_url: currentVersion.storageKey,
      file_size: currentVersion.fileSizeBytes,
      file_type: currentVersion.mimeType,
      file_hash: currentVersion.fileHash.value,
      hash_algorithm: currentVersion.fileHash.algorithm,
      bank_id: null, // Set via separate update if needed
      account_number: extractedData?.financialData?.accountNumber ?? null,
      account_name: extractedData?.financialData?.accountHolderName ?? null,
      statement_period_start: extractedData?.financialData?.statementPeriodStart?.toISOString() ?? null,
      statement_period_end: extractedData?.financialData?.statementPeriodEnd?.toISOString() ?? null,
      extracted_data: extractedData ? this.mapExtractedDataToJson(extractedData) : null,
      balance_ngn: extractedData?.financialData?.closingBalance?.amountInSmallestUnit ?? null,
      balance_usd: null, // Calculated separately
      exchange_rate: null,
      status: document.status.value,
      verification_id: document.verificationId,
      certificate_id: document.certificateId,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   */
  static toUpdate(document: Document): Partial<DocumentPersistenceData> {
    const currentVersion = document.currentVersion
    const extractedData = document.extractedData

    return {
      name: document.name || currentVersion.fileName,
      description: document.description,
      file_url: currentVersion.storageKey,
      file_size: currentVersion.fileSizeBytes,
      file_type: currentVersion.mimeType,
      file_hash: currentVersion.fileHash.value,
      hash_algorithm: currentVersion.fileHash.algorithm,
      account_number: extractedData?.financialData?.accountNumber ?? null,
      account_name: extractedData?.financialData?.accountHolderName ?? null,
      statement_period_start: extractedData?.financialData?.statementPeriodStart?.toISOString() ?? null,
      statement_period_end: extractedData?.financialData?.statementPeriodEnd?.toISOString() ?? null,
      extracted_data: extractedData ? this.mapExtractedDataToJson(extractedData) : null,
      balance_ngn: extractedData?.financialData?.closingBalance?.amountInSmallestUnit ?? null,
      status: document.status.value,
      verification_id: document.verificationId,
      certificate_id: document.certificateId,
    }
  }

  /**
   * Convert version entity to database row for insert
   */
  static versionToInsert(version: DocumentVersion): Omit<DocumentVersionPersistenceData, 'created_at'> {
    return {
      id: version.id.value,
      document_id: version.documentId,
      version_number: version.versionNumber,
      name: version.fileName,
      type: null, // Inherited from document
      status: null, // Inherited from document
      file_url: version.storageKey,
      storage_path: version.storageKey,
      file_size: version.fileSizeBytes,
      metadata: {
        fileHash: version.fileHash.prefixed,
        hashAlgorithm: version.fileHash.algorithm,
        mimeType: version.mimeType,
        reason: version.reason,
        notes: version.notes ?? undefined,
        uploadedBy: version.uploadedBy,
      },
      created_by: version.uploadedBy,
      change_summary: version.notes || `Version ${version.versionNumber}`,
    }
  }

  /**
   * Convert ExtractedData to JSON for storage
   */
  private static mapExtractedDataToJson(data: ExtractedData): ExtractedDataJson {
    const financialData = data.financialData
    const identityData = data.identityData

    return {
      id: data.id.value,
      documentId: data.documentId,
      aiModel: data.aiModel,
      confidence: data.confidence,
      extractedAt: data.extractedAt.toISOString(),
      rawText: data.rawText ?? undefined,
      financialData: financialData
        ? {
            accountNumber: financialData.accountNumber,
            bankName: financialData.bankName,
            accountHolderName: financialData.accountHolderName,
            statementPeriodStart: financialData.statementPeriodStart?.toISOString(),
            statementPeriodEnd: financialData.statementPeriodEnd?.toISOString(),
            openingBalance: financialData.openingBalance
              ? {
                  amountInSmallestUnit: financialData.openingBalance.amountInSmallestUnit,
                  currency: financialData.openingBalance.currency,
                }
              : undefined,
            closingBalance: financialData.closingBalance
              ? {
                  amountInSmallestUnit: financialData.closingBalance.amountInSmallestUnit,
                  currency: financialData.closingBalance.currency,
                }
              : undefined,
            totalCredits: financialData.totalCredits
              ? {
                  amountInSmallestUnit: financialData.totalCredits.amountInSmallestUnit,
                  currency: financialData.totalCredits.currency,
                }
              : undefined,
            totalDebits: financialData.totalDebits
              ? {
                  amountInSmallestUnit: financialData.totalDebits.amountInSmallestUnit,
                  currency: financialData.totalDebits.currency,
                }
              : undefined,
            averageBalance: financialData.averageBalance
              ? {
                  amountInSmallestUnit: financialData.averageBalance.amountInSmallestUnit,
                  currency: financialData.averageBalance.currency,
                }
              : undefined,
            currency: financialData.currency,
          }
        : undefined,
      identityData: identityData
        ? {
            fullName: identityData.fullName,
            dateOfBirth: identityData.dateOfBirth?.toISOString(),
            documentNumber: identityData.documentNumber,
            expiryDate: identityData.expiryDate?.toISOString(),
            nationality: identityData.nationality,
            gender: identityData.gender,
          }
        : undefined,
      detectedIssues: [...data.detectedIssues],
      metadata: data.metadata,
    }
  }
}
