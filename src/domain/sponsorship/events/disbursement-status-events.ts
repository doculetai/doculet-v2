/**
 * Disbursement Status Events
 *
 * Events for disbursement status changes.
 * Using composition pattern instead of class inheritance to work around
 * webpack bundling issues.
 */

import { BaseDomainEvent, type DomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { DisbursementStatusType } from '../value-objects/disbursement-status'
import type { DisbursementEventProps } from './disbursement-types'

/**
 * Disbursement status changed event
 */
export class DisbursementStatusChangedEvent implements DomainEvent {
  readonly eventType = 'disbursement.status_changed' as const
  readonly previousStatus: DisbursementStatusType
  readonly newStatus: DisbursementStatusType
  readonly changedBy?: string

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
      previousStatus: this.previousStatus,
      newStatus: this.newStatus,
      changedBy: this.changedBy,
    }
  }

  constructor(
    props: DisbursementEventProps & {
      previousStatus: DisbursementStatusType
      newStatus: DisbursementStatusType
      changedBy?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.changedBy = props.changedBy
  }
}
