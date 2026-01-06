/**
 * Transaction Aggregate Root
 *
 * Manages the lifecycle of a payment transaction.
 *
 * Invariants:
 * - Transaction must have a valid reference
 * - Status transitions must follow the state machine
 * - Only pending transactions can be completed or failed
 * - Only completed transactions can be refunded
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'
import { TransactionId } from '../value-objects/transaction-id'
import { CreditAmount } from '../value-objects/credit-amount'
import { TransactionType, TransactionTypeValue } from '../value-objects/transaction-type'
import { TransactionStatus } from '../value-objects/transaction-status'
import { PaymentReference } from '../value-objects/payment-reference'
import {
  TransactionCreatedEvent,
  TransactionPendingEvent,
  TransactionCompletedEvent,
  TransactionFailedEvent,
  TransactionRefundedEvent,
  TransactionCancelledEvent,
  TransactionExpiredEvent,
} from '../events/transaction-events'

// ============================================================================
// Types
// ============================================================================

export type PaymentProvider = 'paystack' | 'manual' | 'system'

interface CreateTransactionProps {
  userId: UserId
  amountKobo: number
  transactionType: TransactionTypeValue
  description: string
  provider?: PaymentProvider
  metadata?: Record<string, unknown>
}

interface ReconstitutedTransactionProps {
  id: TransactionId
  userId: UserId
  amount: CreditAmount
  transactionType: TransactionType
  status: TransactionStatus
  reference: PaymentReference
  description: string
  provider: PaymentProvider
  providerReference?: string
  walletId?: string
  failureReason?: string
  failureCode?: string
  refundReference?: string
  refundReason?: string
  refundedBy?: string
  completedAt?: Date
  failedAt?: Date
  refundedAt?: Date
  expiresAt?: Date
  metadata?: Record<string, unknown>
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Transaction Aggregate
// ============================================================================

export class Transaction extends AggregateRoot<TransactionId> {
  private _userId: UserId
  private _amount: CreditAmount
  private _transactionType: TransactionType
  private _status: TransactionStatus
  private _reference: PaymentReference
  private _description: string
  private _provider: PaymentProvider
  private _providerReference?: string
  private _walletId?: string
  private _failureReason?: string
  private _failureCode?: string
  private _refundReference?: string
  private _refundReason?: string
  private _refundedBy?: string
  private _completedAt?: Date
  private _failedAt?: Date
  private _refundedAt?: Date
  private _expiresAt?: Date
  private _metadata?: Record<string, unknown>
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Transaction'
  }

  private constructor(
    id: TransactionId,
    props: {
      userId: UserId
      amount: CreditAmount
      transactionType: TransactionType
      status: TransactionStatus
      reference: PaymentReference
      description: string
      provider: PaymentProvider
      providerReference?: string
      walletId?: string
      failureReason?: string
      failureCode?: string
      refundReference?: string
      refundReason?: string
      refundedBy?: string
      completedAt?: Date
      failedAt?: Date
      refundedAt?: Date
      expiresAt?: Date
      metadata?: Record<string, unknown>
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._userId = props.userId
    this._amount = props.amount
    this._transactionType = props.transactionType
    this._status = props.status
    this._reference = props.reference
    this._description = props.description
    this._provider = props.provider
    this._providerReference = props.providerReference
    this._walletId = props.walletId
    this._failureReason = props.failureReason
    this._failureCode = props.failureCode
    this._refundReference = props.refundReference
    this._refundReason = props.refundReason
    this._refundedBy = props.refundedBy
    this._completedAt = props.completedAt
    this._failedAt = props.failedAt
    this._refundedAt = props.refundedAt
    this._expiresAt = props.expiresAt
    this._metadata = props.metadata
    this._auditInfo = props.auditInfo
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get userId(): UserId { return this._userId }
  get amount(): CreditAmount { return this._amount }
  get transactionType(): TransactionType { return this._transactionType }
  get status(): TransactionStatus { return this._status }
  get reference(): PaymentReference { return this._reference }
  get description(): string { return this._description }
  get provider(): PaymentProvider { return this._provider }
  get providerReference(): string | undefined { return this._providerReference }
  get walletId(): string | undefined { return this._walletId }
  get failureReason(): string | undefined { return this._failureReason }
  get failureCode(): string | undefined { return this._failureCode }
  get refundReference(): string | undefined { return this._refundReference }
  get refundReason(): string | undefined { return this._refundReason }
  get refundedBy(): string | undefined { return this._refundedBy }
  get completedAt(): Date | undefined { return this._completedAt }
  get failedAt(): Date | undefined { return this._failedAt }
  get refundedAt(): Date | undefined { return this._refundedAt }
  get expiresAt(): Date | undefined { return this._expiresAt }
  get metadata(): Record<string, unknown> | undefined { return this._metadata }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isPending(): boolean { return this._status.isPending() }
  get isCompleted(): boolean { return this._status.isCompleted() }
  get isFailed(): boolean { return this._status.isFailed() }
  get isRefunded(): boolean { return this._status.isRefunded() }
  get isCancelled(): boolean { return this._status.isCancelled() }
  get isTerminal(): boolean { return this._status.isTerminal }
  get canBeRefunded(): boolean { return this._status.canBeRefunded() }

  get isExpired(): boolean {
    if (!this._expiresAt) return false
    return new Date() > this._expiresAt
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  static create(props: CreateTransactionProps): Result<Transaction, ValidationError> {
    const id = TransactionId.generate()
    const auditInfo = createAuditInfo(props.userId.value)

    const amountResult = CreditAmount.create(props.amountKobo)
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    const typeResult = TransactionType.create(props.transactionType)
    if (!Result.isOk(typeResult)) {
      return Result.fail(typeResult.error)
    }

    const provider = props.provider ?? 'paystack'
    let reference: PaymentReference

    switch (provider) {
      case 'manual':
        reference = PaymentReference.generateManual(props.userId.value)
        break
      case 'system':
        reference = PaymentReference.generateSystem(props.description)
        break
      default:
        reference = PaymentReference.generatePaystack()
    }

    // Set expiry for pending transactions (24 hours)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const transaction = new Transaction(id, {
      userId: props.userId,
      amount: amountResult.value,
      transactionType: typeResult.value,
      status: TransactionStatus.pending(),
      reference,
      description: props.description,
      provider,
      expiresAt,
      metadata: props.metadata,
      auditInfo,
    })

    transaction.addDomainEvent(
      new TransactionCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Transaction',
        version: 0,
        userId: props.userId.value,
        amountKobo: props.amountKobo,
        transactionType: props.transactionType,
        reference: reference.value,
        description: props.description,
        metadata: props.metadata,
      })
    )

    return Result.ok(transaction)
  }

  /**
   * Create a transaction for wallet funding.
   */
  static createFunding(
    userId: UserId,
    amountKobo: number,
    provider: PaymentProvider = 'paystack'
  ): Result<Transaction, ValidationError> {
    return Transaction.create({
      userId,
      amountKobo,
      transactionType: 'credit',
      description: 'Wallet funding',
      provider,
    })
  }

  /**
   * Create a transaction for verification charge.
   */
  static createVerificationCharge(
    userId: UserId,
    amountKobo: number,
    verificationId: string
  ): Result<Transaction, ValidationError> {
    return Transaction.create({
      userId,
      amountKobo,
      transactionType: 'debit',
      description: `Verification charge: ${verificationId}`,
      provider: 'system',
      metadata: { verificationId },
    })
  }

  static reconstitute(props: ReconstitutedTransactionProps): Transaction {
    return new Transaction(
      props.id,
      {
        userId: props.userId,
        amount: props.amount,
        transactionType: props.transactionType,
        status: props.status,
        reference: props.reference,
        description: props.description,
        provider: props.provider,
        providerReference: props.providerReference,
        walletId: props.walletId,
        failureReason: props.failureReason,
        failureCode: props.failureCode,
        refundReference: props.refundReference,
        refundReason: props.refundReason,
        refundedBy: props.refundedBy,
        completedAt: props.completedAt,
        failedAt: props.failedAt,
        refundedAt: props.refundedAt,
        expiresAt: props.expiresAt,
        metadata: props.metadata,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // ============================================================================
  // Commands
  // ============================================================================

  /**
   * Mark transaction as pending (waiting for payment).
   */
  markPending(paymentUrl?: string): void {
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new TransactionPendingEvent({
        aggregateId: this._id.value,
        aggregateType: 'Transaction',
        version: this.version,
        userId: this._userId.value,
        reference: this._reference.value,
        paymentUrl,
      })
    )
  }

  /**
   * Complete the transaction (payment succeeded).
   */
  complete(providerReference?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(TransactionStatus.completed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._providerReference = providerReference
    this._completedAt = new Date()
    this._expiresAt = undefined
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new TransactionCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Transaction',
        version: this.version,
        userId: this._userId.value,
        reference: this._reference.value,
        amountKobo: this._amount.kobo,
        providerReference,
        completedAt: this._completedAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Fail the transaction.
   */
  fail(reason: string, errorCode?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(TransactionStatus.failed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._failureReason = reason
    this._failureCode = errorCode
    this._failedAt = new Date()
    this._expiresAt = undefined
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new TransactionFailedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Transaction',
        version: this.version,
        userId: this._userId.value,
        reference: this._reference.value,
        reason,
        errorCode,
        failedAt: this._failedAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Cancel the transaction.
   */
  cancel(reason: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(TransactionStatus.cancelled())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._expiresAt = undefined
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new TransactionCancelledEvent({
        aggregateId: this._id.value,
        aggregateType: 'Transaction',
        version: this.version,
        userId: this._userId.value,
        reference: this._reference.value,
        reason,
        cancelledAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Expire the transaction (for pending transactions past expiry).
   */
  expire(): Result<void, InvalidStateTransitionError> {
    if (!this.isPending) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'expired',
          'Only pending transactions can expire'
        )
      )
    }

    // Use fail transition as expired is effectively a failure
    const transitionResult = this._status.transitionTo(TransactionStatus.failed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._failureReason = 'Transaction expired'
    this._failedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new TransactionExpiredEvent({
        aggregateId: this._id.value,
        aggregateType: 'Transaction',
        version: this.version,
        userId: this._userId.value,
        reference: this._reference.value,
        expiredAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Refund the transaction.
   */
  refund(reason: string, refundedBy?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(TransactionStatus.refunded())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._refundReference = PaymentReference.generateSystem('refund').value
    this._refundReason = reason
    this._refundedBy = refundedBy
    this._refundedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, refundedBy)

    this.addDomainEvent(
      new TransactionRefundedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Transaction',
        version: this.version,
        userId: this._userId.value,
        originalReference: this._reference.value,
        refundReference: this._refundReference,
        amountKobo: this._amount.kobo,
        reason,
        refundedBy,
        refundedAt: this._refundedAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Associate transaction with a wallet.
   */
  setWalletId(walletId: string): void {
    this._walletId = walletId
    this._auditInfo = updateAuditInfo(this._auditInfo)
  }

  /**
   * Add/update metadata.
   */
  updateMetadata(metadata: Record<string, unknown>): void {
    this._metadata = { ...this._metadata, ...metadata }
    this._auditInfo = updateAuditInfo(this._auditInfo)
  }

  // ============================================================================
  // Queries
  // ============================================================================

  /**
   * Check if transaction should be expired.
   */
  shouldExpire(): boolean {
    return this.isPending && this.isExpired
  }

  /**
   * Get time until expiry in milliseconds.
   */
  getTimeUntilExpiryMs(): number | null {
    if (!this._expiresAt) return null
    return Math.max(0, this._expiresAt.getTime() - Date.now())
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId.value,
      amount: this._amount.toJSON(),
      transactionType: this._transactionType.toJSON(),
      status: this._status.toJSON(),
      reference: this._reference.toJSON(),
      description: this._description,
      provider: this._provider,
      providerReference: this._providerReference,
      walletId: this._walletId,
      failureReason: this._failureReason,
      failureCode: this._failureCode,
      refundReference: this._refundReference,
      refundReason: this._refundReason,
      refundedBy: this._refundedBy,
      completedAt: this._completedAt?.toISOString(),
      failedAt: this._failedAt?.toISOString(),
      refundedAt: this._refundedAt?.toISOString(),
      expiresAt: this._expiresAt?.toISOString(),
      isExpired: this.isExpired,
      metadata: this._metadata,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
