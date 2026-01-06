/**
 * BankAccount Aggregate Root
 *
 * Manages the lifecycle of a linked bank account via Mono.
 *
 * Invariants:
 * - Account must have a valid Mono account ID
 * - Only active accounts can fetch statements
 * - Status transitions must follow the state machine
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { BankAccountId } from '../value-objects/bank-account-id'
import { MonoAccountId } from '../value-objects/mono-account-id'
import { BankAccountStatus } from '../value-objects/bank-account-status'
import { BankCode } from '../value-objects/bank-code'
import { MaskedAccountNumber } from '../value-objects/masked-account-number'
import { AccountBalance } from '../value-objects/account-balance'
import { BankStatement } from '../entities/bank-statement'
import {
  BankAccountLinkedEvent,
  BankAccountSyncedEvent,
  BankAccountDisconnectedEvent,
  BankAccountReauthRequiredEvent,
  BankStatementFetchedEvent,
  BankAccountStatusChangedEvent,
} from '../events/bank-account-events'

interface CreateBankAccountProps {
  userId: UserId
  monoAccountId: MonoAccountId
  accountName: string
  accountNumberMasked: MaskedAccountNumber
  bankName: string
  bankCode: BankCode
  accountType: string
  currency: string
  balance?: AccountBalance
}

interface ReconstitutedBankAccountProps {
  id: BankAccountId
  userId: UserId
  monoAccountId: MonoAccountId
  accountName: string
  accountNumberMasked: MaskedAccountNumber
  bankName: string
  bankCode: BankCode
  accountType: string
  currency: string
  status: BankAccountStatus
  balance: AccountBalance | null
  statements: BankStatement[]
  lastSyncedAt: Date | null
  auditInfo: AuditInfo
  version: number
}

export class BankAccount extends AggregateRoot<BankAccountId> {
  private _userId: UserId
  private _monoAccountId: MonoAccountId
  private _accountName: string
  private _accountNumberMasked: MaskedAccountNumber
  private _bankName: string
  private _bankCode: BankCode
  private _accountType: string
  private _currency: string
  private _status: BankAccountStatus
  private _balance: AccountBalance | null
  private _statements: BankStatement[]
  private _lastSyncedAt: Date | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'BankAccount'
  }

  private constructor(
    id: BankAccountId,
    props: {
      userId: UserId
      monoAccountId: MonoAccountId
      accountName: string
      accountNumberMasked: MaskedAccountNumber
      bankName: string
      bankCode: BankCode
      accountType: string
      currency: string
      status: BankAccountStatus
      balance: AccountBalance | null
      statements: BankStatement[]
      lastSyncedAt: Date | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._userId = props.userId
    this._monoAccountId = props.monoAccountId
    this._accountName = props.accountName
    this._accountNumberMasked = props.accountNumberMasked
    this._bankName = props.bankName
    this._bankCode = props.bankCode
    this._accountType = props.accountType
    this._currency = props.currency
    this._status = props.status
    this._balance = props.balance
    this._statements = props.statements
    this._lastSyncedAt = props.lastSyncedAt
    this._auditInfo = props.auditInfo
  }

  // Getters
  get userId(): UserId { return this._userId }
  get monoAccountId(): MonoAccountId { return this._monoAccountId }
  get accountName(): string { return this._accountName }
  get accountNumberMasked(): MaskedAccountNumber { return this._accountNumberMasked }
  get bankName(): string { return this._bankName }
  get bankCode(): BankCode { return this._bankCode }
  get accountType(): string { return this._accountType }
  get currency(): string { return this._currency }
  get status(): BankAccountStatus { return this._status }
  get balance(): AccountBalance | null { return this._balance }
  get statements(): readonly BankStatement[] { return this._statements }
  get lastSyncedAt(): Date | null { return this._lastSyncedAt }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isActive(): boolean {
    return this._status.isActive()
  }

  get canFetch(): boolean {
    return this._status.canFetch
  }

  get needsReauth(): boolean {
    return this._status.isReauthRequired()
  }

  get displayName(): string {
    return `${this._bankName} ${this._accountNumberMasked.display}`
  }

  // Factory Methods
  static create(props: CreateBankAccountProps): Result<BankAccount, ValidationError> {
    const id = BankAccountId.generate()
    const auditInfo = createAuditInfo(props.userId.value)

    const account = new BankAccount(id, {
      userId: props.userId,
      monoAccountId: props.monoAccountId,
      accountName: props.accountName,
      accountNumberMasked: props.accountNumberMasked,
      bankName: props.bankName,
      bankCode: props.bankCode,
      accountType: props.accountType,
      currency: props.currency,
      status: BankAccountStatus.active(),
      balance: props.balance ?? null,
      statements: [],
      lastSyncedAt: new Date(),
      auditInfo,
    })

    account.addDomainEvent(
      new BankAccountLinkedEvent({
        aggregateId: id.value,
        aggregateType: 'BankAccount',
        version: 0,
        userId: props.userId.value,
        monoAccountId: props.monoAccountId.value,
        bankName: props.bankName,
        accountNumberMasked: props.accountNumberMasked.value,
      })
    )

    return Result.ok(account)
  }

  static reconstitute(props: ReconstitutedBankAccountProps): BankAccount {
    return new BankAccount(
      props.id,
      {
        userId: props.userId,
        monoAccountId: props.monoAccountId,
        accountName: props.accountName,
        accountNumberMasked: props.accountNumberMasked,
        bankName: props.bankName,
        bankCode: props.bankCode,
        accountType: props.accountType,
        currency: props.currency,
        status: props.status,
        balance: props.balance,
        statements: props.statements,
        lastSyncedAt: props.lastSyncedAt,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // Commands
  syncBalance(balance: AccountBalance): void {
    this._balance = balance
    this._lastSyncedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new BankAccountSyncedEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        userId: this._userId.value,
        balanceAmountSmallestUnit: balance.amountInSmallestUnit,
        currency: balance.currency,
      })
    )
  }

  addStatement(statement: BankStatement): Result<void, GenericDomainError> {
    if (!this.canFetch) {
      return Result.fail(
        new GenericDomainError('BankAccount', `Cannot fetch statement: account status is ${this._status.value}`)
      )
    }

    this._statements.push(statement)
    this._lastSyncedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new BankStatementFetchedEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        userId: this._userId.value,
        statementId: statement.id.value,
        startDate: statement.startDate.toISOString(),
        endDate: statement.endDate.toISOString(),
        transactionCount: statement.transactionCount,
      })
    )

    return Result.ok(undefined)
  }

  markReauthRequired(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(BankAccountStatus.reauthRequired())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new BankAccountStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new BankAccountReauthRequiredEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        userId: this._userId.value,
      })
    )

    return Result.ok(undefined)
  }

  reauthorize(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(BankAccountStatus.active())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._lastSyncedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new BankAccountStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    return Result.ok(undefined)
  }

  disconnect(reason?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(BankAccountStatus.disconnected())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, this._userId.value)

    this.addDomainEvent(
      new BankAccountStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new BankAccountDisconnectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        userId: this._userId.value,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  markError(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(BankAccountStatus.error())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new BankAccountStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'BankAccount',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    return Result.ok(undefined)
  }

  // Queries
  getLatestStatement(): BankStatement | null {
    if (this._statements.length === 0) return null
    return this._statements[this._statements.length - 1] ?? null
  }

  getStatementsInRange(start: Date, end: Date): BankStatement[] {
    return this._statements.filter(s =>
      s.endDate >= start && s.startDate <= end
    )
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      userId: this._userId.value,
      monoAccountId: this._monoAccountId.value,
      accountName: this._accountName,
      accountNumberMasked: this._accountNumberMasked.value,
      bankName: this._bankName,
      bankCode: this._bankCode.toJSON(),
      accountType: this._accountType,
      currency: this._currency,
      status: this._status.value,
      balance: this._balance?.toJSON() ?? null,
      statementCount: this._statements.length,
      lastSyncedAt: this._lastSyncedAt?.toISOString() ?? null,
      isActive: this.isActive,
      canFetch: this.canFetch,
      needsReauth: this.needsReauth,
      displayName: this.displayName,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
