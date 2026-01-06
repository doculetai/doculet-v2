/**
 * Payment Domain Events
 *
 * Events emitted by the Payment aggregate root.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'

// ============================================================================
// Payment Initiated Event
// ============================================================================

export class PaymentInitiatedEvent extends BaseDomainEvent {
  readonly eventType = 'payment.initiated'

  constructor(public readonly data: {
    aggregateId: string
    aggregateType: string
    version: number
    userId: string
    amountKobo: number
    email: string
    reference: string
    description: string
    callbackUrl?: string
    metadata?: Record<string, unknown>
    initiatedAt: string
    expiresAt: string
  }) {
    super({
      aggregateId: data.aggregateId,
      aggregateType: data.aggregateType,
      version: data.version,
    })
  }
}

// ============================================================================
// Payment Completed Event
// ============================================================================

export class PaymentCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'payment.completed'

  constructor(public readonly data: {
    aggregateId: string
    aggregateType: string
    version: number
    userId: string
    amountKobo: number
    reference: string
    providerReference: string
    authorizationCode?: string
    completedAt: string
  }) {
    super({
      aggregateId: data.aggregateId,
      aggregateType: data.aggregateType,
      version: data.version,
    })
  }
}

// ============================================================================
// Payment Verified Event
// ============================================================================

export class PaymentVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'payment.verified'

  constructor(public readonly data: {
    aggregateId: string
    aggregateType: string
    version: number
    userId: string
    reference: string
    verifiedAt: string
  }) {
    super({
      aggregateId: data.aggregateId,
      aggregateType: data.aggregateType,
      version: data.version,
    })
  }
}

// ============================================================================
// Payment Failed Event
// ============================================================================

export class PaymentFailedEvent extends BaseDomainEvent {
  readonly eventType = 'payment.failed'

  constructor(public readonly data: {
    aggregateId: string
    aggregateType: string
    version: number
    userId: string
    amountKobo: number
    reference: string
    reason: string
    code?: string
    failedAt: string
  }) {
    super({
      aggregateId: data.aggregateId,
      aggregateType: data.aggregateType,
      version: data.version,
    })
  }
}

// ============================================================================
// Payment Refunded Event
// ============================================================================

export class PaymentRefundedEvent extends BaseDomainEvent {
  readonly eventType = 'payment.refunded'

  constructor(public readonly data: {
    aggregateId: string
    aggregateType: string
    version: number
    userId: string
    amountKobo: number
    reference: string
    refundReference: string
    reason: string
    refundedBy?: string
    refundedAt: string
  }) {
    super({
      aggregateId: data.aggregateId,
      aggregateType: data.aggregateType,
      version: data.version,
    })
  }
}

