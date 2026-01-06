/**
 * Wallet Aggregate Root
 *
 * Manages the user's credit wallet including balance, reservations, and free quota.
 *
 * Invariants:
 * - Balance cannot go negative
 * - Reserved credits cannot exceed available balance at time of reservation
 * - Only active wallets can process transactions
 * - Free verification quota resets monthly
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'
import { WalletId } from '../value-objects/wallet-id'
import { CreditAmount } from '../value-objects/credit-amount'
import { CreditBalance } from '../value-objects/credit-balance'
import { TransactionTypeValue } from '../value-objects/transaction-type'
import { FreeVerificationQuota } from '../entities/free-verification-quota'
import { CreditReservation, CreditReservationOperationType } from '../entities/credit-reservation'
import {
  WalletCreatedEvent,
  WalletFundedEvent,
  WalletDebitedEvent,
  CreditsReservedEvent,
  ReservationCompletedEvent,
  ReservationCancelledEvent,
  FreeVerificationUsedEvent,
  FreeVerificationQuotaResetEvent,
  InsufficientCreditsEvent,
  WalletFrozenEvent,
  WalletUnfrozenEvent,
} from '../events/wallet-events'

// ============================================================================
// Types
// ============================================================================

export type WalletStatus = 'active' | 'frozen' | 'closed'

interface CreateWalletProps {
  userId: UserId
  initialBalanceKobo?: number
}

interface ReconstitutedWalletProps {
  id: WalletId
  userId: UserId
  balance: CreditBalance
  status: WalletStatus
  freeVerificationQuota: FreeVerificationQuota
  reservations: CreditReservation[]
  frozenReason?: string
  frozenAt?: Date
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Wallet Aggregate
// ============================================================================

export class Wallet extends AggregateRoot<WalletId> {
  private _userId: UserId
  private _balance: CreditBalance
  private _status: WalletStatus
  private _freeVerificationQuota: FreeVerificationQuota
  private _reservations: CreditReservation[]
  private _frozenReason?: string
  private _frozenAt?: Date
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Wallet'
  }

  private constructor(
    id: WalletId,
    props: {
      userId: UserId
      balance: CreditBalance
      status: WalletStatus
      freeVerificationQuota: FreeVerificationQuota
      reservations: CreditReservation[]
      frozenReason?: string
      frozenAt?: Date
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._userId = props.userId
    this._balance = props.balance
    this._status = props.status
    this._freeVerificationQuota = props.freeVerificationQuota
    this._reservations = props.reservations
    this._frozenReason = props.frozenReason
    this._frozenAt = props.frozenAt
    this._auditInfo = props.auditInfo
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get userId(): UserId {
    return this._userId
  }

  get balance(): CreditBalance {
    return this._balance
  }

  get status(): WalletStatus {
    return this._status
  }

  get freeVerificationQuota(): FreeVerificationQuota {
    return this._freeVerificationQuota
  }

  get reservations(): readonly CreditReservation[] {
    return this._reservations
  }

  get activeReservations(): readonly CreditReservation[] {
    return this._reservations.filter(r => r.isActive())
  }

  get frozenReason(): string | undefined {
    return this._frozenReason
  }

  get frozenAt(): Date | undefined {
    return this._frozenAt
  }

  get auditInfo(): AuditInfo {
    return { ...this._auditInfo }
  }

  get isActive(): boolean {
    return this._status === 'active'
  }

  get isFrozen(): boolean {
    return this._status === 'frozen'
  }

  get availableBalance(): CreditAmount {
    return this._balance.available
  }

  get totalBalance(): CreditAmount {
    return this._balance.total
  }

  get reservedBalance(): CreditAmount {
    return this._balance.reserved
  }

  get hasFreeVerificationsRemaining(): boolean {
    return this._freeVerificationQuota.canUse()
  }

  get freeVerificationsRemaining(): number {
    return this._freeVerificationQuota.remaining
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  static create(props: CreateWalletProps): Result<Wallet, ValidationError> {
    const id = WalletId.generate()
    const auditInfo = createAuditInfo(props.userId.value)

    const initialAmount = props.initialBalanceKobo
      ? CreditAmount.create(props.initialBalanceKobo)
      : Result.ok(CreditAmount.zero())

    if (!Result.isOk(initialAmount)) {
      return Result.fail(initialAmount.error)
    }

    const balance = CreditBalance.withInitialBalance(initialAmount.value)

    const wallet = new Wallet(id, {
      userId: props.userId,
      balance,
      status: 'active',
      freeVerificationQuota: FreeVerificationQuota.create(),
      reservations: [],
      auditInfo,
    })

    wallet.addDomainEvent(
      new WalletCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Wallet',
        version: 0,
        userId: props.userId.value,
        initialBalanceKobo: initialAmount.value.kobo,
      })
    )

    return Result.ok(wallet)
  }

  static reconstitute(props: ReconstitutedWalletProps): Wallet {
    return new Wallet(
      props.id,
      {
        userId: props.userId,
        balance: props.balance,
        status: props.status,
        freeVerificationQuota: props.freeVerificationQuota,
        reservations: props.reservations,
        frozenReason: props.frozenReason,
        frozenAt: props.frozenAt,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // ============================================================================
  // Commands - Funding
  // ============================================================================

  /**
   * Add credits to the wallet (from payment, refund, etc.)
   */
  fundWallet(
    amountKobo: number,
    source: string,
    transactionId: string
  ): Result<void, ValidationError> {
    if (!this.isActive) {
      return Result.fail(
        new ValidationError('Wallet', `Cannot fund wallet: wallet is ${this._status}`)
      )
    }

    const amountResult = CreditAmount.create(amountKobo)
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    this._balance = this._balance.addCredits(amountResult.value)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new WalletFundedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        amountKobo,
        source,
        transactionId,
        newBalanceKobo: this._balance.available.kobo,
      })
    )

    return Result.ok(undefined)
  }

  // ============================================================================
  // Commands - Debiting
  // ============================================================================

  /**
   * Debit credits from the wallet (direct spend).
   */
  debitWallet(
    amountKobo: number,
    reason: string,
    transactionType: TransactionTypeValue,
    transactionId: string
  ): Result<void, ValidationError> {
    if (!this.isActive) {
      return Result.fail(
        new ValidationError('Wallet', `Cannot debit wallet: wallet is ${this._status}`)
      )
    }

    const amountResult = CreditAmount.create(amountKobo)
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    const amount = amountResult.value

    if (!this._balance.canAfford(amount)) {
      this.addDomainEvent(
        new InsufficientCreditsEvent({
          aggregateId: this._id.value,
          aggregateType: 'Wallet',
          version: this.version,
          userId: this._userId.value,
          requestedKobo: amountKobo,
          availableKobo: this._balance.available.kobo,
          operation: reason,
        })
      )
      return Result.fail(
        new ValidationError(
          'Wallet',
          `Insufficient credits. Available: ${this._balance.available.formattedCredits}, Requested: ${amount.formattedCredits}`
        )
      )
    }

    const deductResult = this._balance.deductCredits(amount)
    if (!Result.isOk(deductResult)) {
      return Result.fail(deductResult.error)
    }

    this._balance = deductResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new WalletDebitedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        amountKobo,
        reason,
        transactionType,
        transactionId,
        newBalanceKobo: this._balance.available.kobo,
      })
    )

    return Result.ok(undefined)
  }

  // ============================================================================
  // Commands - Reservations
  // ============================================================================

  /**
   * Reserve credits for a pending operation.
   */
  reserveCredits(
    amountKobo: number,
    reason: string,
    operationType: CreditReservationOperationType,
    referenceId?: string,
    expiryMinutes?: number
  ): Result<string, ValidationError> {
    if (!this.isActive) {
      return Result.fail(
        new ValidationError('Wallet', `Cannot reserve credits: wallet is ${this._status}`)
      )
    }

    const amountResult = CreditAmount.create(amountKobo)
    if (!Result.isOk(amountResult)) {
      return Result.fail(amountResult.error)
    }

    const amount = amountResult.value

    if (!this._balance.canAfford(amount)) {
      this.addDomainEvent(
        new InsufficientCreditsEvent({
          aggregateId: this._id.value,
          aggregateType: 'Wallet',
          version: this.version,
          userId: this._userId.value,
          requestedKobo: amountKobo,
          availableKobo: this._balance.available.kobo,
          operation: reason,
        })
      )
      return Result.fail(
        new ValidationError(
          'Wallet',
          `Cannot reserve: insufficient credits. Available: ${this._balance.available.formattedCredits}`
        )
      )
    }

    const reserveResult = this._balance.reserveCredits(amount)
    if (!Result.isOk(reserveResult)) {
      return Result.fail(reserveResult.error)
    }

    this._balance = reserveResult.value

    const reservation = CreditReservation.create({
      amount,
      reason,
      operationType,
      referenceId,
      expiryMinutes,
    })

    this._reservations.push(reservation)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new CreditsReservedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        amountKobo,
        reservationId: reservation.reservationId,
        reason,
        operationType,
        expiresAt: reservation.expiresAt.toISOString(),
      })
    )

    return Result.ok(reservation.reservationId)
  }

  /**
   * Complete a reservation (convert reserved credits to spent).
   */
  completeReservation(
    reservationId: string,
    transactionId: string
  ): Result<void, ValidationError> {
    const reservationIndex = this._reservations.findIndex(
      r => r.matchesReservationId(reservationId)
    )

    if (reservationIndex === -1) {
      return Result.fail(
        new ValidationError('Wallet', `Reservation not found: ${reservationId}`)
      )
    }

    const reservation = this._reservations[reservationIndex]
    if (!reservation) {
      return Result.fail(
        new ValidationError('Wallet', `Reservation not found: ${reservationId}`)
      )
    }

    if (reservation.isExpired()) {
      return Result.fail(
        new ValidationError('Wallet', `Reservation has expired: ${reservationId}`)
      )
    }

    const completeResult = this._balance.completeReservation(reservation.amount)
    if (!Result.isOk(completeResult)) {
      return Result.fail(completeResult.error)
    }

    this._balance = completeResult.value
    this._reservations.splice(reservationIndex, 1)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new ReservationCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        reservationId,
        amountKobo: reservation.amount.kobo,
        transactionId,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Cancel a reservation (return reserved credits to available).
   */
  cancelReservation(
    reservationId: string,
    reason: string
  ): Result<void, ValidationError> {
    const reservationIndex = this._reservations.findIndex(
      r => r.matchesReservationId(reservationId)
    )

    if (reservationIndex === -1) {
      return Result.fail(
        new ValidationError('Wallet', `Reservation not found: ${reservationId}`)
      )
    }

    const reservation = this._reservations[reservationIndex]
    if (!reservation) {
      return Result.fail(
        new ValidationError('Wallet', `Reservation not found: ${reservationId}`)
      )
    }

    const cancelResult = this._balance.cancelReservation(reservation.amount)
    if (!Result.isOk(cancelResult)) {
      return Result.fail(cancelResult.error)
    }

    this._balance = cancelResult.value
    this._reservations.splice(reservationIndex, 1)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new ReservationCancelledEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        reservationId,
        amountKobo: reservation.amount.kobo,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Cancel expired reservations (called periodically).
   */
  cancelExpiredReservations(): void {
    const expired = this._reservations.filter(r => r.isExpired())

    for (const reservation of expired) {
      this.cancelReservation(reservation.reservationId, 'Reservation expired')
    }
  }

  // ============================================================================
  // Commands - Free Verifications
  // ============================================================================

  /**
   * Use a free verification (if available).
   */
  useFreeVerification(verificationId: string): Result<void, ValidationError> {
    if (!this.isActive) {
      return Result.fail(
        new ValidationError('Wallet', `Cannot use free verification: wallet is ${this._status}`)
      )
    }

    // Reset quota if period expired
    if (this._freeVerificationQuota.isExpired()) {
      this.resetFreeVerificationQuota()
    }

    const useResult = this._freeVerificationQuota.use()
    if (!Result.isOk(useResult)) {
      return Result.fail(useResult.error)
    }

    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new FreeVerificationUsedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        verificationId,
        usedCount: this._freeVerificationQuota.usedCount,
        remainingCount: this._freeVerificationQuota.remaining,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Reset the free verification quota (for new billing period).
   */
  resetFreeVerificationQuota(): void {
    const newQuota = this._freeVerificationQuota.reset()
    this._freeVerificationQuota = newQuota
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new FreeVerificationQuotaResetEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        newPeriodStart: newQuota.periodStart.toISOString(),
        newPeriodEnd: newQuota.periodEnd.toISOString(),
        maxAllowed: newQuota.maxAllowed,
      })
    )
  }

  // ============================================================================
  // Commands - Status Management
  // ============================================================================

  /**
   * Freeze the wallet (suspends all operations).
   */
  freeze(reason: string, frozenBy?: string): Result<void, InvalidStateTransitionError> {
    if (this._status === 'frozen') {
      return Result.fail(
        new InvalidStateTransitionError('frozen', 'frozen', 'Wallet is already frozen')
      )
    }

    if (this._status === 'closed') {
      return Result.fail(
        new InvalidStateTransitionError('closed', 'frozen', 'Cannot freeze closed wallet')
      )
    }

    this._status = 'frozen'
    this._frozenReason = reason
    this._frozenAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, frozenBy)

    this.addDomainEvent(
      new WalletFrozenEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        reason,
        frozenBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Unfreeze the wallet (resumes operations).
   */
  unfreeze(unfrozenBy?: string): Result<void, InvalidStateTransitionError> {
    if (this._status !== 'frozen') {
      return Result.fail(
        new InvalidStateTransitionError(this._status, 'active', 'Wallet is not frozen')
      )
    }

    this._status = 'active'
    this._frozenReason = undefined
    this._frozenAt = undefined
    this._auditInfo = updateAuditInfo(this._auditInfo, unfrozenBy)

    this.addDomainEvent(
      new WalletUnfrozenEvent({
        aggregateId: this._id.value,
        aggregateType: 'Wallet',
        version: this.version,
        userId: this._userId.value,
        unfrozenBy,
      })
    )

    return Result.ok(undefined)
  }

  // ============================================================================
  // Queries
  // ============================================================================

  /**
   * Check if user can afford an operation.
   */
  canAfford(amountKobo: number): boolean {
    const amountResult = CreditAmount.create(amountKobo)
    if (!Result.isOk(amountResult)) return false
    return this._balance.canAfford(amountResult.value)
  }

  /**
   * Check if user can use free verification or has credits.
   */
  canVerify(costKobo: number): { canProceed: boolean; useFree: boolean } {
    if (this.hasFreeVerificationsRemaining) {
      return { canProceed: true, useFree: true }
    }
    return { canProceed: this.canAfford(costKobo), useFree: false }
  }

  /**
   * Find reservation by ID.
   */
  findReservation(reservationId: string): CreditReservation | undefined {
    return this._reservations.find(r => r.matchesReservationId(reservationId))
  }

  /**
   * Find reservation by reference ID.
   */
  findReservationByReference(referenceId: string): CreditReservation | undefined {
    return this._reservations.find(r => r.matchesReferenceId(referenceId))
  }

  /**
   * Get total reserved amount.
   */
  getTotalReservedKobo(): number {
    return this._reservations
      .filter(r => r.isActive())
      .reduce((sum, r) => sum + r.amount.kobo, 0)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId.value,
      balance: this._balance.toJSON(),
      status: this._status,
      freeVerificationQuota: this._freeVerificationQuota.toJSON(),
      reservationCount: this._reservations.length,
      activeReservationCount: this.activeReservations.length,
      totalReservedKobo: this.getTotalReservedKobo(),
      frozenReason: this._frozenReason,
      frozenAt: this._frozenAt?.toISOString(),
      isActive: this.isActive,
      isFrozen: this.isFrozen,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
