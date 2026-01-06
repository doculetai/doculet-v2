/**
 * Document Aggregate Root
 *
 * The Document aggregate is the entry point for all document-related operations.
 * It manages document versions, extracted data, share links, and verification status.
 *
 * Invariants:
 * - A document must have at least one version
 * - Only one version can be current at a time
 * - Share links can only be created for shareable documents
 * - Status transitions must follow the state machine
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { DocumentId } from '../value-objects/document-id'
import { DocumentType } from '../value-objects/document-type'
import { DocumentStatus } from '../value-objects/document-status'
import { FileHash } from '../value-objects/file-hash'
import { ShareSettings } from '../value-objects/share-settings'
import { ExtractedData } from '../entities/extracted-data'
import { ShareLink } from '../entities/share-link'
import { DocumentVersion, type VersionReason } from '../entities/document-version'
import {
  DocumentUploadedEvent,
  DocumentAnalysisStartedEvent,
  DocumentAnalyzedEvent,
  DocumentVerifiedEvent,
  DocumentRejectedEvent,
  DocumentStatusChangedEvent,
  DocumentArchivedEvent,
  ShareLinkCreatedEvent,
  ShareLinkAccessedEvent,
  ShareLinkRevokedEvent,
  DocumentVersionCreatedEvent,
} from '../events/document-events'

/**
 * Props for creating a new document
 */
interface CreateDocumentProps {
  userId: UserId
  documentType: DocumentType
  fileName: string
  fileSizeBytes: number
  mimeType: string
  storageKey: string
  fileHash: FileHash
  name?: string
  description?: string
}

/**
 * Props for reconstituting from persistence
 */
interface ReconstitutedDocumentProps {
  id: DocumentId
  userId: UserId
  documentType: DocumentType
  status: DocumentStatus
  name: string | null
  description: string | null
  currentVersionId: string
  versions: DocumentVersion[]
  extractedData: ExtractedData | null
  shareLinks: ShareLink[]
  verificationId: string | null
  certificateId: string | null
  auditInfo: AuditInfo
  version: number
}

