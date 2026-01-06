/**
 * Banking Repository Errors
 *
 * Domain-specific error types for banking repository operations.
 * These errors provide precise context for bank account-related failures.
 */

import { DomainError } from '@/domain/shared/types/result'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'

/**
 * Error codes for banking repository operations
 */
export const BankingErrorCodes = {
  BANK_ACCOUNT_NOT_FOUND: 'BANK_ACCOUNT_NOT_FOUND',
  BANK_ACCOUNT_PERSISTENCE_ERROR: 'BANK_ACCOUNT_PERSISTENCE_ERROR',
  BANK_ACCOUNT_VALIDATION_ERROR: 'BANK_ACCOUNT_VALIDATION_ERROR',
  BANK_ACCOUNT_ALREADY_LINKED: 'BANK_ACCOUNT_ALREADY_LINKED',
  BANK_ACCOUNT_DISCONNECTED: 'BANK_ACCOUNT_DISCONNECTED',
  BANK_ACCOUNT_REAUTH_REQUIRED: 'BANK_ACCOUNT_REAUTH_REQUIRED',
  BANK_STATEMENT_NOT_FOUND: 'BANK_STATEMENT_NOT_FOUND',
  BANK_STATEMENT_FETCH_FAILED: 'BANK_STATEMENT_FETCH_FAILED',
} as const

export type BankingErrorCode = (typeof BankingErrorCodes)[keyof typeof BankingErrorCodes]

/**
 * Bank Account Not Found Error
 *
 * Thrown when a bank account cannot be found.
 * Extends NotFoundError for backward compatibility.
 */
export class BankAccountNotFoundError extends NotFoundError {
  readonly accountId?: string
  readonly monoAccountId?: string
  readonly userId?: string

  constructor(id: string) {
    super('BankAccount', id)
    this.accountId = id
  }

  static byMonoAccountId(monoAccountId: string, userId: string): BankAccountNotFoundError {
    const error = new BankAccountNotFoundError(`mono:${monoAccountId}`)
    ;(error as { monoAccountId: string; userId: string }).monoAccountId = monoAccountId
    ;(error as { monoAccountId: string; userId: string }).userId = userId
    return error
  }
}

/**
 * Bank Account Persistence Error
 *
 * Thrown when a bank account save, update, or delete operation fails.
 * Extends DatabaseError for backward compatibility.
 */
export class BankAccountPersistenceError extends DatabaseError {
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly accountId?: string

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'query'; accountId?: string }
  ) {
    super(message, cause)
    this.operation = options?.operation ?? 'query'
    this.accountId = options?.accountId
  }
}

/**
 * Bank Account Validation Error
 *
 * Thrown when bank account data fails domain validation.
 */
export class BankAccountValidationError extends DomainError {
  readonly code = BankingErrorCodes.BANK_ACCOUNT_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown
  readonly constraint?: string

  constructor(message: string, options?: { field?: string; value?: unknown; constraint?: string }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
    this.constraint = options?.constraint
  }
}

/**
 * Bank Account Already Linked Error
 *
 * Thrown when attempting to link an account that's already linked.
 */
export class BankAccountAlreadyLinkedError extends DomainError {
  readonly code = BankingErrorCodes.BANK_ACCOUNT_ALREADY_LINKED
  readonly monoAccountId: string
  readonly userId: string

  constructor(monoAccountId: string, userId: string) {
    super(`Bank account ${monoAccountId} is already linked for user ${userId}`)
    this.monoAccountId = monoAccountId
    this.userId = userId
  }
}

/**
 * Bank Account Disconnected Error
 *
 * Thrown when attempting to use a disconnected bank account.
 */
export class BankAccountDisconnectedError extends DomainError {
  readonly code = BankingErrorCodes.BANK_ACCOUNT_DISCONNECTED
  readonly accountId: string
  readonly disconnectedAt?: Date

  constructor(accountId: string, disconnectedAt?: Date) {
    super(`Bank account ${accountId} is disconnected`)
    this.accountId = accountId
    this.disconnectedAt = disconnectedAt
  }
}

/**
 * Bank Account Reauth Required Error
 *
 * Thrown when bank account requires reauthorization.
 */
export class BankAccountReauthRequiredError extends DomainError {
  readonly code = BankingErrorCodes.BANK_ACCOUNT_REAUTH_REQUIRED
  readonly accountId: string
  readonly reason?: string

  constructor(accountId: string, reason?: string) {
    super(`Bank account ${accountId} requires reauthorization${reason ? `: ${reason}` : ''}`)
    this.accountId = accountId
    this.reason = reason
  }
}

/**
 * Bank Statement Not Found Error
 *
 * Thrown when a bank statement cannot be found.
 */
export class BankStatementNotFoundError extends DomainError {
  readonly code = BankingErrorCodes.BANK_STATEMENT_NOT_FOUND
  readonly statementId?: string
  readonly accountId?: string
  readonly period?: string

  constructor(options: { statementId?: string; accountId?: string; period?: string }) {
    const identifier = options.statementId
      ? `ID: ${options.statementId}`
      : options.accountId && options.period
        ? `Account: ${options.accountId}, Period: ${options.period}`
        : 'unknown'
    super(`Bank statement not found: ${identifier}`)
    this.statementId = options.statementId
    this.accountId = options.accountId
    this.period = options.period
  }
}

/**
 * Bank Statement Fetch Failed Error
 *
 * Thrown when fetching bank statement from provider fails.
 */
export class BankStatementFetchFailedError extends DomainError {
  readonly code = BankingErrorCodes.BANK_STATEMENT_FETCH_FAILED
  readonly accountId: string
  readonly period?: string
  readonly reason?: string
  readonly cause?: unknown

  constructor(
    accountId: string,
    options?: { period?: string; reason?: string; cause?: unknown }
  ) {
    super(
      `Failed to fetch bank statement for account ${accountId}${options?.period ? ` (period: ${options.period})` : ''}${options?.reason ? `: ${options.reason}` : ''}`
    )
    this.accountId = accountId
    this.period = options?.period
    this.reason = options?.reason
    this.cause = options?.cause
  }
}
