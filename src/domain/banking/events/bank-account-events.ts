/**
 * Bank Account Domain Events
 *
 * Events emitted by the BankAccount aggregate.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { BankAccountStatusType } from '../value-objects/bank-account-status'

interface BankAccountEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Bank account linked event
 */
export class BankAccountLinkedEvent extends BaseDomainEvent {
  readonly eventType = 'bank_account.linked' as const
  readonly userId: string
  readonly monoAccountId: string
  readonly bankName: string
  readonly accountNumberMasked: string

  constructor(
    props: BankAccountEventProps & {
      userId: string
      monoAccountId: string
      bankName: string
      accountNumberMasked: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.monoAccountId = props.monoAccountId
    this.bankName = props.bankName
    this.accountNumberMasked = props.accountNumberMasked
  }
}

/**
 * Bank account synced event
 */
export class BankAccountSyncedEvent extends BaseDomainEvent {
  readonly eventType = 'bank_account.synced' as const
  readonly userId: string
  readonly balanceAmountSmallestUnit: number
  readonly currency: string

  constructor(
    props: BankAccountEventProps & {
      userId: string
      balanceAmountSmallestUnit: number
      currency: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.balanceAmountSmallestUnit = props.balanceAmountSmallestUnit
    this.currency = props.currency
  }
}

/**
 * Bank account disconnected event
 */
export class BankAccountDisconnectedEvent extends BaseDomainEvent {
  readonly eventType = 'bank_account.disconnected' as const
  readonly userId: string
  readonly reason?: string

  constructor(
    props: BankAccountEventProps & {
      userId: string
      reason?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.reason = props.reason
  }
}

/**
 * Bank account reauth required event
 */
export class BankAccountReauthRequiredEvent extends BaseDomainEvent {
  readonly eventType = 'bank_account.reauth_required' as const
  readonly userId: string

  constructor(
    props: BankAccountEventProps & {
      userId: string
    }
  ) {
    super(props)
    this.userId = props.userId
  }
}

/**
 * Bank statement fetched event
 */
export class BankStatementFetchedEvent extends BaseDomainEvent {
  readonly eventType = 'bank_account.statement_fetched' as const
  readonly userId: string
  readonly statementId: string
  readonly startDate: string
  readonly endDate: string
  readonly transactionCount: number

  constructor(
    props: BankAccountEventProps & {
      userId: string
      statementId: string
      startDate: string
      endDate: string
      transactionCount: number
    }
  ) {
    super(props)
    this.userId = props.userId
    this.statementId = props.statementId
    this.startDate = props.startDate
    this.endDate = props.endDate
    this.transactionCount = props.transactionCount
  }
}

/**
 * Bank account status changed event
 */
export class BankAccountStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'bank_account.status_changed' as const
  readonly previousStatus: BankAccountStatusType
  readonly newStatus: BankAccountStatusType

  constructor(
    props: BankAccountEventProps & {
      previousStatus: BankAccountStatusType
      newStatus: BankAccountStatusType
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
  }
}
