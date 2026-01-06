/**
 * Payment Repository Interface
 *
 * Defines the contract for Payment persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Payment, PaymentStatus } from '../aggregates/payment'
import { PaymentReference } from '../value-objects/payment-reference'

export interface PaymentFilterOptions {
  userId?: string
  status?: PaymentStatus | PaymentStatus[]
  email?: string
  minAmountKobo?: number
  maxAmountKobo?: number
  startDate?: Date
  endDate?: Date
  providerReference?: string
}

export interface PaymentSortOptions {
  field: 'initiatedAt' | 'completedAt' | 'amount' | 'status'
  direction: 'asc' | 'desc'
}

export interface PaginatedPayments {
  payments: Payment[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export class PaymentNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Payment', identifier)
  }
}

export class PaymentPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IPaymentRepository {
  /**
   * Find a payment by reference
   */
  findByReference(reference: PaymentReference): Promise<Result<Payment, PaymentNotFoundError>>

  /**
   * Find a payment by provider reference
   */
  findByProviderReference(providerReference: string): Promise<Result<Payment, PaymentNotFoundError>>

  /**
   * Find payments for a user
   */
  findByUserId(
    userId: string,
    options?: {
      filters?: PaymentFilterOptions
      sort?: PaymentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedPayments>

  /**
   * Find all payments (admin)
   */
  findAll(options?: {
    filters?: PaymentFilterOptions
    sort?: PaymentSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedPayments>

  /**
   * Find expired payments
   */
  findExpired(): Promise<Payment[]>

  /**
   * Check if payment exists
   */
  exists(reference: PaymentReference): Promise<boolean>

  /**
   * Check if provider reference already exists
   */
  existsByProviderReference(providerReference: string): Promise<boolean>

  /**
   * Save a new payment
   */
  save(payment: Payment): Promise<Result<void, PaymentPersistenceError>>

  /**
   * Update an existing payment
   */
  update(payment: Payment): Promise<Result<void, PaymentPersistenceError>>
}

