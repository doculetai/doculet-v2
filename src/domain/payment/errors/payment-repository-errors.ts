/**
 * Payment Repository Errors
 *
 * Domain-specific error types for payment repository operations.
 * Consolidates errors from all payment-related repositories:
 * - Payment
 * - Wallet
 * - Transaction
 * - Credit
 * - CreditPackage
 * - Subscription
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Error codes for payment repository operations
 */
export const PaymentErrorCodes = {
  // Payment errors
  PAYMENT_NOT_FOUND: 'PAYMENT_NOT_FOUND',
  PAYMENT_PERSISTENCE_ERROR: 'PAYMENT_PERSISTENCE_ERROR',
  PAYMENT_VALIDATION_ERROR: 'PAYMENT_VALIDATION_ERROR',
  PAYMENT_ALREADY_PROCESSED: 'PAYMENT_ALREADY_PROCESSED',
  PAYMENT_EXPIRED: 'PAYMENT_EXPIRED',

  // Wallet errors
  WALLET_NOT_FOUND: 'WALLET_NOT_FOUND',
  WALLET_PERSISTENCE_ERROR: 'WALLET_PERSISTENCE_ERROR',
  WALLET_VALIDATION_ERROR: 'WALLET_VALIDATION_ERROR',
  WALLET_INSUFFICIENT_FUNDS: 'WALLET_INSUFFICIENT_FUNDS',
  WALLET_FROZEN: 'WALLET_FROZEN',

  // Transaction errors
  TRANSACTION_NOT_FOUND: 'TRANSACTION_NOT_FOUND',
  TRANSACTION_PERSISTENCE_ERROR: 'TRANSACTION_PERSISTENCE_ERROR',
  TRANSACTION_VALIDATION_ERROR: 'TRANSACTION_VALIDATION_ERROR',
  TRANSACTION_DUPLICATE_REFERENCE: 'TRANSACTION_DUPLICATE_REFERENCE',

  // Credit errors
  CREDIT_NOT_FOUND: 'CREDIT_NOT_FOUND',
  CREDIT_PERSISTENCE_ERROR: 'CREDIT_PERSISTENCE_ERROR',
  CREDIT_VALIDATION_ERROR: 'CREDIT_VALIDATION_ERROR',
  CREDIT_INSUFFICIENT: 'CREDIT_INSUFFICIENT',
  CREDIT_EXPIRED: 'CREDIT_EXPIRED',

  // Credit Package errors
  CREDIT_PACKAGE_NOT_FOUND: 'CREDIT_PACKAGE_NOT_FOUND',
  CREDIT_PACKAGE_PERSISTENCE_ERROR: 'CREDIT_PACKAGE_PERSISTENCE_ERROR',
  CREDIT_PACKAGE_VALIDATION_ERROR: 'CREDIT_PACKAGE_VALIDATION_ERROR',
  CREDIT_PACKAGE_INACTIVE: 'CREDIT_PACKAGE_INACTIVE',

  // Subscription errors
  SUBSCRIPTION_NOT_FOUND: 'SUBSCRIPTION_NOT_FOUND',
  SUBSCRIPTION_PERSISTENCE_ERROR: 'SUBSCRIPTION_PERSISTENCE_ERROR',
  SUBSCRIPTION_VALIDATION_ERROR: 'SUBSCRIPTION_VALIDATION_ERROR',
  SUBSCRIPTION_ALREADY_ACTIVE: 'SUBSCRIPTION_ALREADY_ACTIVE',
  SUBSCRIPTION_CANCELLED: 'SUBSCRIPTION_CANCELLED',
  SUBSCRIPTION_EXPIRED: 'SUBSCRIPTION_EXPIRED',
} as const

export type PaymentErrorCode = (typeof PaymentErrorCodes)[keyof typeof PaymentErrorCodes]

// ============================================================================
// Credit Errors
// ============================================================================

/**
 * Credit Not Found Error
 *
 * Thrown when a credit record cannot be found.
 */
export class CreditNotFoundError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_NOT_FOUND
  readonly creditId?: string
  readonly userId?: string

  constructor(options: { creditId?: string; userId?: string }) {
    const identifier = options.creditId
      ? `ID: ${options.creditId}`
      : options.userId
        ? `User ID: ${options.userId}`
        : 'unknown identifier'
    super(`Credit not found for ${identifier}`)
    this.creditId = options.creditId
    this.userId = options.userId
  }
}

