/**
 * Payment Aggregate Root
 *
 * Represents a PayStack payment transaction.
 * This is separate from Transaction aggregate - Payment is the external payment,
 * Transaction is the internal record that may be created from a Payment.
 *
 * Invariants:
 * - Payment must have a valid reference
 * - Status transitions must follow the state machine
 * - Only pending payments can be verified
 * - Only successful payments can be refunded
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'
import { PaymentReference } from '../value-objects/payment-reference'
import { CreditAmount } from '../value-objects/credit-amount'
import {
  PaymentInitiatedEvent,
  PaymentCompletedEvent,
  PaymentFailedEvent,
  PaymentRefundedEvent,
  PaymentVerifiedEvent,
} from '../events/payment-events'

// ============================================================================
// Types
// ============================================================================

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'refunded' | 'expired'

const VALID_STATUS_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ['success', 'failed', 'expired'],
  success: ['refunded'],
  failed: [], // Terminal
  refunded: [], // Terminal
  expired: [], // Terminal
}

export type PaymentMethod = 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'

interface CreatePaymentProps {
  userId: UserId
  amount: CreditAmount
  email: string
  reference?: PaymentReference
  description: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
  paymentMethod?: PaymentMethod
}

interface ReconstitutedPaymentProps {
  id: PaymentReference
  userId: UserId
  amount: CreditAmount
  email: string
  status: PaymentStatus
  description: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
  paymentMethod?: PaymentMethod
  providerReference?: string
  authorizationCode?: string
  failureReason?: string
  failureCode?: string
  refundReference?: string
  refundReason?: string
  refundedBy?: string
  initiatedAt: Date
  completedAt?: Date
  failedAt?: Date
  refundedAt?: Date
  expiresAt?: Date
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Payment Aggregate
// ============================================================================

export class Payment extends AggregateRoot<PaymentReference> {
  private _userId: UserId
  private _amount: CreditAmount
  private _email: string
  private _status: PaymentStatus
  private _description: string
  private _callbackUrl?: string
  private _metadata?: Record<string, unknown>
  private _paymentMethod?: PaymentMethod
  private _providerReference?: string
  private _authorizationCode?: string
  private _failureReason?: string
  private _failureCode?: string
  private _refundReference?: string
  private _refundReason?: string
  private _refundedBy?: string
  private _initiatedAt: Date
  private _completedAt?: Date
  private _failedAt?: Date
  private _refundedAt?: Date
  private _expiresAt?: Date
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Payment'
  }

  private constructor(
    id: PaymentReference,
    props: {
      userId: UserId
      amount: CreditAmount
      email: string
      status: PaymentStatus
      description: string
      callbackUrl?: string
      metadata?: Record<string, unknown>
      paymentMethod?: PaymentMethod
      providerReference?: string
      authorizationCode?: string
      failureReason?: string
      failureCode?: string
      refundReference?: string
      refundReason?: string
      refundedBy?: string
      initiatedAt: Date
      completedAt?: Date
      failedAt?: Date
      refundedAt?: Date
      expiresAt?: Date
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._userId = props.userId
    this._amount = props.amount
    this._email = props.email
    this._status = props.status
    this._description = props.description
    this._callbackUrl = props.callbackUrl
    this._metadata = props.metadata
    this._paymentMethod = props.paymentMethod
    this._providerReference = props.providerReference
    this._authorizationCode = props.authorizationCode
    this._failureReason = props.failureReason
    this._failureCode = props.failureCode
    this._refundReference = props.refundReference
    this._refundReason = props.refundReason
    this._refundedBy = props.refundedBy
    this._initiatedAt = props.initiatedAt
    this._completedAt = props.completedAt
    this._failedAt = props.failedAt
    this._refundedAt = props.refundedAt
    this._expiresAt = props.expiresAt
    this._auditInfo = props.auditInfo
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get userId(): UserId { return this._userId }
  get amount(): CreditAmount { return this._amount }
  get email(): string { return this._email }
  get status(): PaymentStatus { return this._status }
  get description(): string { return this._description }
  get callbackUrl(): string | undefined { return this._callbackUrl }
  get metadata(): Record<string, unknown> | undefined { return this._metadata }
  get paymentMethod(): PaymentMethod | undefined { return this._paymentMethod }
  get providerReference(): string | undefined { return this._providerReference }
  get authorizationCode(): string | undefined { return this._authorizationCode }
  get failureReason(): string | undefined { return this._failureReason }
  get failureCode(): string | undefined { return this._failureCode }
  get refundReference(): string | undefined { return this._refundReference }
  get refundReason(): string | undefined { return this._refundReason }
  get refundedBy(): string | undefined { return this._refundedBy }
  get initiatedAt(): Date { return this._initiatedAt }
  get completedAt(): Date | undefined { return this._completedAt }
  get failedAt(): Date | undefined { return this._failedAt }
  get refundedAt(): Date | undefined { return this._refundedAt }
  get expiresAt(): Date | undefined { return this._expiresAt }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isPending(): boolean { return this._status === 'pending' }
  get isSuccess(): boolean { return this._status === 'success' }
  get isFailed(): boolean { return this._status === 'failed' }
  get isRefunded(): boolean { return this._status === 'refunded' }
  get isExpired(): boolean { return this._status === 'expired' }

  get hasExpired(): boolean {
    if (!this._expiresAt) return false
    return new Date() > this._expiresAt
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  static create(props: CreatePaymentProps): Result<Payment, ValidationError> {
    const reference = props.reference || PaymentReference.generate()
    const auditInfo = createAuditInfo(props.userId.value)
    const now = new Date()
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24 hours

    const payment = new Payment(reference, {
      userId: props.userId,
      amount: props.amount,
      email: props.email,
      status: 'pending',
      description: props.description,
      callbackUrl: props.callbackUrl,
      metadata: props.metadata,
      paymentMethod: props.paymentMethod,
      initiatedAt: now,
      expiresAt,
      auditInfo,
    })

    payment.addDomainEvent(
      new PaymentInitiatedEvent({
        aggregateId: reference.value,
        aggregateType: 'Payment',
        version: 0,
        userId: props.userId.value,
        amountKobo: props.amount.kobo,
        email: props.email,
        reference: reference.value,
        description: props.description,
        callbackUrl: props.callbackUrl,
        metadata: props.metadata,
        initiatedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      })
    )

    return Result.ok(payment)
  }

  static reconstitute(props: ReconstitutedPaymentProps): Payment {
    return new Payment(
      props.id,
      {
        userId: props.userId,
        amount: props.amount,
        email: props.email,
        status: props.status,
        description: props.description,
        callbackUrl: props.callbackUrl,
        metadata: props.metadata,
        paymentMethod: props.paymentMethod,
        providerReference: props.providerReference,
        authorizationCode: props.authorizationCode,
        failureReason: props.failureReason,
        failureCode: props.failureCode,
        refundReference: props.refundReference,
        refundReason: props.refundReason,
        refundedBy: props.refundedBy,
        initiatedAt: props.initiatedAt,
        completedAt: props.completedAt,
        failedAt: props.failedAt,
        refundedAt: props.refundedAt,
        expiresAt: props.expiresAt,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // ============================================================================
  // Commands
  // ============================================================================

  /**
   * Mark payment as completed after successful verification.
   */
  complete(providerReference: string, authorizationCode?: string): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('success')) {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'success', 'Cannot complete payment')
      )
    }

    if (this.hasExpired) {
      this._status = 'expired'
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'success', 'Payment has expired')
      )
    }

    this._status = 'success'
    this._providerReference = providerReference
    this._authorizationCode = authorizationCode
    this._completedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new PaymentCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Payment',
        version: this.version,
        userId: this._userId.value,
        amountKobo: this._amount.kobo,
        reference: this._id.value,
        providerReference,
        authorizationCode,
        completedAt: this._completedAt.toISOString(),
      })
    )

    this.addDomainEvent(
      new PaymentVerifiedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Payment',
        version: this.version,
        userId: this._userId.value,
        reference: this._id.value,
        verifiedAt: this._completedAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark payment as failed.
   */
  fail(reason: string, code?: string): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('failed')) {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'failed', 'Cannot fail payment')
      )
    }

    this._status = 'failed'
    this._failureReason = reason
    this._failureCode = code
    this._failedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new PaymentFailedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Payment',
        version: this.version,
        userId: this._userId.value,
        amountKobo: this._amount.kobo,
        reference: this._id.value,
        reason,
        code,
        failedAt: this._failedAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark payment as expired.
   */
  expire(): Result<void, InvalidStateTransitionError> {
    if (!this.canTransitionTo('expired')) {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'expired', 'Cannot expire payment')
      )
    }

    this._status = 'expired'
    this._auditInfo = updateAuditInfo(this._auditInfo)

    return Result.ok(undefined)
  }

  /**
   * Refund a successful payment.
   */
  refund(reason: string, refundReference: string, refundedBy?: string): Result<void, ValidationError> {
    if (this._status !== 'success') {
      return Result.fail(
        new ValidationError('Payment', 'Can only refund successful payments')
      )
    }

    if (!this.canTransitionTo('refunded')) {
      return Result.fail(
        new ValidationError('Payment', 'Cannot refund payment')
      )
    }

    this._status = 'refunded'
    this._refundReference = refundReference
    this._refundReason = reason
    this._refundedBy = refundedBy
    this._refundedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, refundedBy)

    this.addDomainEvent(
      new PaymentRefundedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Payment',
        version: this.version,
        userId: this._userId.value,
        amountKobo: this._amount.kobo,
        reference: this._id.value,
        refundReference,
        reason,
        refundedBy,
        refundedAt: this._refundedAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  // ============================================================================
  // Queries
  // ============================================================================

  private canTransitionTo(target: PaymentStatus): boolean {
    return VALID_STATUS_TRANSITIONS[this._status].includes(target)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId.value,
      amountKobo: this._amount.kobo,
      amountFormatted: this._amount.formattedNaira,
      email: this._email,
      status: this._status,
      description: this._description,
      callbackUrl: this._callbackUrl,
      metadata: this._metadata,
      paymentMethod: this._paymentMethod,
      providerReference: this._providerReference,
      authorizationCode: this._authorizationCode,
      failureReason: this._failureReason,
      failureCode: this._failureCode,
      refundReference: this._refundReference,
      refundReason: this._refundReason,
      refundedBy: this._refundedBy,
      initiatedAt: this._initiatedAt.toISOString(),
      completedAt: this._completedAt?.toISOString(),
      failedAt: this._failedAt?.toISOString(),
      refundedAt: this._refundedAt?.toISOString(),
      expiresAt: this._expiresAt?.toISOString(),
      hasExpired: this.hasExpired,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}

