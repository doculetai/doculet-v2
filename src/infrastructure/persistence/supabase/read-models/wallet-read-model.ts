/**
 * Wallet Read Model Implementation
 *
 * Implements IWalletReadModel using optimized Supabase queries.
 * Following CQRS principles, this provides read-only access to wallet data
 * without loading full aggregates.
 */

import type {
  IWalletReadModel,
  WalletStatsDTO,
} from '@/application/shared/read-models/wallet-read-model.interface'
import type { SupabaseServerClient, SupabaseAdminClient } from '../client'

const WALLETS_TABLE = 'wallets'
const TRANSACTIONS_TABLE = 'transactions'

export class SupabaseWalletReadModel implements IWalletReadModel {
  constructor(private readonly client: SupabaseServerClient | SupabaseAdminClient) {}

  async getBalanceByUserId(userId: string): Promise<number> {
    const { data, error } = await this.client
      .from(WALLETS_TABLE)
      .select('available_balance_kobo, reserved_balance_kobo')
      .eq('user_id', userId)
      .single()

    if (error) {
      throw new Error(`Wallet not found for user: ${userId}`)
    }

    if (!data) {
      throw new Error(`Wallet not found for user: ${userId}`)
    }

    const row = data as { available_balance_kobo: number; reserved_balance_kobo: number }
    return (row.available_balance_kobo ?? 0) + (row.reserved_balance_kobo ?? 0)
  }

  async getWalletStats(userId: string): Promise<WalletStatsDTO> {
    // Get wallet balance
    const { data: walletData, error: walletError } = await this.client
      .from(WALLETS_TABLE)
      .select('id, available_balance_kobo, reserved_balance_kobo')
      .eq('user_id', userId)
      .single()

    if (walletError || !walletData) {
      throw new Error(`Wallet not found for user: ${userId}`)
    }

    const wallet = walletData as {
      id: string
      available_balance_kobo: number
      reserved_balance_kobo: number
    }
    const balance = (wallet.available_balance_kobo ?? 0) + (wallet.reserved_balance_kobo ?? 0)

    // Get transaction statistics
    const { data: txData, error: txError } = await (this.client as any)
      .from(TRANSACTIONS_TABLE)
      .select('transaction_type, amount_kobo, created_at')
      .eq('wallet_id', wallet.id)
      .order('created_at', { ascending: false })

    if (txError) {
      // Return basic stats if transactions can't be loaded
      return {
        balance,
        totalCredits: 0,
        totalDebits: 0,
        transactionCount: 0,
        lastTransactionAt: null,
      }
    }

    const transactions = (txData ?? []) as Array<{
      transaction_type: string
      amount_kobo: number
      created_at: string
    }>

    let totalCredits = 0
    let totalDebits = 0

    for (const tx of transactions) {
      if (tx.transaction_type === 'credit' || tx.transaction_type === 'deposit' || tx.transaction_type === 'refund') {
        totalCredits += tx.amount_kobo ?? 0
      } else {
        totalDebits += tx.amount_kobo ?? 0
      }
    }

    const firstTx = transactions[0]
    const lastTransactionAt = firstTx
      ? new Date(firstTx.created_at)
      : null

    return {
      balance,
      totalCredits,
      totalDebits,
      transactionCount: transactions.length,
      lastTransactionAt,
    }
  }
}

export function createWalletReadModel(
  client: SupabaseServerClient | SupabaseAdminClient
): IWalletReadModel {
  return new SupabaseWalletReadModel(client)
}
