/**
 * Mono API Client
 *
 * Low-level HTTP client for the Mono banking API.
 * Documentation: https://docs.mono.co
 *
 * Used for Nigerian bank account linking and data access:
 * - Account linking via Connect widget
 * - Balance retrieval
 * - Transaction history (statements)
 * - Re-authorization handling
 */

import {
  MonoErrorCodes,
  type MonoConfig,
  type MonoRequestOptions,
  type MonoResponse,
  type MonoErrorResponse,
  type ExchangeTokenData,
  type MonoAccountData,
  type MonoBalanceData,
  type MonoStatementData,
  type MonoReauthData,
  type MonoReauthRequestData,
  type MonoUnlinkData,
  type AccountExchangeResult,
  type AccountDetailsResult,
  type BalanceResult,
  type StatementResult,
  type ReauthStatusResult,
  type UnlinkResult,
  type StatementParams,
} from './types'

const DEFAULT_BASE_URL = 'https://api.withmono.com'

/**
 * Mono API client for bank account integration
 */
export class MonoClient {
  private readonly config: Required<Omit<MonoConfig, 'publicKey'>> & { publicKey?: string }

  constructor(config?: Partial<MonoConfig>) {
    this.config = {
      secretKey: config?.secretKey || process.env.MONO_SECRET_KEY || '',
      publicKey: config?.publicKey || process.env.MONO_PUBLIC_KEY,
      baseUrl: config?.baseUrl || process.env.MONO_BASE_URL || DEFAULT_BASE_URL,
    }
  }

  /**
   * Check if the client is properly configured
   */
  isConfigured(): boolean {
    return Boolean(this.config.secretKey)
  }

