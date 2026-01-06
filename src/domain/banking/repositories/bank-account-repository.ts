/**
 * Bank Account Repository Interface
 *
 * Defines the contract for BankAccount persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { BankAccount } from '../aggregates/bank-account'
import { BankAccountId } from '../value-objects/bank-account-id'
import { MonoAccountId } from '../value-objects/mono-account-id'
import type { BankAccountStatusType } from '../value-objects/bank-account-status'

export interface BankAccountFilterOptions {
  userId?: string
  status?: BankAccountStatusType | BankAccountStatusType[]
  bankCode?: string
  currency?: string
  hasStatements?: boolean
  needsReauth?: boolean
}

export interface BankAccountSortOptions {
  field: 'createdAt' | 'lastSyncedAt' | 'bankName' | 'status'
  direction: 'asc' | 'desc'
}

export interface PaginatedBankAccounts {
  accounts: BankAccount[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export class BankAccountNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('BankAccount', id)
  }
}

export class BankAccountPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IBankAccountRepository {
  /**
   * Find a bank account by internal ID
   */
  findById(id: BankAccountId): Promise<Result<BankAccount, BankAccountNotFoundError>>

  /**
   * Find a bank account by Mono account ID
   */
  findByMonoAccountId(
    monoAccountId: MonoAccountId,
    userId: string
  ): Promise<Result<BankAccount, BankAccountNotFoundError>>

  /**
   * Find all bank accounts for a user
   */
  findByUserId(
    userId: string,
    options?: {
      filters?: BankAccountFilterOptions
      sort?: BankAccountSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedBankAccounts>

  /**
   * Find accounts needing reauthorization
   */
  findNeedingReauth(limit?: number): Promise<BankAccount[]>

  /**
   * Find active accounts for a user
   */
  findActiveByUserId(userId: string): Promise<BankAccount[]>

  /**
   * Check if user has any active bank accounts
   */
  hasActiveAccount(userId: string): Promise<boolean>

  /**
   * Check if a bank account exists
   */
  exists(id: BankAccountId): Promise<boolean>

  /**
   * Check if Mono account is already linked for user
   */
  existsByMonoAccountId(monoAccountId: MonoAccountId, userId: string): Promise<boolean>

  /**
   * Save a new bank account
   */
  save(account: BankAccount): Promise<Result<void, BankAccountPersistenceError>>

  /**
   * Update an existing bank account
   */
  update(account: BankAccount): Promise<Result<void, BankAccountPersistenceError>>

  /**
   * Delete a bank account (soft delete)
   */
  delete(id: BankAccountId): Promise<Result<void, BankAccountPersistenceError>>

  /**
   * Count accounts by user
   */
  countByUser(userId: string, filters?: BankAccountFilterOptions): Promise<number>

  /**
   * Get account statistics for a user
   */
  getStatsByUser(userId: string): Promise<{
    total: number
    active: number
    disconnected: number
    needsReauth: number
    totalStatements: number
  }>
}
