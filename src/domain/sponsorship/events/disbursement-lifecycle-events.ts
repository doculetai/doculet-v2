/**
 * Disbursement Lifecycle Events
 *
 * Core lifecycle events for disbursement creation and processing.
 * 
 * Using composition pattern instead of class inheritance to work around
 * webpack bundling issues with class inheritance during build-time.
 */

import { BaseDomainEvent, type DomainEvent } from '@/domain/shared/entities/aggregate-root'
import type {
  DisbursementEventProps,
  DisbursementPurposeType,
  DisbursementRecipientType,
} from './disbursement-types'

/**
 * Helper to create event classes with composition pattern
 */
function createEventClass<T extends Record<string, unknown>>(
  eventType: string,
  props: DisbursementEventProps & T
): DomainEvent & T {
  const base = new BaseDomainEvent(props)
  return {
    ...base,
    eventType,
    ...props,
  } as DomainEvent & T
}

/**
 * Disbursement created event
 */
export class DisbursementCreatedEvent implements DomainEvent {
  readonly eventType = 'disbursement.created' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly sponsorshipId?: string | null
  readonly amountKobo: number
  readonly currency: string
  readonly purpose: DisbursementPurposeType
  readonly recipientType: DisbursementRecipientType

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorId: this.sponsorId,
      recipientId: this.recipientId,
      sponsorshipId: this.sponsorshipId,
      amountKobo: this.amountKobo,
      currency: this.currency,
      purpose: this.purpose,
      recipientType: this.recipientType,
    }
  }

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
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.sponsorshipId = props.sponsorshipId
    this.amountKobo = props.amountKobo
    this.currency = props.currency
    this.purpose = props.purpose
    this.recipientType = props.recipientType
  }
}

/**
 * Disbursement approved event
 */
export class DisbursementApprovedEvent implements DomainEvent {
  readonly eventType = 'disbursement.approved' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly approvedBy: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorId: this.sponsorId,
      recipientId: this.recipientId,
      approvedBy: this.approvedBy,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      approvedBy: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.approvedBy = props.approvedBy
  }
}

/**
 * Disbursement rejected event
 */
export class DisbursementRejectedEvent implements DomainEvent {
  readonly eventType = 'disbursement.rejected' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly rejectedBy: string
  readonly reason: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorId: this.sponsorId,
      recipientId: this.recipientId,
      rejectedBy: this.rejectedBy,
      reason: this.reason,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      rejectedBy: string
      reason: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.rejectedBy = props.rejectedBy
    this.reason = props.reason
  }
}

/**
 * Disbursement processing event
 */
export class DisbursementProcessingEvent implements DomainEvent {
  readonly eventType = 'disbursement.processing' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly processedBy: string
  readonly paymentMethod?: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorId: this.sponsorId,
      recipientId: this.recipientId,
      processedBy: this.processedBy,
      paymentMethod: this.paymentMethod,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      processedBy: string
      paymentMethod?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.processedBy = props.processedBy
    this.paymentMethod = props.paymentMethod
  }
}

/**
 * Disbursement completed event
 */
export class DisbursementCompletedEvent implements DomainEvent {
  readonly eventType = 'disbursement.completed' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly completedAt: Date
  readonly transactionId?: string
  readonly paymentReference?: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorId: this.sponsorId,
      recipientId: this.recipientId,
      completedAt: this.completedAt.toISOString(),
      transactionId: this.transactionId,
      paymentReference: this.paymentReference,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      completedAt: Date
      transactionId?: string
      paymentReference?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.completedAt = props.completedAt
    this.transactionId = props.transactionId
    this.paymentReference = props.paymentReference
  }
}

/**
 * Disbursement failed event
 */
export class DisbursementFailedEvent implements DomainEvent {
  readonly eventType = 'disbursement.failed' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly failedAt: Date
  readonly reason: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorId: this.sponsorId,
      recipientId: this.recipientId,
      failedAt: this.failedAt.toISOString(),
      reason: this.reason,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      failedAt: Date
      reason: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.failedAt = props.failedAt
    this.reason = props.reason
  }
}
