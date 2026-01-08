/**
 * Disbursement Action Events
 *
 * Events for disbursement cancellation and refund actions.
 * Using composition pattern instead of class inheritance to work around
 * webpack bundling issues.
 */

import { BaseDomainEvent, type DomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { DisbursementEventProps } from './disbursement-types'

/**
 * Disbursement cancelled event
 */
export class DisbursementCancelledEvent implements DomainEvent {
  readonly eventType = 'disbursement.cancelled' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly cancelledBy: string
  readonly reason?: string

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
      cancelledBy: this.cancelledBy,
      reason: this.reason,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      cancelledBy: string
      reason?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.cancelledBy = props.cancelledBy
    this.reason = props.reason
  }
}

/**
 * Disbursement refunded event
 */
export class DisbursementRefundedEvent implements DomainEvent {
  readonly eventType = 'disbursement.refunded' as const
  readonly sponsorId: string
  readonly recipientId: string
  readonly refundedBy: string
  readonly reason?: string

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
      refundedBy: this.refundedBy,
      reason: this.reason,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      sponsorId: string
      recipientId: string
      refundedBy: string
      reason?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.recipientId = props.recipientId
    this.refundedBy = props.refundedBy
    this.reason = props.reason
  }
}
