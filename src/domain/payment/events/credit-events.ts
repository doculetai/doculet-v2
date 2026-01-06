/**
 * Credit Domain Events
 *
 * Events emitted by the Credit aggregate root.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import { CreditId } from '../value-objects/credit-id'
import { CreditAmount } from '../value-objects/credit-amount'
import { CreditSourceVO, type CreditSource } from '../value-objects/credit-source'
import { CreditPackageId } from '../value-objects/credit-package-id'

// ============================================================================
// Credit Purchased Event
// ============================================================================

export class CreditPurchasedEvent extends BaseDomainEvent {
  readonly eventType = 'CreditPurchased'

  constructor(
    public readonly aggregateId: string,
    public readonly aggregateType: string,
    public readonly version: number,
    public readonly userId: string,
    public readonly creditId: string,
    public readonly amountKobo: number,
    public readonly source: CreditSource,
    public readonly packageId?: string,
    correlationId?: string,
    causationId?: string
  ) {
    super({
      aggregateId,
      aggregateType,
      version,
      correlationId,
      causationId,
    })
  }

  static create(
    creditId: CreditId,
    userId: string,
    amount: CreditAmount,
    source: CreditSourceVO,
    packageId?: CreditPackageId,
    correlationId?: string,
    causationId?: string
  ): CreditPurchasedEvent {
    return new CreditPurchasedEvent(
      creditId.value,
      'Credit',
      0,
      userId,
      creditId.value,
      amount.kobo,
      source.value,
      packageId?.value,
      correlationId,
      causationId
    )
  }
}

// ============================================================================
// Credit Activated Event
// ============================================================================

export class CreditActivatedEvent extends BaseDomainEvent {
  readonly eventType = 'CreditActivated'

  constructor(
    public readonly aggregateId: string,
    public readonly aggregateType: string,
    public readonly version: number,
    public readonly creditId: string,
    public readonly activatedAt: Date,
    correlationId?: string,
    causationId?: string
  ) {
    super({
      aggregateId,
      aggregateType,
      version,
      correlationId,
      causationId,
    })
  }

  static create(
    creditId: CreditId,
    version: number,
    activatedAt: Date,
    correlationId?: string,
    causationId?: string
  ): CreditActivatedEvent {
    return new CreditActivatedEvent(
      creditId.value,
      'Credit',
      version,
      creditId.value,
      activatedAt,
      correlationId,
      causationId
    )
  }
}

// ============================================================================
// Credit Consumed Event
// ============================================================================

export class CreditConsumedEvent extends BaseDomainEvent {
  readonly eventType = 'CreditConsumed'

  constructor(
    public readonly aggregateId: string,
    public readonly aggregateType: string,
    public readonly version: number,
    public readonly creditId: string,
    public readonly amountKobo: number,
    public readonly remainingKobo: number,
    public readonly purpose: string,
    public readonly verificationId?: string,
    correlationId?: string,
    causationId?: string
  ) {
    super({
      aggregateId,
      aggregateType,
      version,
      correlationId,
      causationId,
    })
  }

  static create(
    creditId: CreditId,
    version: number,
    amount: CreditAmount,
    remaining: CreditAmount,
    purpose: string,
    verificationId?: string,
    correlationId?: string,
    causationId?: string
  ): CreditConsumedEvent {
    return new CreditConsumedEvent(
      creditId.value,
      'Credit',
      version,
      creditId.value,
      amount.kobo,
      remaining.kobo,
      purpose,
      verificationId,
      correlationId,
      causationId
    )
  }
}

// ============================================================================
// Credit Expired Event
// ============================================================================

export class CreditExpiredEvent extends BaseDomainEvent {
  readonly eventType = 'CreditExpired'

  constructor(
    public readonly aggregateId: string,
    public readonly aggregateType: string,
    public readonly version: number,
    public readonly creditId: string,
    public readonly amountKobo: number,
    public readonly expiredAt: Date,
    correlationId?: string,
    causationId?: string
  ) {
    super({
      aggregateId,
      aggregateType,
      version,
      correlationId,
      causationId,
    })
  }

  static create(
    creditId: CreditId,
    version: number,
    amount: CreditAmount,
    expiredAt: Date,
    correlationId?: string,
    causationId?: string
  ): CreditExpiredEvent {
    return new CreditExpiredEvent(
      creditId.value,
      'Credit',
      version,
      creditId.value,
      amount.kobo,
      expiredAt,
      correlationId,
      causationId
    )
  }
}

// ============================================================================
// Credit Package Created Event
// ============================================================================

export class CreditPackageCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'CreditPackageCreated'

  constructor(
    public readonly aggregateId: string,
    public readonly aggregateType: string,
    public readonly version: number,
    public readonly packageId: string,
    public readonly name: string,
    public readonly credits: number,
    public readonly priceKobo: number,
    correlationId?: string,
    causationId?: string
  ) {
    super({
      aggregateId,
      aggregateType,
      version,
      correlationId,
      causationId,
    })
  }

  static create(
    packageId: CreditPackageId,
    version: number,
    name: string,
    credits: number,
    priceKobo: number,
    correlationId?: string,
    causationId?: string
  ): CreditPackageCreatedEvent {
    return new CreditPackageCreatedEvent(
      packageId.value,
      'CreditPackage',
      version,
      packageId.value,
      name,
      credits,
      priceKobo,
      correlationId,
      causationId
    )
  }
}

// ============================================================================
// Credit Package Updated Event
// ============================================================================

export class CreditPackageUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'CreditPackageUpdated'

  constructor(
    public readonly aggregateId: string,
    public readonly aggregateType: string,
    public readonly version: number,
    public readonly packageId: string,
    public readonly changes: {
      name?: string
      credits?: number
      priceKobo?: number
      isActive?: boolean
      promotionalPriceKobo?: number
    },
    correlationId?: string,
    causationId?: string
  ) {
    super({
      aggregateId,
      aggregateType,
      version,
      correlationId,
      causationId,
    })
  }

  static create(
    packageId: CreditPackageId,
    version: number,
    changes: {
      name?: string
      credits?: number
      priceKobo?: number
      isActive?: boolean
      promotionalPriceKobo?: number
    },
    correlationId?: string,
    causationId?: string
  ): CreditPackageUpdatedEvent {
    return new CreditPackageUpdatedEvent(
      packageId.value,
      'CreditPackage',
      version,
      packageId.value,
      changes,
      correlationId,
      causationId
    )
  }
}

