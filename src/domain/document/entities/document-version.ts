/**
 * DocumentVersion Entity
 *
 * Tracks version history for documents.
 * Each version represents a distinct file upload or modification.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { FileHash, type HashAlgorithm } from '../value-objects/file-hash'

/**
 * Reason for creating a new version
 */
export type VersionReason =
  | 'initial_upload'
  | 'reupload'
  | 'correction'
  | 'update'
  | 'replacement'

interface DocumentVersionProps {
  id?: EntityId
  documentId: string
  versionNumber: number
  fileHash: FileHash
  fileName: string
  fileSizeBytes: number
  mimeType: string
  storageKey: string
  uploadedBy: string
  uploadedAt?: Date
  reason: VersionReason
  notes?: string
  isCurrentVersion?: boolean
}

export class DocumentVersion extends Entity<EntityId> {
  private readonly _documentId: string
  private readonly _versionNumber: number
  private readonly _fileHash: FileHash
  private readonly _fileName: string
  private readonly _fileSizeBytes: number
  private readonly _mimeType: string
  private readonly _storageKey: string
  private readonly _uploadedBy: string
  private readonly _uploadedAt: Date
  private readonly _reason: VersionReason
  private readonly _notes: string | null
  private _isCurrentVersion: boolean

  private constructor(props: DocumentVersionProps) {
    super(props.id ?? EntityId.generate())
    this._documentId = props.documentId
    this._versionNumber = props.versionNumber
    this._fileHash = props.fileHash
    this._fileName = props.fileName
    this._fileSizeBytes = props.fileSizeBytes
    this._mimeType = props.mimeType
    this._storageKey = props.storageKey
    this._uploadedBy = props.uploadedBy
    this._uploadedAt = props.uploadedAt ?? new Date()
    this._reason = props.reason
    this._notes = props.notes ?? null
    this._isCurrentVersion = props.isCurrentVersion ?? true
  }

  // Getters
  get documentId(): string {
    return this._documentId
  }

  get versionNumber(): number {
    return this._versionNumber
  }

  get fileHash(): FileHash {
    return this._fileHash
  }

  get fileName(): string {
    return this._fileName
  }

  get fileSizeBytes(): number {
    return this._fileSizeBytes
  }

  get fileSizeMB(): number {
    return this._fileSizeBytes / (1024 * 1024)
  }

  get mimeType(): string {
    return this._mimeType
  }

  get storageKey(): string {
    return this._storageKey
  }

  get uploadedBy(): string {
    return this._uploadedBy
  }

  get uploadedAt(): Date {
    return new Date(this._uploadedAt)
  }

  get reason(): VersionReason {
    return this._reason
  }

  get notes(): string | null {
    return this._notes
  }

  get isCurrentVersion(): boolean {
    return this._isCurrentVersion
  }

  /**
   * Get formatted file size string
   */
  get formattedFileSize(): string {
    if (this._fileSizeBytes < 1024) {
      return `${this._fileSizeBytes} B`
    }
    if (this._fileSizeBytes < 1024 * 1024) {
      return `${(this._fileSizeBytes / 1024).toFixed(1)} KB`
    }
    return `${(this._fileSizeBytes / (1024 * 1024)).toFixed(2)} MB`
  }

  /**
   * Get file extension
   */
  get fileExtension(): string {
    const parts = this._fileName.split('.')
    return parts.length > 1 ? (parts.pop() ?? '').toLowerCase() : ''
  }

  /**
   * Check if file is a PDF
   */
  isPdf(): boolean {
    return this._mimeType === 'application/pdf'
  }

  /**
   * Check if file is an image
   */
  isImage(): boolean {
    return this._mimeType.startsWith('image/')
  }

  /**
   * Factory method to create initial version
   */
  static createInitial(
    props: Omit<DocumentVersionProps, 'id' | 'versionNumber' | 'reason' | 'isCurrentVersion'>
  ): Result<DocumentVersion, ValidationError> {
    return DocumentVersion.create({
      ...props,
      versionNumber: 1,
      reason: 'initial_upload',
      isCurrentVersion: true,
    })
  }

  /**
   * Factory method to create a new version
   */
  static create(
    props: Omit<DocumentVersionProps, 'id'>
  ): Result<DocumentVersion, ValidationError> {
    if (!props.documentId) {
      return Result.fail(new ValidationError('Document ID is required', 'documentId'))
    }

    if (props.versionNumber < 1) {
      return Result.fail(
        new ValidationError('Version number must be positive', 'versionNumber')
      )
    }

    if (!props.fileName) {
      return Result.fail(new ValidationError('File name is required', 'fileName'))
    }

    if (props.fileSizeBytes < 0) {
      return Result.fail(
        new ValidationError('File size cannot be negative', 'fileSizeBytes')
      )
    }

    if (!props.storageKey) {
      return Result.fail(new ValidationError('Storage key is required', 'storageKey'))
    }

    if (!props.uploadedBy) {
      return Result.fail(new ValidationError('Uploader user ID is required', 'uploadedBy'))
    }

    return Result.ok(
      new DocumentVersion({
        ...props,
        id: EntityId.generate(),
      })
    )
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(
    props: Omit<DocumentVersionProps, 'id' | 'fileHash'> & { id: string; fileHash: { algorithm: string; hash: string } }
  ): Result<DocumentVersion, ValidationError> {
    const hashResult = FileHash.create(props.fileHash.hash, props.fileHash.algorithm as HashAlgorithm)
    if (!Result.isOk(hashResult)) {
      return Result.fail(hashResult.error)
    }

    return Result.ok(
      new DocumentVersion({
        ...props,
        id: EntityId.fromString(props.id),
        fileHash: hashResult.value,
      })
    )
  }

  /**
   * Mark this version as no longer current (internal use)
   */
  markAsOldVersion(): void {
    this._isCurrentVersion = false
  }

  /**
   * Verify file integrity against the stored hash
   */
  async verifyIntegrity(fileBuffer: ArrayBuffer): Promise<boolean> {
    return this._fileHash.verify(fileBuffer)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      documentId: this._documentId,
      versionNumber: this._versionNumber,
      fileHash: this._fileHash.toJSON(),
      fileName: this._fileName,
      fileSizeBytes: this._fileSizeBytes,
      formattedFileSize: this.formattedFileSize,
      mimeType: this._mimeType,
      storageKey: this._storageKey,
      uploadedBy: this._uploadedBy,
      uploadedAt: this._uploadedAt.toISOString(),
      reason: this._reason,
      notes: this._notes,
      isCurrentVersion: this._isCurrentVersion,
    }
  }
}
