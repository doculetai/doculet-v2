/**
 * Transaction Domain Events
 *
 * Events emitted by the Transaction aggregate during payment lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities'
import { TransactionTypeValue } from '../value-objects/transaction-type'

interface TransactionEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

// ============================================================================
// Transaction Created
// ============================================================================

export class TransactionCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'transaction.created' as const
  readonly userId: string
  readonly amountKobo: number
  readonly transactionType: TransactionTypeValue
  readonly reference: string
  readonly description: string
  readonly metadata?: Record<string, unknown>

  constructor(
    props: TransactionEventProps & {
      userId: string
      amountKobo: number
      transactionType: TransactionTypeValue
      reference: string
      description: string
      metadata?: Record<string, unknown>
    }
  ) {
    super(props)
    this.userId = props.userId
    this.amountKobo = props.amountKobo
    this.transactionType = props.transactionType
    this.reference = props.reference
    this.description = props.description
    this.metadata = props.metadata
  }
}

// ============================================================================
// Transaction Pending
// ============================================================================

export class TransactionPendingEvent extends BaseDomainEvent {
  readonly eventType = 'transaction.pending' as const
  readonly userId: string
  readonly reference: string
  readonly paymentUrl?: string

  constructor(
    props: TransactionEventProps & {
      userId: string
      reference: string
      paymentUrl?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reference = props.reference
    this.paymentUrl = props.paymentUrl
  }
}

// ============================================================================
// Transaction Completed
// ============================================================================

export class TransactionCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'transaction.completed' as const
  readonly userId: string
  readonly reference: string
  readonly amountKobo: number
  readonly providerReference?: string
  readonly completedAt: string

  constructor(
    props: TransactionEventProps & {
      userId: string
      reference: string
      amountKobo: number
      providerReference?: string
      completedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reference = props.reference
    this.amountKobo = props.amountKobo
    this.providerReference = props.providerReference
    this.completedAt = props.completedAt
  }
}

// ============================================================================
// Transaction Failed
// ============================================================================

export class TransactionFailedEvent extends BaseDomainEvent {
  readonly eventType = 'transaction.failed' as const
  readonly userId: string
  readonly reference: string
  readonly reason: string
  readonly errorCode?: string
  readonly failedAt: string

  constructor(
    props: TransactionEventProps & {
      userId: string
      reference: string
      reason: string
      errorCode?: string
      failedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reference = props.reference
    this.reason = props.reason
    this.errorCode = props.errorCode
    this.failedAt = props.failedAt
  }
}

// ============================================================================
// Transaction Refunded
// ============================================================================

export class TransactionRefundedEvent extends BaseDomainEvent {
  readonly eventType = 'transaction.refunded' as const
  readonly userId: string
  readonly originalReference: string
  readonly refundReference: string
  readonly amountKobo: number
  readonly reason: string
  readonly refundedBy?: string
  readonly refundedAt: string

  constructor(
    props: TransactionEventProps & {
      userId: string
      originalReference: string
      refundReference: string
      amountKobo: number
      reason: string
      refundedBy?: string
      refundedAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.originalReference = props.originalReference
    this.refundReference = props.refundReference
    this.amountKobo = props.amountKobo
    this.reason = props.reason
    this.refundedBy = props.refundedBy
    this.refundedAt = props.refundedAt
  }
}

// ============================================================================
// Transaction Cancelled
// ============================================================================

export class TransactionCancelledEvent extends BaseDomainEvent {
  readonly eventType = 'transaction.cancelled' as const
  readonly userId: string
  readonly reference: string
  readonly reason: string
  readonly cancelledAt: string

  constructor(
    props: TransactionEventProps & {
      userId: string
      reference: string
      reason: string
      cancelledAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reference = props.reference
    this.reason = props.reason
    this.cancelledAt = props.cancelledAt
  }
}

// ============================================================================
// Transaction Expired
// ============================================================================

export class TransactionExpiredEvent extends BaseDomainEvent {
  readonly eventType = 'transaction.expired' as const
  readonly userId: string
  readonly reference: string
  readonly expiredAt: string

  constructor(
    props: TransactionEventProps & {
      userId: string
      reference: string
      expiredAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reference = props.reference
    this.expiredAt = props.expiredAt
  }
}

// ============================================================================
// Event Union Type
// ============================================================================

export type TransactionEvent =
  | TransactionCreatedEvent
  | TransactionPendingEvent
  | TransactionCompletedEvent
  | TransactionFailedEvent
  | TransactionRefundedEvent
  | TransactionCancelledEvent
  | TransactionExpiredEvent