/**
 * Credit Persistence Error
 *
 * Thrown when a credit save, update, or delete operation fails.
 */
export class CreditPersistenceError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly creditId?: string
  readonly cause?: unknown

  constructor(
    operation: 'save' | 'update' | 'delete' | 'query',
    message: string,
    options?: { creditId?: string; cause?: unknown }
  ) {
    super(`Credit ${operation} failed: ${message}`)
    this.operation = operation
    this.creditId = options?.creditId
    this.cause = options?.cause
  }
}

/**
 * Credit Validation Error
 *
 * Thrown when credit data fails domain validation.
 */
export class CreditValidationError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Credit Insufficient Error
 *
 * Thrown when user doesn't have enough credits for an operation.
 */
export class CreditInsufficientError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_INSUFFICIENT
  readonly userId: string
  readonly required: number
  readonly available: number

  constructor(userId: string, required: number, available: number) {
    super(`Insufficient credits for user ${userId}: required ${required}, available ${available}`)
    this.userId = userId
    this.required = required
    this.available = available
  }
}

/**
 * Credit Expired Error
 *
 * Thrown when attempting to use expired credits.
 */
export class CreditExpiredError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_EXPIRED
  readonly creditId: string
  readonly expiredAt: Date

  constructor(creditId: string, expiredAt: Date) {
    super(`Credit ${creditId} expired at ${expiredAt.toISOString()}`)
    this.creditId = creditId
    this.expiredAt = expiredAt
  }
}

// ============================================================================
// Credit Package Errors
// ============================================================================

/**
 * Credit Package Not Found Error
 *
 * Thrown when a credit package cannot be found.
 */
export class CreditPackageNotFoundError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_PACKAGE_NOT_FOUND
  readonly packageId: string

  constructor(packageId: string) {
    super(`Credit package not found: ${packageId}`)
    this.packageId = packageId
  }
}

/**
 * Credit Package Persistence Error
 *
 * Thrown when a credit package save, update, or delete operation fails.
 */
export class CreditPackagePersistenceError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_PACKAGE_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly packageId?: string
  readonly cause?: unknown

  constructor(
    operation: 'save' | 'update' | 'delete' | 'query',
    message: string,
    options?: { packageId?: string; cause?: unknown }
  ) {
    super(`Credit package ${operation} failed: ${message}`)
    this.operation = operation
    this.packageId = options?.packageId
    this.cause = options?.cause
  }
}

/**
 * Credit Package Validation Error
 *
 * Thrown when credit package data fails domain validation.
 */
export class CreditPackageValidationError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_PACKAGE_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Credit Package Inactive Error
 *
 * Thrown when attempting to use an inactive credit package.
 */
export class CreditPackageInactiveError extends DomainError {
  readonly code = PaymentErrorCodes.CREDIT_PACKAGE_INACTIVE
  readonly packageId: string

  constructor(packageId: string) {
    super(`Credit package ${packageId} is inactive and cannot be purchased`)
    this.packageId = packageId
  }
}

/**
 * Union type for all credit repository errors
 */
export type CreditRepositoryError = CreditNotFoundError | CreditPersistenceError

/**
 * Union type for all credit package repository errors
 */
export type CreditPackageRepositoryError = CreditPackageNotFoundError | CreditPackagePersistenceError

// ============================================================================
// Re-export existing repository errors for consistency
// These are already defined in individual repository files but we provide
// validation error types and additional errors here.
// ============================================================================

/**
 * Payment Validation Error
 *
 * Thrown when payment data fails domain validation.
 */
export class PaymentValidationError extends DomainError {
  readonly code = PaymentErrorCodes.PAYMENT_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Payment Already Processed Error
 *
 * Thrown when attempting to process an already-processed payment.
 */
export class PaymentAlreadyProcessedError extends DomainError {
  readonly code = PaymentErrorCodes.PAYMENT_ALREADY_PROCESSED
  readonly paymentReference: string
  readonly currentStatus: string

