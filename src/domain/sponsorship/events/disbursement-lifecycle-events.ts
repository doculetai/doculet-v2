/**
 * Disbursement Lifecycle Events
 *
 * Core lifecycle events for disbursement creation and processing.
 */

import { BaseDomainEvent } from '@/domain/shared/events/domain-event'
import type {
  DisbursementEventProps,
  DisbursementPurposeType,
  DisbursementRecipientType,
} from './disbursement-types'

/**
 * Disbursement created event
 */
export class DisbursementCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'disbursement.created' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly sponsorshipId?: string | null
  readonly amountKobo: number
  readonly currency: string
  readonly purpose: DisbursementPurposeType
  readonly recipientType: DisbursementRecipientType

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      sponsorshipId?: string | null
      amountKobo: number
      currency: string
      purpose: DisbursementPurposeType
      recipientType: DisbursementRecipientType
    }
  ) {
    super(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.sponsorshipId = props.sponsorshipId
    this.amountKobo = props.amountKobo
    this.currency = props.currency
    this.purpose = props.purpose
    this.recipientType = props.recipientType
  }
}

// #region agent log
if (typeof globalThis !== 'undefined') {
  const logData = {
    location: 'disbursement-lifecycle-events.ts:52',
    message: 'Before DisbursementApprovedEvent class definition',
    data: {
      baseDomainEventDefined: typeof BaseDomainEvent !== 'undefined',
      baseDomainEventIsFunction: typeof BaseDomainEvent === 'function',
    },
    timestamp: Date.now(),
    sessionId: 'debug-session',
    runId: 'build-investigation-3',
    hypothesisId: 'E',
  };
  try {
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    }).catch(() => {});
  } catch (e) {}
}
// #endregion

/**
 * Disbursement approved event
 */
export class DisbursementApprovedEvent extends BaseDomainEvent {
  readonly eventType = 'disbursement.approved' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly approvedBy: string

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      approvedBy: string
    }
  ) {
    super(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.approvedBy = props.approvedBy
  }
}

/**
 * Disbursement rejected event
 */
export class DisbursementRejectedEvent extends BaseDomainEvent {
  readonly eventType = 'disbursement.rejected' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly rejectedBy: string
  readonly reason: string

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      rejectedBy: string
      reason: string
    }
  ) {
    super(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.rejectedBy = props.rejectedBy
    this.reason = props.reason
  }
}

/**
 * Disbursement processing event
 */
export class DisbursementProcessingEvent extends BaseDomainEvent {
  readonly eventType = 'disbursement.processing' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly processedBy: string
  readonly paymentMethod?: string

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      processedBy: string
      paymentMethod?: string
    }
  ) {
    super(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.processedBy = props.processedBy
    this.paymentMethod = props.paymentMethod
  }
}

/**
 * Disbursement completed event
 */
export class DisbursementCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'disbursement.completed' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly transactionId?: string
  readonly paymentReference?: string

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      transactionId?: string
      paymentReference?: string
    }
  ) {
    super(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.transactionId = props.transactionId
    this.paymentReference = props.paymentReference
  }
}

/**
 * Disbursement failed event
 */
export class DisbursementFailedEvent extends BaseDomainEvent {
  readonly eventType = 'disbursement.failed' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly failureReason: string

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      failureReason: string
    }
  ) {
    super(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.failureReason = props.failureReason
  }
}