  /**
   * Make an API request to Mono
   */
  private async request<T>(options: MonoRequestOptions): Promise<MonoResponse<T> | MonoErrorResponse> {
    const { endpoint, method = 'GET', body, params } = options

    const url = new URL(`${this.config.baseUrl}${endpoint}`)
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value)
      })
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'mono-sec-key': this.config.secretKey,
    }

    try {
      const response = await fetch(url.toString(), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      })

      const data = await response.json()

      if (!response.ok) {
        console.error('[Mono] API error:', data)
        return {
          status: 'failed',
          message: data.message || 'Unknown error',
          timestamp: new Date().toISOString(),
          data: data.data,
        } as MonoErrorResponse
      }

      return data as MonoResponse<T>
    } catch (error) {
      console.error('[Mono] Request failed:', error)
      return {
        status: 'failed',
        message: error instanceof Error ? error.message : 'Request failed',
        timestamp: new Date().toISOString(),
      } as MonoErrorResponse
    }
  }

  /**
   * Check if response is an error
   */
  private isError(response: MonoResponse | MonoErrorResponse): response is MonoErrorResponse {
    return response.status === 'failed'
  }

  /**
   * Exchange authorization code for account ID
   * Called after user completes Mono Connect widget
   */
  async exchangeToken(code: string): Promise<AccountExchangeResult> {
    if (!this.isConfigured()) {
      console.error('[Mono] Banking service not configured')
      return {
        success: false,
        error: 'Banking service is not configured. Please contact support.',
        code: MonoErrorCodes.UNAUTHORIZED,
      }
    }

    const response = await this.request<ExchangeTokenData>({
      endpoint: '/account/auth',
      method: 'POST',
      body: { code },
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
        code: this.mapErrorCode(response.message),
      }
    }

    return {
      success: true,
      accountId: response.data.id,
    }
  }

  /**
   * Get full account details
   */
  async getAccountDetails(accountId: string): Promise<AccountDetailsResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Banking service is not configured.',
        code: MonoErrorCodes.UNAUTHORIZED,
      }
    }

    const response = await this.request<MonoAccountData>({
      endpoint: `/accounts/${accountId}`,
    })

    if (this.isError(response)) {
      const requiresReauth = response.message.toLowerCase().includes('reauthori')
      return {
        success: false,
        error: response.message,
        code: requiresReauth ? MonoErrorCodes.REAUTHORISATION_REQUIRED : this.mapErrorCode(response.message),
        requiresReauth,
      }
    }

    return {
      success: true,
      data: response.data,
    }
  }

  /**
   * Get account balance
   */
  async getBalance(accountId: string): Promise<BalanceResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Banking service is not configured.',
        code: MonoErrorCodes.UNAUTHORIZED,
      }
    }

    const response = await this.request<MonoBalanceData>({
      endpoint: `/accounts/${accountId}/balance`,
    })

    if (this.isError(response)) {
      const requiresReauth = response.message.toLowerCase().includes('reauthori')
      return {
        success: false,
        error: response.message,
        code: requiresReauth ? MonoErrorCodes.REAUTHORISATION_REQUIRED : this.mapErrorCode(response.message),
        requiresReauth,
      }
    }

    return {
      success: true,
      data: response.data,
    }
  }

  /**
   * Get account statements (transaction history)
   */
  async getStatements(params: StatementParams): Promise<StatementResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Banking service is not configured.',
        code: MonoErrorCodes.UNAUTHORIZED,
      }
    }

    const queryParams: Record<string, string> = {}

    if (params.startDate) {
      queryParams.start = params.startDate
    }
    if (params.endDate) {
      queryParams.end = params.endDate
    }
    if (params.type) {
      queryParams.type = params.type
    }
    if (params.narration) {
      queryParams.narration = params.narration
    }
    if (params.paginate !== undefined) {
      queryParams.paginate = String(params.paginate)
    }
    if (params.limit) {
      queryParams.limit = String(params.limit)
    }

    const response = await this.request<MonoStatementData>({
      endpoint: `/accounts/${params.accountId}/statement`,
      params: queryParams,
    })

    if (this.isError(response)) {
      const requiresReauth = response.message.toLowerCase().includes('reauthori')
      return {
        success: false,
        error: response.message,
        code: requiresReauth ? MonoErrorCodes.REAUTHORISATION_REQUIRED : this.mapErrorCode(response.message),
        requiresReauth,
      }
    }

    return {
      success: true,
      data: response.data,
    }
  }

  /**
   * Check if account requires re-authorization
   */
  async checkReauthStatus(accountId: string): Promise<ReauthStatusResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        required: false,
        error: 'Banking service is not configured.',
      }
    }

    const response = await this.request<MonoReauthData>({
      endpoint: `/accounts/${accountId}/reauthorise`,
    })

    if (this.isError(response)) {
      return {
        success: false,
        required: false,
        error: response.message,
      }
    }

    return {
      success: true,
      required: response.data.reauthorisation_required,
      token: response.data.reauthorisation_token,
    }
  }

  /**
   * Request re-authorization token
   * Returns a token to be used with Mono Connect widget for re-auth
   */
  async requestReauthorization(accountId: string): Promise<ReauthStatusResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        required: true,
        error: 'Banking service is not configured.',
      }
    }

    const response = await this.request<MonoReauthRequestData>({
      endpoint: `/accounts/${accountId}/reauthorise`,
      method: 'POST',
    })

    if (this.isError(response)) {
      return {
        success: false,
        required: true,
        error: response.message,
      }
    }

    return {
      success: true,
      required: true,
      token: response.data.token,
    }
  }

  /**
   * Unlink (disconnect) a bank account
   */
  async unlinkAccount(accountId: string): Promise<UnlinkResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Banking service is not configured.',
      }
    }

    const response = await this.request<MonoUnlinkData>({
      endpoint: `/accounts/${accountId}/unlink`,
      method: 'POST',
    })

    if (this.isError(response)) {
      return {
        success: false,
        error: response.message,
      }
    }

    return {
      success: true,
    }
  }

  /**
   * Map error message to error code
   */
  private mapErrorCode(message: string): string {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('reauthori')) {
      return MonoErrorCodes.REAUTHORISATION_REQUIRED
    }
    if (lowerMessage.includes('not found')) {
      return MonoErrorCodes.ACCOUNT_NOT_FOUND
    }
    if (lowerMessage.includes('invalid') && lowerMessage.includes('account')) {
      return MonoErrorCodes.INVALID_ACCOUNT_ID
    }
    if (lowerMessage.includes('invalid') && lowerMessage.includes('code')) {
      return MonoErrorCodes.INVALID_CODE
    }
    if (lowerMessage.includes('rate') || lowerMessage.includes('limit')) {
      return MonoErrorCodes.RATE_LIMIT_EXCEEDED
    }
    if (lowerMessage.includes('unauthorized') || lowerMessage.includes('authentication')) {
      return MonoErrorCodes.UNAUTHORIZED
    }
    if (lowerMessage.includes('network') || lowerMessage.includes('connection')) {
      return MonoErrorCodes.NETWORK_ERROR
    }

    return MonoErrorCodes.UNKNOWN_ERROR
  }
}

/**
 * Create a Mono client instance with default configuration
 */
export function createMonoClient(config?: Partial<MonoConfig>): MonoClient {
  return new MonoClient(config)
}
