/**
 * Document Domain Events
 *
 * Events emitted by the Document aggregate to notify other contexts
 * of important changes in the document lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import { type DocumentTypeValue } from '../value-objects/document-type'
import { type DocumentStatusType } from '../value-objects/document-status'
import { type ConfidenceLevel } from '../entities/extracted-data'

/**
 * Base props for document events
 */
interface DocumentEventProps {
  aggregateId: string
  aggregateType: string
  version: number
  userId: string
}

/**
 * Document uploaded event
 */
export class DocumentUploadedEvent extends BaseDomainEvent {
  readonly eventType = 'document.uploaded' as const
  readonly userId: string
  readonly documentType: DocumentTypeValue
  readonly fileName: string
  readonly fileSizeBytes: number
  readonly mimeType: string
  readonly fileHash: string

  constructor(
    props: DocumentEventProps & {
      documentType: DocumentTypeValue
      fileName: string
      fileSizeBytes: number
      mimeType: string
      fileHash: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.documentType = props.documentType
    this.fileName = props.fileName
    this.fileSizeBytes = props.fileSizeBytes
    this.mimeType = props.mimeType
    this.fileHash = props.fileHash
  }
}

/**
 * Document analysis started event
 */
export class DocumentAnalysisStartedEvent extends BaseDomainEvent {
  readonly eventType = 'document.analysis_started' as const
  readonly userId: string
  readonly documentType: DocumentTypeValue
  readonly aiModel: string

  constructor(
    props: DocumentEventProps & {
      documentType: DocumentTypeValue
      aiModel: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.documentType = props.documentType
    this.aiModel = props.aiModel
  }
}

/**
 * Document analyzed event (AI extraction complete)
 */
export class DocumentAnalyzedEvent extends BaseDomainEvent {
  readonly eventType = 'document.analyzed' as const
  readonly userId: string
  readonly documentType: DocumentTypeValue
  readonly confidence: number
  readonly confidenceLevel: ConfidenceLevel
  readonly issuesDetected: number
  readonly hasHighSeverityIssues: boolean
  readonly extractedAmountCents?: number
  readonly extractedCurrency?: string

  constructor(
    props: DocumentEventProps & {
      documentType: DocumentTypeValue
      confidence: number
      confidenceLevel: ConfidenceLevel
      issuesDetected: number
      hasHighSeverityIssues: boolean
      extractedAmountCents?: number
      extractedCurrency?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.documentType = props.documentType
    this.confidence = props.confidence
    this.confidenceLevel = props.confidenceLevel
    this.issuesDetected = props.issuesDetected
    this.hasHighSeverityIssues = props.hasHighSeverityIssues
    this.extractedAmountCents = props.extractedAmountCents
    this.extractedCurrency = props.extractedCurrency
  }
}

/**
 * Document verified event
 */
export class DocumentVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'document.verified' as const
  readonly userId: string
  readonly documentType: DocumentTypeValue
  readonly verificationId: string
  readonly trustScore: number
  readonly certificateId?: string

  constructor(
    props: DocumentEventProps & {
      documentType: DocumentTypeValue
      verificationId: string
      trustScore: number
      certificateId?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.documentType = props.documentType
    this.verificationId = props.verificationId
    this.trustScore = props.trustScore
    this.certificateId = props.certificateId
  }
}

/**
 * Document rejected event
 */
export class DocumentRejectedEvent extends BaseDomainEvent {
  readonly eventType = 'document.rejected' as const
  readonly userId: string
  readonly documentType: DocumentTypeValue
  readonly reason: string
  readonly verificationId?: string

  constructor(
    props: DocumentEventProps & {
      documentType: DocumentTypeValue
      reason: string
      verificationId?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.documentType = props.documentType
    this.reason = props.reason
    this.verificationId = props.verificationId
  }
}

/**
 * Document status changed event
 */
export class DocumentStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'document.status_changed' as const
  readonly userId: string
  readonly previousStatus: DocumentStatusType
  readonly newStatus: DocumentStatusType

  constructor(
    props: DocumentEventProps & {
      previousStatus: DocumentStatusType
      newStatus: DocumentStatusType
    }
  ) {
    super(props)
    this.userId = props.userId
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
  }
}

/**
 * Document archived event
 */
export class DocumentArchivedEvent extends BaseDomainEvent {
  readonly eventType = 'document.archived' as const
  readonly userId: string
  readonly archivedBy: string

  constructor(props: DocumentEventProps & { archivedBy: string }) {
    super(props)
    this.userId = props.userId
    this.archivedBy = props.archivedBy
  }
}

/**
 * Share link created event
 */
export class ShareLinkCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'document.share_link_created' as const
  readonly userId: string
  readonly shareLinkId: string
  readonly shareToken: string
  readonly expiresAt?: string
  readonly maxViews?: number
  readonly requiresEmail: boolean
  readonly requiresPassword: boolean
  readonly allowedDomains: string[]

  constructor(
    props: DocumentEventProps & {
      shareLinkId: string
      shareToken: string
      expiresAt?: string
      maxViews?: number
      requiresEmail: boolean
      requiresPassword: boolean
      allowedDomains: string[]
    }
  ) {
    super(props)
    this.userId = props.userId
    this.shareLinkId = props.shareLinkId
    this.shareToken = props.shareToken
    this.expiresAt = props.expiresAt
    this.maxViews = props.maxViews
    this.requiresEmail = props.requiresEmail
    this.requiresPassword = props.requiresPassword
    this.allowedDomains = props.allowedDomains
  }
}

/**
 * Share link accessed event
 */
export class ShareLinkAccessedEvent extends BaseDomainEvent {
  readonly eventType = 'document.share_link_accessed' as const
  readonly userId: string
  readonly shareLinkId: string
  readonly viewerEmail?: string
  readonly viewerIp?: string
  readonly viewCount: number

  constructor(
    props: DocumentEventProps & {
      shareLinkId: string
      viewerEmail?: string
      viewerIp?: string
      viewCount: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.shareLinkId = props.shareLinkId
    this.viewerEmail = props.viewerEmail
    this.viewerIp = props.viewerIp
    this.viewCount = props.viewCount
  }
}

/**
 * Share link revoked event
 */
export class ShareLinkRevokedEvent extends BaseDomainEvent {
  readonly eventType = 'document.share_link_revoked' as const
  readonly userId: string
  readonly shareLinkId: string
  readonly revokedBy: string
  readonly totalViews: number

  constructor(
    props: DocumentEventProps & {
      shareLinkId: string
      revokedBy: string
      totalViews: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.shareLinkId = props.shareLinkId
    this.revokedBy = props.revokedBy
    this.totalViews = props.totalViews
  }
}

/**
 * Document version created event
 */
export class DocumentVersionCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'document.version_created' as const
  readonly userId: string
  readonly versionNumber: number
  readonly reason: string
  readonly fileHash: string

  constructor(
    props: DocumentEventProps & {
      versionNumber: number
      reason: string
      fileHash: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.versionNumber = props.versionNumber
    this.reason = props.reason
    this.fileHash = props.fileHash
  }
}

/**
 * Type union of all document events
 */
export type DocumentEvent =
  | DocumentUploadedEvent
  | DocumentAnalysisStartedEvent
  | DocumentAnalyzedEvent
  | DocumentVerifiedEvent
  | DocumentRejectedEvent
  | DocumentStatusChangedEvent
  | DocumentArchivedEvent
  | ShareLinkCreatedEvent
  | ShareLinkAccessedEvent
  | ShareLinkRevokedEvent
  | DocumentVersionCreatedEvent