export class Document extends AggregateRoot<DocumentId> {
  private _userId: UserId
  private _documentType: DocumentType
  private _status: DocumentStatus
  private _name: string | null
  private _description: string | null
  private _currentVersionId: string
  private _versions: DocumentVersion[]
  private _extractedData: ExtractedData | null
  private _shareLinks: ShareLink[]
  private _verificationId: string | null
  private _certificateId: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Document'
  }

  private constructor(
    id: DocumentId,
    props: {
      userId: UserId
      documentType: DocumentType
      status: DocumentStatus
      name: string | null
      description: string | null
      currentVersionId: string
      versions: DocumentVersion[]
      extractedData: ExtractedData | null
      shareLinks: ShareLink[]
      verificationId: string | null
      certificateId: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._userId = props.userId
    this._documentType = props.documentType
    this._status = props.status
    this._name = props.name
    this._description = props.description
    this._currentVersionId = props.currentVersionId
    this._versions = props.versions
    this._extractedData = props.extractedData
    this._shareLinks = props.shareLinks
    this._verificationId = props.verificationId
    this._certificateId = props.certificateId
    this._auditInfo = props.auditInfo
  }

  // =========================================
  // Getters
  // =========================================

  get userId(): UserId {
    return this._userId
  }

  get documentType(): DocumentType {
    return this._documentType
  }

  get status(): DocumentStatus {
    return this._status
  }

  get name(): string | null {
    return this._name
  }

  get description(): string | null {
    return this._description
  }

  get currentVersion(): DocumentVersion {
    const current = this._versions.find((v) => v.id.value === this._currentVersionId)
    if (!current) {
      throw new Error('Invariant violation: Document must have a current version')
    }
    return current
  }

  get versions(): readonly DocumentVersion[] {
    return this._versions
  }

  get versionCount(): number {
    return this._versions.length
  }

  get extractedData(): ExtractedData | null {
    return this._extractedData
  }

  get shareLinks(): readonly ShareLink[] {
    return this._shareLinks
  }

  get activeShareLinks(): readonly ShareLink[] {
    return this._shareLinks.filter((link) => link.isActive)
  }

  get verificationId(): string | null {
    return this._verificationId
  }

  get certificateId(): string | null {
    return this._certificateId
  }

  get auditInfo(): AuditInfo {
    return { ...this._auditInfo }
  }

  // =========================================
  // Factory Methods
  // =========================================

  /**
   * Create a new document from an uploaded file
   */
  static create(props: CreateDocumentProps): Result<Document, ValidationError> {
    // Validate file type is accepted for this document type
    if (!props.documentType.acceptsMimeType(props.mimeType)) {
      return Result.fail(
        new ValidationError(
          `File type ${props.mimeType} is not accepted for ${props.documentType.label}`,
          'mimeType'
        )
      )
    }

    // Validate file size
    if (!props.documentType.isFileSizeValid(props.fileSizeBytes)) {
      return Result.fail(
        new ValidationError(
          `File size exceeds ${props.documentType.maxFileSizeMB}MB limit for ${props.documentType.label}`,
          'fileSizeBytes'
        )
      )
    }

    const documentId = DocumentId.generate()
    const auditInfo = createAuditInfo(props.userId.value)

    // Create initial version
    const versionResult = DocumentVersion.createInitial({
      documentId: documentId.value,
      fileHash: props.fileHash,
      fileName: props.fileName,
      fileSizeBytes: props.fileSizeBytes,
      mimeType: props.mimeType,
      storageKey: props.storageKey,
      uploadedBy: props.userId.value,
    })

    if (!Result.isOk(versionResult)) {
      return Result.fail(versionResult.error)
    }

    const initialVersion = versionResult.value

    const document = new Document(documentId, {
      userId: props.userId,
      documentType: props.documentType,
      status: DocumentStatus.uploaded(),
      name: props.name ?? null,
      description: props.description ?? null,
      currentVersionId: initialVersion.id.value,
      versions: [initialVersion],
      extractedData: null,
      shareLinks: [],
      verificationId: null,
      certificateId: null,
      auditInfo,
    })

    // Emit event
    document.addDomainEvent(
      new DocumentUploadedEvent({
        aggregateId: documentId.value,
        aggregateType: 'Document',
        version: 0,
        userId: props.userId.value,
        documentType: props.documentType.value,
        fileName: props.fileName,
        fileSizeBytes: props.fileSizeBytes,
        mimeType: props.mimeType,
        fileHash: props.fileHash.prefixed,
      })
    )

    return Result.ok(document)
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: ReconstitutedDocumentProps): Document {
    return new Document(
      props.id,
      {
        userId: props.userId,
        documentType: props.documentType,
        status: props.status,
        name: props.name,
        description: props.description,
        currentVersionId: props.currentVersionId,
        versions: props.versions,
        extractedData: props.extractedData,
        shareLinks: props.shareLinks,
        verificationId: props.verificationId,
        certificateId: props.certificateId,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // =========================================
  // Commands
  // =========================================

  /**
   * Start document analysis
   */
  startAnalysis(aiModel: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(DocumentStatus.processing())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new DocumentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new DocumentAnalysisStartedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        documentType: this._documentType.value,
        aiModel,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Record extracted data from AI analysis
   */
  recordExtractedData(data: ExtractedData): Result<void, GenericDomainError> {
    if (!this._status.isProcessing()) {
      return Result.fail(
        new GenericDomainError(
          'Document',
          `Cannot record extracted data when status is ${this._status.value}`
        )
      )
    }

    this._extractedData = data

    const transitionResult = this._status.transitionTo(DocumentStatus.analyzed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(new GenericDomainError('Document', transitionResult.error.message))
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    const primaryAmount = data.getPrimaryAmount()

    this.addDomainEvent(
      new DocumentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new DocumentAnalyzedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        documentType: this._documentType.value,
        confidence: data.confidence,
        confidenceLevel: data.confidenceLevel,
        issuesDetected: data.detectedIssues.length,
        hasHighSeverityIssues: data.hasHighSeverityIssues(),
        extractedAmountCents: primaryAmount?.amountInSmallestUnit,
        extractedCurrency: primaryAmount?.currency,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark document as verified
   */
  markVerified(verificationId: string, trustScore: number, certificateId?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(DocumentStatus.verified())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._verificationId = verificationId
    this._certificateId = certificateId ?? null
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new DocumentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new DocumentVerifiedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        documentType: this._documentType.value,
        verificationId,
        trustScore,
        certificateId,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Reject document
   */
  reject(reason: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(DocumentStatus.rejected())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new DocumentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new DocumentRejectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        documentType: this._documentType.value,
        reason,
        verificationId: this._verificationId ?? undefined,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Archive document
   */
  archive(archivedBy: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(DocumentStatus.archived())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, archivedBy)

    // Revoke all active share links
    for (const link of this._shareLinks) {
      if (link.isActive) {
        link.revoke(archivedBy)
      }
    }

    this.addDomainEvent(
      new DocumentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new DocumentArchivedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        archivedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Create a new share link
   */
  createShareLink(
    settings: ShareSettings = ShareSettings.default(),
    name?: string
  ): Result<ShareLink, GenericDomainError> {
    if (!this._status.canShare) {
      return Result.fail(
        new GenericDomainError(
          'Document',
          `Cannot share document with status ${this._status.value}`
        )
      )
    }

    const shareLinkResult = ShareLink.create({
      documentId: this._id.value,
      settings,
      createdBy: this._userId.value,
      name,
    })

    if (!Result.isOk(shareLinkResult)) {
      return Result.fail(new GenericDomainError('Document', shareLinkResult.error.message))
    }

    const shareLink = shareLinkResult.value
    this._shareLinks.push(shareLink)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new ShareLinkCreatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        shareLinkId: shareLink.id.value,
        shareToken: shareLink.token.value,
        expiresAt: settings.access.expiresAt?.toISOString(),
        maxViews: settings.access.maxViews ?? undefined,
        requiresEmail: settings.access.requiresEmail,
        requiresPassword: settings.access.requiresPassword,
        allowedDomains: settings.access.allowedDomains,
      })
    )

    return Result.ok(shareLink)
  }

  /**
   * Record access to a share link
   */
  recordShareLinkAccess(
    shareLinkId: string,
    viewerEmail?: string,
    viewerIp?: string,
    userAgent?: string
  ): Result<void, GenericDomainError> {
    const shareLink = this._shareLinks.find((link) => link.id.value === shareLinkId)
    if (!shareLink) {
      return Result.fail(new GenericDomainError('Document', 'Share link not found'))
    }

    const result = shareLink.recordView({ viewerEmail, viewerIp, userAgent })
    if (!Result.isOk(result)) {
      return result
    }

    this.addDomainEvent(
      new ShareLinkAccessedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        shareLinkId,
        viewerEmail,
        viewerIp,
        viewCount: shareLink.viewCount,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Revoke a share link
   */
  revokeShareLink(shareLinkId: string, revokedBy: string): Result<void, GenericDomainError> {
    const shareLink = this._shareLinks.find((link) => link.id.value === shareLinkId)
    if (!shareLink) {
      return Result.fail(new GenericDomainError('Document', 'Share link not found'))
    }

    const result = shareLink.revoke(revokedBy)
    if (!Result.isOk(result)) {
      return result
    }

    this._auditInfo = updateAuditInfo(this._auditInfo, revokedBy)

    this.addDomainEvent(
      new ShareLinkRevokedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        shareLinkId,
        revokedBy,
        totalViews: shareLink.viewCount,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Add a new version (re-upload)
   */
  addVersion(props: {
    fileName: string
    fileSizeBytes: number
    mimeType: string
    storageKey: string
    fileHash: FileHash
    uploadedBy: string
    reason: VersionReason
    notes?: string
  }): Result<DocumentVersion, ValidationError | GenericDomainError> {
    // Validate file type
    if (!this._documentType.acceptsMimeType(props.mimeType)) {
      return Result.fail(
        new ValidationError(
          `File type ${props.mimeType} is not accepted for ${this._documentType.label}`,
          'mimeType'
        )
      )
    }

    // Validate file size
    if (!this._documentType.isFileSizeValid(props.fileSizeBytes)) {
      return Result.fail(
        new ValidationError(
          `File size exceeds ${this._documentType.maxFileSizeMB}MB limit`,
          'fileSizeBytes'
        )
      )
    }

    // Cannot add version to archived documents
    if (this._status.isArchived()) {
      return Result.fail(new GenericDomainError('Document', 'Cannot add version to archived document'))
    }

    const newVersionNumber = this._versions.length + 1

    const versionResult = DocumentVersion.create({
      documentId: this._id.value,
      versionNumber: newVersionNumber,
      fileHash: props.fileHash,
      fileName: props.fileName,
      fileSizeBytes: props.fileSizeBytes,
      mimeType: props.mimeType,
      storageKey: props.storageKey,
      uploadedBy: props.uploadedBy,
      reason: props.reason,
      notes: props.notes,
      isCurrentVersion: true,
    })

    if (!Result.isOk(versionResult)) {
      return Result.fail(versionResult.error)
    }

    const newVersion = versionResult.value

    // Mark old version as not current
    const oldCurrent = this._versions.find((v) => v.id.value === this._currentVersionId)
    if (oldCurrent) {
      oldCurrent.markAsOldVersion()
    }

    this._versions.push(newVersion)
    this._currentVersionId = newVersion.id.value
    this._extractedData = null // Clear old extracted data
    this._auditInfo = updateAuditInfo(this._auditInfo, props.uploadedBy)

    // Reset status to uploaded for re-verification
    if (this._status.isVerified() || this._status.isRejected() || this._status.isExpired()) {
      this._status = DocumentStatus.uploaded()
      this._verificationId = null
      this._certificateId = null
    }

    this.addDomainEvent(
      new DocumentVersionCreatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Document',
        version: this.version,
        userId: this._userId.value,
        versionNumber: newVersionNumber,
        reason: props.reason,
        fileHash: props.fileHash.prefixed,
      })
    )

    return Result.ok(newVersion)
  }

  /**
   * Update document metadata
   */
  updateMetadata(updates: { name?: string; description?: string }, updatedBy: string): void {
    if (updates.name !== undefined) {
      this._name = updates.name || null
    }
    if (updates.description !== undefined) {
      this._description = updates.description || null
    }
    this._auditInfo = updateAuditInfo(this._auditInfo, updatedBy)
  }

  // =========================================
  // Queries
  // =========================================

  /**
   * Check if document can be deleted
   */
  canDelete(): boolean {
    return this._status.canDelete
  }

  /**
   * Check if document can be shared
   */
  canShare(): boolean {
    return this._status.canShare
  }

  /**
   * Get share link by token
   */
  getShareLinkByToken(token: string): ShareLink | null {
    return this._shareLinks.find((link) => link.token.value === token) ?? null
  }

  /**
   * Get share link by ID
   */
  getShareLinkById(id: string): ShareLink | null {
    return this._shareLinks.find((link) => link.id.value === id) ?? null
  }

  /**
   * Get extracted amount (if available)
   */
  getExtractedAmount(): { amountInSmallestUnit: number; currency: string } | null {
    const amount = this._extractedData?.getPrimaryAmount()
    if (!amount) return null
    return {
      amountInSmallestUnit: amount.amountInSmallestUnit,
      currency: amount.currency,
    }
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId.value,
      documentType: this._documentType.value,
      status: this._status.value,
      name: this._name,
      description: this._description,
      currentVersionId: this._currentVersionId,
      versionCount: this._versions.length,
      currentVersion: this.currentVersion.toJSON(),
      extractedData: this._extractedData?.toJSON() ?? null,
      shareLinksCount: this._shareLinks.length,
      activeShareLinksCount: this.activeShareLinks.length,
      verificationId: this._verificationId,
      certificateId: this._certificateId,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
