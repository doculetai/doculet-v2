/**
 * Mono Translator (Anti-Corruption Layer)
 *
 * Translates between Mono API responses and domain models.
 * Protects the domain from external API changes and normalizes data.
 *
 * Responsibilities:
 * - Parse and validate raw API responses
 * - Normalize currency amounts (kobo to naira)
 * - Map to domain value objects and entities
 * - Handle edge cases and missing data
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { MonoAccountId } from '@/domain/banking/value-objects/mono-account-id'
import { BankCode } from '@/domain/banking/value-objects/bank-code'
import { MaskedAccountNumber } from '@/domain/banking/value-objects/masked-account-number'
import { AccountBalance } from '@/domain/banking/value-objects/account-balance'
import type {
  MonoAccountRawResponse,
  MonoBalanceRawResponse,
  MonoTransactionRaw,
  MonoStatementRawResponse,
  MonoIdentityRawResponse,
  MonoReauthRawResponse,
  MonoNormalizedAccount,
  MonoNormalizedBalance,
  MonoNormalizedTransaction,
  MonoNormalizedStatement,
  MonoNormalizedIdentity,
  MonoNormalizedReauthStatus,
  MonoErrorCode,
} from './external-types'
import { MonoErrorCodes } from './external-types'

// ============================================================================
// Domain DTOs for service layer consumption
// ============================================================================

/**
 * Bank account details ready for domain use
 */
export interface BankAccountDetailsDTO {
  monoAccountId: MonoAccountId
  accountName: string
  accountNumber: string
  accountNumberMasked: MaskedAccountNumber
  bankName: string
  bankCode: BankCode
  accountType: string
  currency: string
  balance: AccountBalance | null
  bvn: string
  dataStatus: string | null
  authMethod: string | null
}

/**
 * Statement transaction ready for domain use
 */
export interface StatementTransactionDTO {
  id: string
  type: 'debit' | 'credit'
  amount: number // In main unit (naira)
  amountInSmallestUnit: number // In kobo
  narration: string
  date: Date
  balanceAfter: number
  currency: string
  category: string | null
}

/**
 * Statement response ready for domain use
 */
export interface StatementResponseDTO {
  transactions: StatementTransactionDTO[]
  pagination: {
    total: number
    page: number
    hasNext: boolean
    hasPrevious: boolean
  }
}

// ============================================================================
// Mono Translator Class
// ============================================================================

export class MonoTranslator {
  // ==========================================================================
  // Account Translation
  // ==========================================================================

  /**
   * Normalize raw account response to intermediate format
   */
  static normalizeAccountResponse(raw: MonoAccountRawResponse): MonoNormalizedAccount {
    return {
      accountId: raw._id,
      accountName: raw.name,
      accountNumber: raw.accountNumber,
      accountNumberMasked: this.maskAccountNumber(raw.accountNumber),
      accountType: this.normalizeAccountType(raw.type),
      currency: raw.currency.toUpperCase(),
      bank: {
        name: raw.institution.name,
        code: raw.institution.bank_code,
        type: raw.institution.type,
      },
      balanceInSmallestUnit: raw.balance,
      balanceFormatted: this.convertFromSmallestUnit(raw.balance),
      bvn: raw.bvn,
      dataStatus: raw.meta?.data_status ?? null,
      authMethod: raw.meta?.auth_method ?? null,
      createdAt: new Date(raw.created_at),
      updatedAt: new Date(raw.updated_at),
    }
  }

  /**
   * Translate normalized account to domain DTO
   */
  static translateAccountToDomain(
    normalized: MonoNormalizedAccount
  ): Result<BankAccountDetailsDTO, ValidationError> {
    // Create MonoAccountId
    const accountIdResult = MonoAccountId.create(normalized.accountId)
    if (!Result.isOk(accountIdResult)) {
      return Result.fail(accountIdResult.error)
    }

    // Create BankCode
    const bankCodeResult = BankCode.create(normalized.bank.code)
    if (!Result.isOk(bankCodeResult)) {
      return Result.fail(bankCodeResult.error)
    }

    // Create MaskedAccountNumber
    const maskedResult = MaskedAccountNumber.create(normalized.accountNumberMasked)
    if (!Result.isOk(maskedResult)) {
      return Result.fail(maskedResult.error)
    }

    // Create AccountBalance if available
    let balance: AccountBalance | null = null
    if (normalized.balanceInSmallestUnit !== undefined) {
      const balanceResult = AccountBalance.create({
        amount: normalized.balanceFormatted,
        currency: normalized.currency,
      })
      if (Result.isOk(balanceResult)) {
        balance = balanceResult.value
      }
    }

    return Result.ok({
      monoAccountId: accountIdResult.value,
      accountName: normalized.accountName,
      accountNumber: normalized.accountNumber,
      accountNumberMasked: maskedResult.value,
      bankName: normalized.bank.name,
      bankCode: bankCodeResult.value,
      accountType: normalized.accountType,
      currency: normalized.currency,
      balance,
      bvn: normalized.bvn,
      dataStatus: normalized.dataStatus,
      authMethod: normalized.authMethod,
    })
  }

