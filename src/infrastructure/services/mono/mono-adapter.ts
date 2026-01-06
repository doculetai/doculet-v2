/**
 * Mono Domain Adapter
 *
 * Service layer that uses the Mono client and ACL translator
 * to convert Mono API responses to domain value objects.
 * This protects the domain from external API changes.
 */

import { Result } from '@/domain/shared/types'
import { BankingApiError } from '@/domain/shared/errors'
import { MonoAccountId, AccountBalance } from '@/domain/banking/value-objects'
import { MonoClient, createMonoClient } from './mono-client'
import type { MonoConfig, StatementParams } from './types'
import { MonoTranslator } from '@/infrastructure/acl/mono'
import type { BankAccountDetailsDTO, StatementResponseDTO } from '@/infrastructure/acl/mono'
import type {
  IBankingService as IDomainBankingService,
  BankAccountDetails as DomainBankAccountDetails,
  StatementRequest as DomainStatementRequest,
  StatementResponse as DomainStatementResponse,
  ReauthorizationStatus as DomainReauthorizationStatus,
  TokenExchangeResult as DomainTokenExchangeResult,
  ReauthorizationResult as DomainReauthorizationResult,
} from '@/domain/banking/services'

/**
 * Bank account details from the banking service
 */
export interface BankAccountDetails {
  monoAccountId: MonoAccountId
  accountName: string
  accountNumber: string
  accountNumberMasked: string
  bankName: string
  bankCode: string
  accountType: string
  currency: string
  balance: AccountBalance | null
  bvn: string
  dataStatus?: string
  authMethod?: string
}

/**
 * Statement request parameters
 */
export interface StatementRequest {
  accountId: MonoAccountId
  startDate?: string
  endDate?: string
  type?: 'credit' | 'debit'
  narration?: string
  paginate?: boolean
  limit?: number
}

/**
 * Statement transaction from the banking service
 */
export interface StatementTransaction {
  id: string
  type: 'debit' | 'credit'
  amount: number
  narration: string
  date: Date
  balance: number
  currency: string
  category?: string
}

/**
 * Statement response from the banking service
 */
export interface StatementResponse {
  transactions: StatementTransaction[]
  paging: {
    total: number
    page: number
    hasNext: boolean
    hasPrevious: boolean
  }
}

/**
 * Re-authorization status
 */
export interface ReauthStatus {
  required: boolean
  token?: string
}

/**
 * Interface for banking service (infrastructure-level)
 * @deprecated Use IBankingService from @/domain/banking/services instead
 * This interface is kept for backwards compatibility but implementations
 * should implement the domain interface.
 */
export interface IBankingService {
  exchangeToken(code: string): Promise<Result<{ accountId: MonoAccountId }, BankingApiError>>
  getAccountDetails(
    accountId: MonoAccountId
  ): Promise<Result<BankAccountDetails, BankingApiError>>
  getBalance(accountId: MonoAccountId): Promise<Result<AccountBalance, BankingApiError>>
  getStatements(params: StatementRequest): Promise<Result<StatementResponse, BankingApiError>>
  checkReauthRequired(accountId: MonoAccountId): Promise<Result<ReauthStatus, BankingApiError>>
  requestReauthorization(
    accountId: MonoAccountId
  ): Promise<Result<{ token: string }, BankingApiError>>
  unlinkAccount(accountId: MonoAccountId): Promise<Result<void, BankingApiError>>
  isConfigured(): boolean
}

/**
 * Mono implementation of banking service
 *
 * Implements the domain-level IBankingService interface to provide
 * dependency inversion - the domain layer defines the interface,
 * and this infrastructure adapter implements it.
 */
export class MonoBankingService implements IDomainBankingService {
  private readonly client: MonoClient

  constructor(config?: Partial<MonoConfig>) {
    this.client = createMonoClient(config)
  }

  /**
   * Check if the service is properly configured
   */
  isConfigured(): boolean {
    return this.client.isConfigured()
  }

  /**
   * Exchange authorization code for account ID
   */
  async exchangeToken(
    code: string
  ): Promise<Result<DomainTokenExchangeResult, BankingApiError>> {
    const result = await this.client.exchangeToken(code)

    if (!result.success || !result.accountId) {
      // Translate error code for potential logging or specific error handling
      MonoTranslator.translateErrorCode(result.error || 'Unknown error')
      return Result.fail(new BankingApiError(result.error || 'Token exchange failed'))
    }

    const accountIdResult = MonoAccountId.create(result.accountId)
    if (!Result.isOk(accountIdResult)) {
      return Result.fail(new BankingApiError(`Invalid account ID: ${accountIdResult.error.message}`))
    }

    return Result.ok({ accountId: accountIdResult.value })
  }

  /**
   * Get full account details
   */
  async getAccountDetails(
    accountId: MonoAccountId
  ): Promise<Result<DomainBankAccountDetails, BankingApiError>> {
    const result = await this.client.getAccountDetails(accountId.value)

    if (!result.success || !result.data) {
      const errorCode = MonoTranslator.translateErrorCode(result.error || 'Unknown error')
      if (result.requiresReauth || MonoTranslator.isReauthError(errorCode)) {
        return Result.fail(new BankingApiError('Account requires re-authorization'))
      }
      return Result.fail(new BankingApiError(result.error || 'Failed to get account details'))
    }

    // Use ACL translator to convert raw response to domain DTO
    const translatedResult = MonoTranslator.translateAccount(result.data)
    if (!Result.isOk(translatedResult)) {
      return Result.fail(new BankingApiError(`Invalid account data: ${translatedResult.error.message}`))
    }

    // Map ACL DTO to service interface
    const dto = translatedResult.value
    return Result.ok(this.mapDtoToDetails(dto))
  }

