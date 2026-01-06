/**
 * Credit Repository Interface
 *
 * Defines the contract for persisting and retrieving Credit aggregates.
 * Implementation lives in Infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { Credit } from '../aggregates/credit'
import { CreditId } from '../value-objects/credit-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { type CreditRepositoryError } from '../errors/payment-repository-errors'

export interface ICreditRepository {
  /**
   * Find credit by ID
   */
  findById(id: CreditId): Promise<Result<Credit | null, CreditRepositoryError>>

  /**
   * Find all credits for a user
   */
  findByUserId(userId: UserId): Promise<Result<Credit[], CreditRepositoryError>>

  /**
   * Find active credits for a user (status = 'active', not expired)
   */
  findActiveByUserId(userId: UserId): Promise<Result<Credit[], CreditRepositoryError>>

  /**
   * Find credits expiring before a specific date (for expiration job)
   */
  findExpiringBefore(date: Date, limit: number): Promise<Result<Credit[], CreditRepositoryError>>

  /**
   * Find oldest active credits for a user (FIFO consumption)
   * Ordered by purchasedAt ascending
   */
  findOldestActiveByUserId(userId: UserId, limit: number): Promise<Result<Credit[], CreditRepositoryError>>

  /**
   * Save a new credit
   */
  save(credit: Credit): Promise<Result<void, CreditRepositoryError>>

  /**
   * Update an existing credit
   */
  update(credit: Credit): Promise<Result<void, CreditRepositoryError>>

  /**
   * Delete a credit (soft delete - mark as deleted)
   */
  delete(id: CreditId): Promise<Result<void, CreditRepositoryError>>
}