  constructor(paymentReference: string, currentStatus: string) {
    super(`Payment ${paymentReference} has already been processed (status: ${currentStatus})`)
    this.paymentReference = paymentReference
    this.currentStatus = currentStatus
  }
}

/**
 * Payment Expired Error
 *
 * Thrown when attempting to process an expired payment.
 */
export class PaymentExpiredError extends DomainError {
  readonly code = PaymentErrorCodes.PAYMENT_EXPIRED
  readonly paymentReference: string
  readonly expiredAt: Date

  constructor(paymentReference: string, expiredAt: Date) {
    super(`Payment ${paymentReference} expired at ${expiredAt.toISOString()}`)
    this.paymentReference = paymentReference
    this.expiredAt = expiredAt
  }
}

/**
 * Wallet Validation Error
 *
 * Thrown when wallet data fails domain validation.
 */
export class WalletValidationError extends DomainError {
  readonly code = PaymentErrorCodes.WALLET_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Wallet Insufficient Funds Error
 *
 * Thrown when wallet doesn't have enough funds.
 */
export class WalletInsufficientFundsError extends DomainError {
  readonly code = PaymentErrorCodes.WALLET_INSUFFICIENT_FUNDS
  readonly walletId: string
  readonly required: number
  readonly available: number

  constructor(walletId: string, required: number, available: number) {
    super(
      `Insufficient funds in wallet ${walletId}: required ${required} kobo, available ${available} kobo`
    )
    this.walletId = walletId
    this.required = required
    this.available = available
  }
}

/**
 * Wallet Frozen Error
 *
 * Thrown when attempting to transact on a frozen wallet.
 */
export class WalletFrozenError extends DomainError {
  readonly code = PaymentErrorCodes.WALLET_FROZEN
  readonly walletId: string
  readonly reason?: string

  constructor(walletId: string, reason?: string) {
    super(`Wallet ${walletId} is frozen${reason ? `: ${reason}` : ''}`)
    this.walletId = walletId
    this.reason = reason
  }
}

/**
 * Transaction Validation Error
 *
 * Thrown when transaction data fails domain validation.
 */
export class TransactionValidationError extends DomainError {
  readonly code = PaymentErrorCodes.TRANSACTION_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Transaction Duplicate Reference Error
 *
 * Thrown when a transaction with the same reference already exists.
 */
export class TransactionDuplicateReferenceError extends DomainError {
  readonly code = PaymentErrorCodes.TRANSACTION_DUPLICATE_REFERENCE
  readonly reference: string

  constructor(reference: string) {
    super(`Transaction with reference ${reference} already exists`)
    this.reference = reference
  }
}

/**
 * Subscription Validation Error
 *
 * Thrown when subscription data fails domain validation.
 */
export class SubscriptionValidationError extends DomainError {
  readonly code = PaymentErrorCodes.SUBSCRIPTION_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Subscription Already Active Error
 *
 * Thrown when user already has an active subscription.
 */
export class SubscriptionAlreadyActiveError extends DomainError {
  readonly code = PaymentErrorCodes.SUBSCRIPTION_ALREADY_ACTIVE
  readonly userId: string
  readonly existingSubscriptionId: string

  constructor(userId: string, existingSubscriptionId: string) {
    super(`User ${userId} already has an active subscription: ${existingSubscriptionId}`)
    this.userId = userId
    this.existingSubscriptionId = existingSubscriptionId
  }
}

/**
 * Subscription Cancelled Error
 *
 * Thrown when attempting to perform operations on a cancelled subscription.
 */
export class SubscriptionCancelledError extends DomainError {
  readonly code = PaymentErrorCodes.SUBSCRIPTION_CANCELLED
  readonly subscriptionId: string
  readonly cancelledAt: Date

  constructor(subscriptionId: string, cancelledAt: Date) {
    super(`Subscription ${subscriptionId} was cancelled at ${cancelledAt.toISOString()}`)
    this.subscriptionId = subscriptionId
    this.cancelledAt = cancelledAt
  }
}

/**
 * Subscription Expired Error
 *
 * Thrown when subscription has expired.
 */
export class SubscriptionExpiredError extends DomainError {
  readonly code = PaymentErrorCodes.SUBSCRIPTION_EXPIRED
  readonly subscriptionId: string
  readonly expiredAt: Date

  constructor(subscriptionId: string, expiredAt: Date) {
    super(`Subscription ${subscriptionId} expired at ${expiredAt.toISOString()}`)
    this.subscriptionId = subscriptionId
    this.expiredAt = expiredAt
  }
}