  /**
   * Get account balance
   */
  async getBalance(accountId: MonoAccountId): Promise<Result<AccountBalance, BankingApiError>> {
    const result = await this.client.getBalance(accountId.value)

    if (!result.success || !result.data) {
      const errorCode = MonoTranslator.translateErrorCode(result.error || 'Unknown error')
      if (result.requiresReauth || MonoTranslator.isReauthError(errorCode)) {
        return Result.fail(new BankingApiError('Account requires re-authorization'))
      }
      return Result.fail(new BankingApiError(result.error || 'Failed to get balance'))
    }

    // Use ACL translator to convert raw response to domain AccountBalance
    const balanceResult = MonoTranslator.translateBalance(result.data)
    if (!Result.isOk(balanceResult)) {
      return Result.fail(new BankingApiError(`Invalid balance data: ${balanceResult.error.message}`))
    }

    return Result.ok(balanceResult.value)
  }

  /**
   * Get account statements (transaction history)
   */
  async getStatements(
    params: DomainStatementRequest
  ): Promise<Result<DomainStatementResponse, BankingApiError>> {
    const clientParams: StatementParams = {
      accountId: params.accountId.value,
      startDate: params.startDate,
      endDate: params.endDate,
      type: params.type,
      narration: params.narration,
      paginate: params.paginate,
      limit: params.limit,
    }

    const result = await this.client.getStatements(clientParams)

    if (!result.success || !result.data) {
      const errorCode = MonoTranslator.translateErrorCode(result.error || 'Unknown error')
      if (result.requiresReauth || MonoTranslator.isReauthError(errorCode)) {
        return Result.fail(new BankingApiError('Account requires re-authorization'))
      }
      return Result.fail(new BankingApiError(result.error || 'Failed to get statements'))
    }

    // Use ACL translator to convert raw response to domain response
    const response = MonoTranslator.translateStatement(result.data)
    return Result.ok(this.mapStatementDtoToResponse(response))
  }

  /**
   * Check if account requires re-authorization
   */
  async checkReauthRequired(
    accountId: MonoAccountId
  ): Promise<Result<DomainReauthorizationStatus, BankingApiError>> {
    const result = await this.client.checkReauthStatus(accountId.value)

    if (!result.success) {
      return Result.fail(new BankingApiError(result.error || 'Failed to check reauth status'))
    }

    return Result.ok({
      required: result.required,
      token: result.token,
    })
  }

  /**
   * Request re-authorization token
   */
  async requestReauthorization(
    accountId: MonoAccountId
  ): Promise<Result<DomainReauthorizationResult, BankingApiError>> {
    const result = await this.client.requestReauthorization(accountId.value)

    if (!result.success || !result.token) {
      return Result.fail(new BankingApiError(result.error || 'Failed to request reauthorization'))
    }

    return Result.ok({ token: result.token })
  }

  /**
   * Unlink (disconnect) a bank account
   */
  async unlinkAccount(accountId: MonoAccountId): Promise<Result<void, BankingApiError>> {
    const result = await this.client.unlinkAccount(accountId.value)

    if (!result.success) {
      return Result.fail(new BankingApiError(result.error || 'Failed to unlink account'))
    }

    return Result.ok(undefined)
  }

  /**
   * Map ACL DTO to domain interface
   */
  private mapDtoToDetails(dto: BankAccountDetailsDTO): DomainBankAccountDetails {
    return {
      monoAccountId: dto.monoAccountId,
      accountName: dto.accountName,
      accountNumber: dto.accountNumber,
      accountNumberMasked: dto.accountNumberMasked.value,
      bankName: dto.bankName,
      bankCode: dto.bankCode.value,
      accountType: dto.accountType,
      currency: dto.currency,
      balance: dto.balance,
      bvn: dto.bvn,
      dataStatus: dto.dataStatus ?? undefined,
      authMethod: dto.authMethod ?? undefined,
    }
  }

  /**
   * Map ACL statement DTO to domain interface
   */
  private mapStatementDtoToResponse(dto: StatementResponseDTO): DomainStatementResponse {
    return {
      transactions: dto.transactions.map(tx => ({
        id: tx.id,
        type: tx.type,
        amount: tx.amount,
        narration: tx.narration,
        date: tx.date,
        balance: tx.balanceAfter,
        currency: tx.currency,
        category: tx.category ?? undefined,
      })),
      paging: {
        total: dto.pagination.total,
        page: dto.pagination.page,
        hasNext: dto.pagination.hasNext,
        hasPrevious: dto.pagination.hasPrevious,
      },
    }
  }
}

/**
 * Create a Mono banking service instance
 *
 * Returns an implementation of the domain IBankingService interface.
 */
export function createBankingService(config?: Partial<MonoConfig>): IDomainBankingService {
  return new MonoBankingService(config)
}
