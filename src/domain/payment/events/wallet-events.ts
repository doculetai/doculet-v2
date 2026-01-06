/**
 * Wallet Domain Events
 *
 * Events emitted by the Wallet aggregate during state changes.
 */

import { BaseDomainEvent } from '@/domain/shared/entities'
import { TransactionTypeValue } from '../value-objects/transaction-type'

interface WalletEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

// ============================================================================
// Wallet Created
// ============================================================================

export class WalletCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.created' as const
  readonly userId: string
  readonly initialBalanceKobo: number

  constructor(
    props: WalletEventProps & {
      userId: string
      initialBalanceKobo: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.initialBalanceKobo = props.initialBalanceKobo
  }
}

// ============================================================================
// Wallet Funded
// ============================================================================

export class WalletFundedEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.funded' as const
  readonly userId: string
  readonly amountKobo: number
  readonly source: string
  readonly transactionId: string
  readonly newBalanceKobo: number

  constructor(
    props: WalletEventProps & {
      userId: string
      amountKobo: number
      source: string
      transactionId: string
      newBalanceKobo: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.amountKobo = props.amountKobo
    this.source = props.source
    this.transactionId = props.transactionId
    this.newBalanceKobo = props.newBalanceKobo
  }
}

// ============================================================================
// Wallet Debited
// ============================================================================

export class WalletDebitedEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.debited' as const
  readonly userId: string
  readonly amountKobo: number
  readonly reason: string
  readonly transactionType: TransactionTypeValue
  readonly transactionId: string
  readonly newBalanceKobo: number

  constructor(
    props: WalletEventProps & {
      userId: string
      amountKobo: number
      reason: string
      transactionType: TransactionTypeValue
      transactionId: string
      newBalanceKobo: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.amountKobo = props.amountKobo
    this.reason = props.reason
    this.transactionType = props.transactionType
    this.transactionId = props.transactionId
    this.newBalanceKobo = props.newBalanceKobo
  }
}

// ============================================================================
// Credits Reserved
// ============================================================================

export class CreditsReservedEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.credits_reserved' as const
  readonly userId: string
  readonly amountKobo: number
  readonly reservationId: string
  readonly reason: string
  readonly operationType: string
  readonly expiresAt: string

  constructor(
    props: WalletEventProps & {
      userId: string
      amountKobo: number
      reservationId: string
      reason: string
      operationType: string
      expiresAt: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.amountKobo = props.amountKobo
    this.reservationId = props.reservationId
    this.reason = props.reason
    this.operationType = props.operationType
    this.expiresAt = props.expiresAt
  }
}

// ============================================================================
// Reservation Completed
// ============================================================================

export class ReservationCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.reservation_completed' as const
  readonly userId: string
  readonly reservationId: string
  readonly amountKobo: number
  readonly transactionId: string

  constructor(
    props: WalletEventProps & {
      userId: string
      reservationId: string
      amountKobo: number
      transactionId: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reservationId = props.reservationId
    this.amountKobo = props.amountKobo
    this.transactionId = props.transactionId
  }
}

// ============================================================================
// Reservation Cancelled
// ============================================================================

export class ReservationCancelledEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.reservation_cancelled' as const
  readonly userId: string
  readonly reservationId: string
  readonly amountKobo: number
  readonly reason: string

  constructor(
    props: WalletEventProps & {
      userId: string
      reservationId: string
      amountKobo: number
      reason: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reservationId = props.reservationId
    this.amountKobo = props.amountKobo
    this.reason = props.reason
  }
}

// ============================================================================
// Free Verification Used
// ============================================================================

export class FreeVerificationUsedEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.free_verification_used' as const
  readonly userId: string
  readonly verificationId: string
  readonly usedCount: number
  readonly remainingCount: number

  constructor(
    props: WalletEventProps & {
      userId: string
      verificationId: string
      usedCount: number
      remainingCount: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.verificationId = props.verificationId
    this.usedCount = props.usedCount
    this.remainingCount = props.remainingCount
  }
}

// ============================================================================
// Free Verification Quota Reset
// ============================================================================

export class FreeVerificationQuotaResetEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.free_quota_reset' as const
  readonly userId: string
  readonly newPeriodStart: string
  readonly newPeriodEnd: string
  readonly maxAllowed: number

  constructor(
    props: WalletEventProps & {
      userId: string
      newPeriodStart: string
      newPeriodEnd: string
      maxAllowed: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.newPeriodStart = props.newPeriodStart
    this.newPeriodEnd = props.newPeriodEnd
    this.maxAllowed = props.maxAllowed
  }
}

// ============================================================================
// Insufficient Credits
// ============================================================================

export class InsufficientCreditsEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.insufficient_credits' as const
  readonly userId: string
  readonly requestedKobo: number
  readonly availableKobo: number
  readonly operation: string

  constructor(
    props: WalletEventProps & {
      userId: string
      requestedKobo: number
      availableKobo: number
      operation: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.requestedKobo = props.requestedKobo
    this.availableKobo = props.availableKobo
    this.operation = props.operation
  }
}

// ============================================================================
// Wallet Frozen
// ============================================================================

export class WalletFrozenEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.frozen' as const
  readonly userId: string
  readonly reason: string
  readonly frozenBy?: string

  constructor(
    props: WalletEventProps & {
      userId: string
      reason: string
      frozenBy?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reason = props.reason
    this.frozenBy = props.frozenBy
  }
}

// ============================================================================
// Wallet Unfrozen
// ============================================================================

export class WalletUnfrozenEvent extends BaseDomainEvent {
  readonly eventType = 'wallet.unfrozen' as const
  readonly userId: string
  readonly unfrozenBy?: string

  constructor(
    props: WalletEventProps & {
      userId: string
      unfrozenBy?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.unfrozenBy = props.unfrozenBy
  }
}

// ============================================================================
// Event Union Type
// ============================================================================

export type WalletEvent =
  | WalletCreatedEvent
  | WalletFundedEvent
  | WalletDebitedEvent
  | CreditsReservedEvent
  | ReservationCompletedEvent
  | ReservationCancelledEvent
  | FreeVerificationUsedEvent
  | FreeVerificationQuotaResetEvent
  | InsufficientCreditsEvent
  | WalletFrozenEvent
  | WalletUnfrozenEvent
