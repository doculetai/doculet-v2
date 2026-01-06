/**
 * Credit Aggregate Root
 *
 * Represents a credit purchase or grant with expiration tracking.
 * Credits are consumed in FIFO order (enforced at application layer).
 *
 * Invariants:
 * - Credit amount must be positive
 * - Cannot use expired credits
 * - Credits expire after 1 year if not used (or based on source)
 * - Subscription credits have different expiration (e.g., monthly reset)
 * - Status transitions must follow the state machine
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'
import { CreditId } from '../value-objects/credit-id'
import { CreditAmount } from '../value-objects/credit-amount'
import { CreditSourceVO } from '../value-objects/credit-source'
import { CreditStatusVO } from '../value-objects/credit-status'
import { CreditPackageId } from '../value-objects/credit-package-id'
import {
  CreditPurchasedEvent,
  CreditActivatedEvent,
  CreditConsumedEvent,
  CreditExpiredEvent,
} from '../events/credit-events'

// ============================================================================
// Types
// ============================================================================

interface CreateCreditProps {
  userId: UserId
  amount: CreditAmount
  source: CreditSourceVO
  packageId?: CreditPackageId
  expiresAt?: Date
}

interface ReconstitutedCreditProps {
  id: CreditId
  userId: UserId
  amount: CreditAmount
  source: CreditSourceVO
  status: CreditStatusVO
  expiresAt?: Date
  purchasedAt: Date
  activatedAt?: Date
  consumedAt?: Date
  expiredAt?: Date
  packageId?: CreditPackageId
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Credit Aggregate
// ============================================================================

export class Credit extends AggregateRoot<CreditId> {
  private constructor(
    id: CreditId,
    private _userId: UserId,
    private _amount: CreditAmount,
    private _source: CreditSourceVO,
    private _status: CreditStatusVO,
    private _expiresAt: Date | undefined,
    private _purchasedAt: Date,
    private _activatedAt: Date | undefined,
    private _consumedAt: Date | undefined,
    private _expiredAt: Date | undefined,
    private _packageId: CreditPackageId | undefined,
    private _auditInfo: AuditInfo,
    version: number
  ) {
    super(id, version)
  }

  protected get aggregateType(): string {
    return 'Credit'
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get userId(): UserId {
    return this._userId
  }

  get amount(): CreditAmount {
    return this._amount
  }

  get source(): CreditSourceVO {
    return this._source
  }

  get status(): CreditStatusVO {
    return this._status
  }

  get expiresAt(): Date | undefined {
    return this._expiresAt
  }

  get purchasedAt(): Date {
    return this._purchasedAt
  }

  get activatedAt(): Date | undefined {
    return this._activatedAt
  }

  get consumedAt(): Date | undefined {
    return this._consumedAt
  }

  get expiredAt(): Date | undefined {
    return this._expiredAt
  }

  get packageId(): CreditPackageId | undefined {
    return this._packageId
  }

  get auditInfo(): AuditInfo {
    return this._auditInfo
  }

  // ============================================================================
  // Business Logic
  // ============================================================================

  /**
   * Check if credit is expired
   */
  isExpired(): boolean {
    if (!this._expiresAt) {
      return false
    }
    return new Date() > this._expiresAt
  }

  /**
   * Check if credit can be consumed
   */
  canConsume(): boolean {
    return this._status.value === 'active' && !this.isExpired()
  }

  /**
   * Get remaining amount (for partial consumption)
   */
  getRemainingAmount(): CreditAmount {
    // For now, assume full amount is available
    // In future, track consumed amount separately
    return this._amount
  }

  // ============================================================================
  // Domain Methods
  // ============================================================================

  /**
   * Activate a pending credit
   */
  activate(): Result<void, InvalidStateTransitionError> {
    if (this._status.value !== 'pending') {
      return Result.fail(
        new InvalidStateTransitionError(
          'Credit',
          `Cannot activate credit with status ${this._status.value}. Only pending credits can be activated.`
        )
      )
    }

    const transitionResult = this._status.transitionTo('active')
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._activatedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditActivatedEvent.create(
        this.id,
        this.version,
        this._activatedAt,
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Consume credit (partial consumption allowed)
   */
  consume(amount: CreditAmount, purpose: string): Result<CreditAmount, ValidationError | InvalidStateTransitionError> {
    if (!this.canConsume()) {
      return Result.fail(
        new InvalidStateTransitionError(
          'Credit',
          `Cannot consume credit. Status: ${this._status.value}, Expired: ${this.isExpired()}`
        )
      )
    }

    if (amount.isGreaterThan(this._amount)) {
      return Result.fail(
        new ValidationError(
          'Credit',
          `Cannot consume ${amount.formattedCredits}. Credit only has ${this._amount.formattedCredits}`
        )
      )
    }

    const remainingResult = this._amount.subtract(amount)
    if (!Result.isOk(remainingResult)) {
      return Result.fail(remainingResult.error)
    }

    const remaining = remainingResult.value

    // If fully consumed, mark as used
    if (remaining.isZero()) {
      const transitionResult = this._status.transitionTo('used')
      if (!Result.isOk(transitionResult)) {
        return Result.fail(transitionResult.error)
      }
      this._status = transitionResult.value
      this._consumedAt = new Date()
    }

    // Update amount to remaining
    this._amount = remaining
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditConsumedEvent.create(
        this.id,
        this.version,
        amount,
        remaining,
        purpose,
        undefined, // verificationId will be set by application layer
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(remaining)
  }

  /**
   * Mark credit as expired
   */
  expire(): Result<void, InvalidStateTransitionError> {
    if (this._status.value === 'expired' || this._status.value === 'used') {
      return Result.fail(
        new InvalidStateTransitionError(
          'Credit',
          `Cannot expire credit with status ${this._status.value}`
        )
      )
    }

    const transitionResult = this._status.transitionTo('expired')
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._expiredAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      CreditExpiredEvent.create(
        this.id,
        this.version,
        this._amount,
        this._expiredAt,
        this._auditInfo.updatedBy
      )
    )

    return Result.ok(undefined)
  }

  /**
   * Extend expiration date
   */
  extend(additionalDays: number): Result<void, ValidationError> {
    if (additionalDays <= 0) {
      return Result.fail(
        new ValidationError('Credit', 'Additional days must be positive')
      )
    }

    if (!this._expiresAt) {
      // Set expiration if not set (default to 1 year from now)
      this._expiresAt = new Date()
      this._expiresAt.setFullYear(this._expiresAt.getFullYear() + 1)
    }

    const newExpiration = new Date(this._expiresAt)
    newExpiration.setDate(newExpiration.getDate() + additionalDays)
    this._expiresAt = newExpiration
    this._auditInfo = updateAuditInfo(this._auditInfo)

    return Result.ok(undefined)
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  /**
   * Create a new credit
   */
  static create(props: CreateCreditProps): Result<Credit, ValidationError> {
    // Validate amount
    if (props.amount.isZero()) {
      return Result.fail(
        new ValidationError('Credit', 'Credit amount must be greater than zero')
      )
    }

    // Calculate expiration based on source
    let expiresAt: Date | undefined
    if (props.source.value === 'subscription') {
      // Subscription credits expire at end of billing period (set by application layer)
      // For now, default to 1 month
      expiresAt = new Date()
      expiresAt.setMonth(expiresAt.getMonth() + 1)
    } else {
      // Other credits expire after 1 year
      expiresAt = new Date()
      expiresAt.setFullYear(expiresAt.getFullYear() + 1)
    }

    // Override if explicitly provided
    if (props.expiresAt) {
      expiresAt = props.expiresAt
    }

    const id = CreditId.generate(props.userId.value)
    const purchasedAt = new Date()
    const auditInfo = createAuditInfo()

    const credit = new Credit(
      id,
      props.userId,
      props.amount,
      props.source,
      CreditStatusVO.pending(),
      expiresAt,
      purchasedAt,
      undefined, // activatedAt
      undefined, // consumedAt
      undefined, // expiredAt
      props.packageId,
      auditInfo,
      0 // version
    )

    // Emit CreditPurchasedEvent
    credit.addDomainEvent(
      CreditPurchasedEvent.create(
        id,
        props.userId.value,
        props.amount,
        props.source,
        props.packageId,
        auditInfo.createdBy
      )
    )

    return Result.ok(credit)
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: ReconstitutedCreditProps): Credit {
    return new Credit(
      props.id,
      props.userId,
      props.amount,
      props.source,
      props.status,
      props.expiresAt,
      props.purchasedAt,
      props.activatedAt,
      props.consumedAt,
      props.expiredAt,
      props.packageId,
      props.auditInfo,
      props.version
    )
  }
}