  /**
   * Full translation from raw account response to domain DTO
   */
  static translateAccount(
    raw: MonoAccountRawResponse
  ): Result<BankAccountDetailsDTO, ValidationError> {
    const normalized = this.normalizeAccountResponse(raw)
    return this.translateAccountToDomain(normalized)
  }

  // ==========================================================================
  // Balance Translation
  // ==========================================================================

  /**
   * Normalize raw balance response to intermediate format
   */
  static normalizeBalanceResponse(raw: MonoBalanceRawResponse): MonoNormalizedBalance {
    return {
      availableInSmallestUnit: raw.available_balance,
      ledgerInSmallestUnit: raw.ledger_balance,
      availableFormatted: this.convertFromSmallestUnit(raw.available_balance),
      ledgerFormatted: this.convertFromSmallestUnit(raw.ledger_balance),
      currency: raw.currency.toUpperCase(),
      asOf: new Date(),
    }
  }

  /**
   * Translate normalized balance to domain AccountBalance
   */
  static translateBalanceToDomain(
    normalized: MonoNormalizedBalance
  ): Result<AccountBalance, ValidationError> {
    return AccountBalance.create({
      amount: normalized.availableFormatted,
      currency: normalized.currency,
      availableBalance: normalized.availableFormatted,
      ledgerBalance: normalized.ledgerFormatted,
      asOf: normalized.asOf,
    })
  }

  /**
   * Full translation from raw balance response to domain AccountBalance
   */
  static translateBalance(
    raw: MonoBalanceRawResponse
  ): Result<AccountBalance, ValidationError> {
    const normalized = this.normalizeBalanceResponse(raw)
    return this.translateBalanceToDomain(normalized)
  }

  // ==========================================================================
  // Statement Translation
  // ==========================================================================

  /**
   * Normalize raw transaction to intermediate format
   */
  static normalizeTransaction(raw: MonoTransactionRaw): MonoNormalizedTransaction {
    return {
      id: raw._id,
      type: raw.type,
      amountInSmallestUnit: raw.amount,
      amountFormatted: this.convertFromSmallestUnit(raw.amount),
      narration: this.cleanNarration(raw.narration),
      date: new Date(raw.date),
      balanceAfterInSmallestUnit: raw.balance,
      balanceAfterFormatted: this.convertFromSmallestUnit(raw.balance),
      currency: raw.currency.toUpperCase(),
      category: raw.category ?? null,
    }
  }

  /**
   * Normalize raw statement response to intermediate format
   */
  static normalizeStatementResponse(raw: MonoStatementRawResponse): MonoNormalizedStatement {
    return {
      transactions: raw.data.map(tx => this.normalizeTransaction(tx)),
      pagination: {
        total: raw.paging.total,
        page: raw.paging.page,
        hasNext: raw.paging.next !== null,
        hasPrevious: raw.paging.previous !== null,
      },
    }
  }

  /**
   * Translate normalized statement to domain DTO
   */
  static translateStatementToDomain(
    normalized: MonoNormalizedStatement
  ): StatementResponseDTO {
    return {
      transactions: normalized.transactions.map(tx => ({
        id: tx.id,
        type: tx.type,
        amount: tx.amountFormatted,
        amountInSmallestUnit: tx.amountInSmallestUnit,
        narration: tx.narration,
        date: tx.date,
        balanceAfter: tx.balanceAfterFormatted,
        currency: tx.currency,
        category: tx.category,
      })),
      pagination: normalized.pagination,
    }
  }

  /**
   * Full translation from raw statement response to domain DTO
   */
  static translateStatement(raw: MonoStatementRawResponse): StatementResponseDTO {
    const normalized = this.normalizeStatementResponse(raw)
    return this.translateStatementToDomain(normalized)
  }

  // ==========================================================================
  // Identity Translation
  // ==========================================================================

  /**
   * Normalize raw identity response to intermediate format
   */
  static normalizeIdentityResponse(raw: MonoIdentityRawResponse): MonoNormalizedIdentity {
    return {
      fullName: raw.fullName,
      email: raw.email || null,
      phone: raw.phone || null,
      gender: this.normalizeGender(raw.gender),
      dateOfBirth: this.parseDate(raw.dob),
      bvn: raw.bvn,
      maritalStatus: raw.maritalStatus || null,
      address: raw.addressLine1 ? {
        line1: raw.addressLine1,
        line2: raw.addressLine2 || null,
        city: raw.city || null,
        state: raw.state || null,
        country: raw.country || null,
      } : null,
    }
  }

  // ==========================================================================
  // Reauth Status Translation
  // ==========================================================================

