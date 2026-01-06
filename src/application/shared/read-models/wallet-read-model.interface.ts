/**
 * Wallet Read Model Interface
 *
 * Following CQRS principles, this read model separates query concerns from the
 * repository pattern (which should only return aggregates). Read models provide
 * optimized projections for query operations.
 *
 * The read model is responsible for:
 * - Fetching wallet balance without loading the full aggregate
 * - Providing wallet statistics for dashboards and reporting
 * - Optimized queries that don't require domain invariant validation
 */

// ============================================================================
// DTOs
// ============================================================================

/**
 * Wallet statistics data transfer object
 *
 * Provides aggregated wallet metrics for dashboard displays
 * and reporting purposes.
 */
export interface WalletStatsDTO {
  /**
   * Current wallet balance in minor units (e.g., kobo for NGN)
   */
  balance: number

  /**
   * Total credits (deposits) to the wallet
   */
  totalCredits: number

  /**
   * Total debits (withdrawals/payments) from the wallet
   */
  totalDebits: number

  /**
   * Total number of transactions
   */
  transactionCount: number

  /**
   * Date of the most recent transaction, or null if no transactions
   */
  lastTransactionAt: Date | null
}

// ============================================================================
// Read Model Interface
// ============================================================================

/**
 * Wallet Read Model Interface
 *
 * Provides query operations for wallet data without requiring
 * full aggregate hydration. Implementations may use optimized
 * database views or cached projections.
 *
 * @example
 * ```typescript
 * const readModel = container.get<IWalletReadModel>(TYPES.IWalletReadModel)
 * const balance = await readModel.getBalanceByUserId(userId)
 * const stats = await readModel.getWalletStats(userId)
 * ```
 */
export interface IWalletReadModel {
  /**
   * Get the current wallet balance for a user
   *
   * @param userId - The user's unique identifier
   * @returns The current balance in minor units
   * @throws ApplicationError if wallet not found
   */
  getBalanceByUserId(userId: string): Promise<number>

  /**
   * Get comprehensive wallet statistics for a user
   *
   * @param userId - The user's unique identifier
   * @returns Wallet statistics including totals and transaction counts
   * @throws ApplicationError if wallet not found
   */
  getWalletStats(userId: string): Promise<WalletStatsDTO>
}
