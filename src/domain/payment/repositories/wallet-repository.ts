/**
 * Wallet Repository Interface
 *
 * Defines the contract for Wallet persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Wallet, WalletStatus } from '../aggregates/wallet'
import { WalletId } from '../value-objects/wallet-id'

export interface WalletFilterOptions {
  status?: WalletStatus | WalletStatus[]
  hasReservations?: boolean
  hasFreeVerifications?: boolean
  minBalanceKobo?: number
  maxBalanceKobo?: number
}

export interface WalletSortOptions {
  field: 'createdAt' | 'updatedAt' | 'balance' | 'status'
  direction: 'asc' | 'desc'
}

export interface PaginatedWallets {
  wallets: Wallet[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface WalletStats {
  totalWallets: number
  activeWallets: number
  frozenWallets: number
  totalBalanceKobo: number
  totalReservedKobo: number
  averageBalanceKobo: number
}

export class WalletNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Wallet', identifier)
  }
}

export class WalletPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IWalletRepository {
  /**
   * Find a wallet by ID
   */
  findById(id: WalletId): Promise<Result<Wallet, WalletNotFoundError>>

  /**
   * Find a wallet by user ID
   */
  findByUserId(userId: string): Promise<Result<Wallet, WalletNotFoundError>>

  /**
   * Find all wallets (admin)
   */
  findAll(options?: {
    filters?: WalletFilterOptions
    sort?: WalletSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedWallets>

  /**
   * Find wallets with low balance
   */
  findLowBalance(thresholdKobo: number, limit?: number): Promise<Wallet[]>

  /**
   * Find frozen wallets
   */
  findFrozen(limit?: number): Promise<Wallet[]>

  /**
   * Find wallets with expired reservations
   */
  findWithExpiredReservations(): Promise<Wallet[]>

  /**
   * Check if wallet exists
   */
  exists(id: WalletId): Promise<boolean>

  /**
   * Check if user has a wallet
   */
  existsByUserId(userId: string): Promise<boolean>

  /**
   * Save a new wallet
   */
  save(wallet: Wallet): Promise<Result<void, WalletPersistenceError>>

  /**
   * Update an existing wallet
   */
  update(wallet: Wallet): Promise<Result<void, WalletPersistenceError>>

  /**
   * Get wallet statistics
   */
  getStats(): Promise<WalletStats>

  /**
   * Get user's wallet balance (quick lookup)
   */
  getBalanceByUserId(userId: string): Promise<Result<{ available: number; reserved: number; total: number }, WalletNotFoundError>>
}
