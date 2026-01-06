/**
 * Mono Verification Service
 * 
 * Service to integrate Mono-linked bank account balances into financial verification.
 * Provides higher trust tier (bank-confirmed) compared to document verification.
 */

import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import { Result } from '@/domain/shared/types'
import { BankingApiError } from '@/domain/shared/errors/domain-errors'

// ============================================================================
// Types
// ============================================================================

export interface MonoBalanceVerification {
  accountId: string
  bankName: string
  accountNumberMasked: string
  balanceCents: number
  currency: string
  lastSyncedAt: Date | null
  tier: 'bank_confirmed' // Higher trust than documents
  isIncluded: boolean // User can toggle
}

export interface MonoVerificationResult {
  accounts: MonoBalanceVerification[]
  totalCents: number
  currency: string
  lastSyncedAt: Date | null
}

// ============================================================================
// Service
// ============================================================================

export class MonoVerificationService {
  constructor(private readonly bankAccountRepository: IBankAccountRepository) {}

  /**
   * Batch get Mono balances for multiple users (optimized for N+1 prevention)
   */
  async getMonoBalancesBatch(
    userIds: string[],
    includeInactive: boolean = false
  ): Promise<Map<string, MonoVerificationResult>> {
    // #region agent log - Performance monitoring
    const batchStart = Date.now()
    // #endregion

    const results = new Map<string, MonoVerificationResult>()

    if (userIds.length === 0) {
      return results
    }

    // Fetch all bank accounts for all users in parallel
    const accountPromises = userIds.map(async (userId) => {
      const accountsResult = await this.bankAccountRepository.findByUserId(userId, {
        filters: {
          status: includeInactive ? undefined : 'active',
        },
        page: 1,
        limit: 100,
      })

      const activeAccounts = accountsResult.accounts.filter(
        (acc) => acc.status.value === 'active' && acc.balance !== null
      )

      const monoAccounts: MonoBalanceVerification[] = activeAccounts.map((acc) => ({
        accountId: acc.id.value,
        bankName: acc.bankName,
        accountNumberMasked: acc.accountNumberMasked.value,
        balanceCents: acc.balance?.money?.amountInSmallestUnit ?? 0,
        currency: acc.currency,
        lastSyncedAt: acc.lastSyncedAt,
        tier: 'bank_confirmed',
        isIncluded: true,
      }))

      const totalCents = monoAccounts.reduce((sum, acc) => sum + acc.balanceCents, 0)
      const currency = monoAccounts[0]?.currency ?? 'NGN'
      const lastSyncedAt = monoAccounts
        .map((acc) => acc.lastSyncedAt)
        .filter((d): d is Date => d !== null)
        .sort((a, b) => b.getTime() - a.getTime())[0] ?? null

      return {
        userId,
        result: {
          accounts: monoAccounts,
          totalCents,
          currency,
          lastSyncedAt,
        },
      }
    })

    const accountResults = await Promise.all(accountPromises)

    // #region agent log - Performance monitoring
    const batchDuration = Date.now() - batchStart
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mono-verification-service.ts:44',message:'Batch Mono balances fetched',data:{operation:'getMonoBalancesBatch',duration:batchDuration,userIdsCount:userIds.length},timestamp:Date.now(),sessionId:'debug-session',runId:'perf-monitoring',hypothesisId:'PERF'})}).catch(()=>{});
    // #endregion

    for (const { userId, result } of accountResults) {
      results.set(userId, result)
    }

    // Ensure all user IDs have entries (even if empty)
    for (const userId of userIds) {
      if (!results.has(userId)) {
        results.set(userId, {
          accounts: [],
          totalCents: 0,
          currency: 'NGN',
          lastSyncedAt: null,
        })
      }
    }

    return results
  }

  /**
   * Get all active Mono-linked bank accounts for a user
   */
  async getMonoBalances(
    userId: string,
    includeInactive: boolean = false
  ): Promise<Result<MonoVerificationResult, BankingApiError>> {
    try {
      const accountsResult = await this.bankAccountRepository.findByUserId(userId, {
        filters: {
          status: includeInactive ? undefined : 'active',
        },
        page: 1,
        limit: 100, // Should be enough for most users
      })

      const activeAccounts = accountsResult.accounts.filter(
        (acc) => acc.status.value === 'active' && acc.balance !== null
      )

      if (activeAccounts.length === 0) {
        return Result.ok({
          accounts: [],
          totalCents: 0,
          currency: 'NGN', // Default currency
          lastSyncedAt: null,
        })
      }

      // Convert to MonoBalanceVerification format
      const monoAccounts: MonoBalanceVerification[] = activeAccounts.map((acc) => ({
        accountId: acc.id.value,
        bankName: acc.bankName,
        accountNumberMasked: acc.accountNumberMasked.value,
        balanceCents: acc.balance?.money?.amountInSmallestUnit ?? 0,
        currency: acc.currency,
        lastSyncedAt: acc.lastSyncedAt,
        tier: 'bank_confirmed',
        isIncluded: true, // Default to included
      }))

      // Calculate total (assuming same currency for now)
      const totalCents = monoAccounts.reduce((sum, acc) => sum + acc.balanceCents, 0)
      const currency = monoAccounts[0]?.currency ?? 'NGN'
      const lastSyncedAt = monoAccounts
        .map((acc) => acc.lastSyncedAt)
        .filter((d): d is Date => d !== null)
        .sort((a, b) => b.getTime() - a.getTime())[0] ?? null

      return Result.ok({
        accounts: monoAccounts,
        totalCents,
        currency,
        lastSyncedAt,
      })
    } catch (error) {
      return Result.fail(
        new BankingApiError(error instanceof Error ? error.message : 'Failed to get Mono balances', error)
      )
    }
  }

  /**
   * Sync balances for all active accounts before including in verification
   */
  async syncBalances(_userId: string): Promise<Result<void, BankingApiError>> {
    // Note: Actual balance syncing would be done via the banking service
    // This is just a placeholder - the actual sync happens when user calls sync endpoint
    // or via scheduled jobs
    return Result.ok(undefined)
  }

  /**
   * Filter accounts by inclusion status
   */
  filterIncludedAccounts(
    accounts: MonoBalanceVerification[],
    included: boolean = true
  ): MonoBalanceVerification[] {
    return accounts.filter((acc) => acc.isIncluded === included)
  }

  /**
   * Calculate total from included accounts
   */
  calculateTotal(accounts: MonoBalanceVerification[]): number {
    return accounts
      .filter((acc) => acc.isIncluded)
      .reduce((sum, acc) => sum + acc.balanceCents, 0)
  }
}

