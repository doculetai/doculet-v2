/**
 * Bank Account Mapper
 *
 * Maps between BankAccount aggregate and Supabase bank_accounts table.
 */

import { BankAccount } from '@/domain/banking/aggregates/bank-account'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import { MonoAccountId } from '@/domain/banking/value-objects/mono-account-id'
import { BankAccountStatus } from '@/domain/banking/value-objects/bank-account-status'
import { BankCode } from '@/domain/banking/value-objects/bank-code'
import { MaskedAccountNumber } from '@/domain/banking/value-objects/masked-account-number'
import { AccountBalance } from '@/domain/banking/value-objects/account-balance'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'

// ============================================================================
// Persistence Data Interface
// ============================================================================

/**
 * Database row structure for bank_accounts table
 */
export interface BankAccountPersistenceData {
  id: string
  user_id: string
  mono_account_id: string

  // Account details
  account_name: string
  account_number_masked: string
  bank_name: string
  bank_code: string
  account_type: string
  currency: string

  // Status
  status: string

  // Balance (nullable)
  balance_amount: number | null
  balance_currency: string | null

  // Sync tracking
  last_synced_at: string | null

  // Aggregate metadata
  version: number
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

// ============================================================================
// Bank Account Mapper
// ============================================================================

export class BankAccountMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: BankAccountPersistenceData): BankAccount | null {
    try {
      const id = BankAccountId.fromTrusted(row.id)
      const userId = UserId.fromTrusted(row.user_id)

      const monoAccountIdResult = MonoAccountId.create(row.mono_account_id)
      if (!Result.isOk(monoAccountIdResult)) {
        console.error('Failed to parse Mono account ID:', monoAccountIdResult.error.message)
        return null
      }

      const bankCodeResult = BankCode.create(row.bank_code)
      if (!Result.isOk(bankCodeResult)) {
        console.error('Failed to parse bank code:', bankCodeResult.error.message)
        return null
      }

      const accountNumberResult = MaskedAccountNumber.create(row.account_number_masked)
      if (!Result.isOk(accountNumberResult)) {
        console.error('Failed to parse masked account number:', accountNumberResult.error.message)
        return null
      }

      const statusResult = BankAccountStatus.fromString(row.status)
      if (!Result.isOk(statusResult)) {
        console.error('Failed to parse status:', statusResult.error.message)
        return null
      }

      let balance: AccountBalance | null = null
      if (row.balance_amount !== null && row.balance_currency !== null) {
        // Balance is stored in smallest unit (kobo/cents), convert back to main unit
        const balanceResult = AccountBalance.create({
          amount: row.balance_amount / 100,
          currency: row.balance_currency,
        })
        if (Result.isOk(balanceResult)) {
          balance = balanceResult.value
        }
      }

      const account = BankAccount.reconstitute({
        id,
        userId,
        monoAccountId: monoAccountIdResult.value,
        accountName: row.account_name,
        accountNumberMasked: accountNumberResult.value,
        bankName: row.bank_name,
        bankCode: bankCodeResult.value,
        accountType: row.account_type,
        currency: row.currency,
        status: statusResult.value,
        balance,
        statements: [], // Statements loaded separately if needed
        lastSyncedAt: row.last_synced_at ? new Date(row.last_synced_at) : null,
        auditInfo: {
          createdAt: new Date(row.created_at),
          createdBy: row.created_by ?? undefined,
          updatedAt: new Date(row.updated_at),
          updatedBy: row.updated_by ?? undefined,
        },
        version: row.version,
      })

      return account
    } catch (error) {
      console.error('Failed to reconstitute BankAccount:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(
    account: BankAccount
  ): Omit<BankAccountPersistenceData, 'created_at' | 'updated_at'> {
    return {
      id: account.id.value,
      user_id: account.userId.value,
      mono_account_id: account.monoAccountId.value,
      account_name: account.accountName,
      account_number_masked: account.accountNumberMasked.value,
      bank_name: account.bankName,
      bank_code: account.bankCode.value,
      account_type: account.accountType,
      currency: account.currency,
      status: account.status.value,
      balance_amount: account.balance?.amountInSmallestUnit ?? null,
      balance_currency: account.balance?.currency ?? null,
      last_synced_at: account.lastSyncedAt?.toISOString() ?? null,
      version: account.version,
      created_by: account.auditInfo.createdBy ?? null,
      updated_by: account.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert domain aggregate to partial database row for update
   */
  static toUpdate(account: BankAccount): Partial<BankAccountPersistenceData> {
    return {
      account_name: account.accountName,
      status: account.status.value,
      balance_amount: account.balance?.amountInSmallestUnit ?? null,
      balance_currency: account.balance?.currency ?? null,
      last_synced_at: account.lastSyncedAt?.toISOString() ?? null,
      version: account.version + 1,
      updated_at: new Date().toISOString(),
      updated_by: account.auditInfo.updatedBy ?? null,
    }
  }
}