  /**
   * Normalize reauth status response
   */
  static normalizeReauthResponse(raw: MonoReauthRawResponse): MonoNormalizedReauthStatus {
    return {
      required: raw.reauthorisation_required,
      token: raw.reauthorisation_token ?? null,
    }
  }

  // ==========================================================================
  // Error Translation
  // ==========================================================================

  /**
   * Translate error message to error code
   */
  static translateErrorCode(message: string): MonoErrorCode {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('reauthori')) {
      return MonoErrorCodes.REAUTHORISATION_REQUIRED
    }
    if (lowerMessage.includes('not found') && lowerMessage.includes('account')) {
      return MonoErrorCodes.ACCOUNT_NOT_FOUND
    }
    if (lowerMessage.includes('invalid') && lowerMessage.includes('account')) {
      return MonoErrorCodes.INVALID_ACCOUNT_ID
    }
    if (lowerMessage.includes('invalid') && lowerMessage.includes('code')) {
      return MonoErrorCodes.INVALID_CODE
    }
    if (lowerMessage.includes('rate') || lowerMessage.includes('limit') || lowerMessage.includes('throttl')) {
      return MonoErrorCodes.RATE_LIMIT_EXCEEDED
    }
    if (lowerMessage.includes('unauthorized') || lowerMessage.includes('authentication')) {
      return MonoErrorCodes.UNAUTHORIZED
    }
    if (lowerMessage.includes('unavailable') || lowerMessage.includes('maintenance')) {
      return MonoErrorCodes.SERVICE_UNAVAILABLE
    }
    if (lowerMessage.includes('insufficient') || lowerMessage.includes('no data')) {
      return MonoErrorCodes.INSUFFICIENT_DATA
    }
    if (lowerMessage.includes('network') || lowerMessage.includes('connection') || lowerMessage.includes('timeout')) {
      return MonoErrorCodes.NETWORK_ERROR
    }

    return MonoErrorCodes.UNKNOWN_ERROR
  }

  /**
   * Check if error indicates reauth is required
   */
  static isReauthError(code: MonoErrorCode): boolean {
    return code === MonoErrorCodes.REAUTHORISATION_REQUIRED
  }

  /**
   * Check if error is retryable
   */
  static isRetryableError(code: MonoErrorCode): boolean {
    const retryableCodes: MonoErrorCode[] = [
      MonoErrorCodes.RATE_LIMIT_EXCEEDED,
      MonoErrorCodes.SERVICE_UNAVAILABLE,
      MonoErrorCodes.NETWORK_ERROR,
    ]
    return retryableCodes.includes(code)
  }

  // ==========================================================================
  // Private Helper Methods
  // ==========================================================================

  /**
   * Convert amount from smallest unit (kobo) to main unit (naira)
   */
  private static convertFromSmallestUnit(amountInSmallestUnit: number): number {
    return amountInSmallestUnit / 100
  }

  /**
   * Mask account number showing only last 4 digits
   */
  private static maskAccountNumber(accountNumber: string): string {
    if (!accountNumber || accountNumber.length < 4) {
      return '****'
    }
    const lastFour = accountNumber.slice(-4)
    const masked = '*'.repeat(accountNumber.length - 4)
    return `${masked}${lastFour}`
  }

  /**
   * Normalize account type string
   */
  private static normalizeAccountType(type: string): string {
    const normalized = type.toLowerCase().trim()
    // Map common account types
    const typeMap: Record<string, string> = {
      'savings': 'Savings',
      'current': 'Current',
      'checking': 'Current',
      'fixed': 'Fixed Deposit',
      'fixed deposit': 'Fixed Deposit',
    }
    return typeMap[normalized] || type
  }

  /**
   * Clean transaction narration (remove excessive whitespace, normalize)
   */
  private static cleanNarration(narration: string): string {
    if (!narration) return 'No description'
    return narration
      .trim()
      .replace(/\s+/g, ' ')
      .substring(0, 500) // Limit length
  }

  /**
   * Normalize gender string
   */
  private static normalizeGender(gender: string): 'male' | 'female' | 'unknown' {
    if (!gender) return 'unknown'
    const normalized = gender.toLowerCase().trim()
    if (normalized === 'male' || normalized === 'm') return 'male'
    if (normalized === 'female' || normalized === 'f') return 'female'
    return 'unknown'
  }

  /**
   * Parse date string in various formats
   */
  private static parseDate(dateStr: string | null | undefined): Date | null {
    if (!dateStr) return null

    // Try ISO format first
    const parsed = new Date(dateStr)
    if (!isNaN(parsed.getTime())) return parsed

    // Try DD-MM-YYYY or DD/MM/YYYY
    const ddmmyyyy = dateStr.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/)
    if (ddmmyyyy) {
      const day = ddmmyyyy[1]
      const month = ddmmyyyy[2]
      const year = ddmmyyyy[3]
      if (day && month && year) {
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
        if (!isNaN(date.getTime())) return date
      }
    }

    return null
  }
}
