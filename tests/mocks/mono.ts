/**
 * Mono Mock Service
 *
 * Provides mock implementations for Mono API calls.
 * Used in integration tests to avoid actual API calls.
 */

import { vi } from 'vitest'
import { generateTestId } from '@/test'

export interface MonoAuthResponse {
  id: string
  code: string
  reauth_code: string
  account: {
    id: string
    name: string
    type: string
    accountNumber: string
    balance: number
    currency: string
    institution: {
      name: string
      type: string
      bankCode?: string
    }
  }
}

export interface MonoAccountResponse {
  id: string
  name: string
  type: string
  accountNumber: string
  balance: number
  currency: string
  institution: {
    name: string
    type: string
    bankCode?: string
  }
  createdAt: string
}

export interface MonoTransaction {
  id: string
  amount: number
  currency: string
  type: 'credit' | 'debit'
  category: string
  description: string
  date: string
  balance: number
}

export interface MonoStatementResponse {
  account: {
    id: string
    name: string
    accountNumber: string
  }
  statement: {
    period: {
      start: string
      end: string
    }
    transactions: MonoTransaction[]
    openingBalance: number
    closingBalance: number
  }
}

/**
 * Creates a mock Mono client
 */
export function createMockMonoClient() {
  const mockExchangeAuthCode = vi.fn()
  const mockGetAccount = vi.fn()
  const mockGetAccounts = vi.fn()
  const mockGetTransactions = vi.fn()
  const mockGetStatement = vi.fn()
  const mockSyncBalance = vi.fn()

  return {
    /**
     * Exchange auth code for account access
     */
    exchangeAuthCode: mockExchangeAuthCode,

    /**
     * Get account details
     */
    getAccount: mockGetAccount,

    /**
     * Get all accounts for user
     */
    getAccounts: mockGetAccounts,

    /**
     * Get account transactions
     */
    getTransactions: mockGetTransactions,

    /**
     * Get account statement
     */
    getStatement: mockGetStatement,

    /**
     * Sync account balance
     */
    syncBalance: mockSyncBalance,

    /**
     * Reset all mocks
     */
    __reset: () => {
      mockExchangeAuthCode.mockReset()
      mockGetAccount.mockReset()
      mockGetAccounts.mockReset()
      mockGetTransactions.mockReset()
      mockGetStatement.mockReset()
      mockSyncBalance.mockReset()
    },
  }
}

/**
 * Default mock responses
 */
export const MonoMocks = {
  /**
   * Successful auth code exchange
   */
  successfulAuth: (overrides: Partial<MonoAuthResponse> = {}): MonoAuthResponse => {
    const accountId = generateTestId()
    return {
      id: accountId,
      code: `code-${generateTestId()}`,
      reauth_code: `reauth-${generateTestId()}`,
      account: {
        id: accountId,
        name: 'Test Account',
        type: 'savings',
        accountNumber: '1234567890',
        balance: 50000,
        currency: 'NGN',
        institution: {
          name: 'Test Bank',
          type: 'bank',
          bankCode: '001',
        },
        ...overrides.account,
      },
      ...overrides,
    }
  },

  /**
   * Failed auth code exchange
   */
  failedAuth: (): { error: string; message: string } => {
    return {
      error: 'invalid_code',
      message: 'Invalid authorization code',
    }
  },

  /**
   * Account details
   */
  account: (overrides: Partial<MonoAccountResponse> = {}): MonoAccountResponse => {
    const accountId = overrides.id ?? generateTestId()
    return {
      id: accountId,
      name: 'Test Account',
      type: 'savings',
      accountNumber: '1234567890',
      balance: 50000,
      currency: 'NGN',
      institution: {
        name: 'Test Bank',
        type: 'bank',
        bankCode: '001',
      },
      createdAt: new Date().toISOString(),
      ...overrides,
    }
  },

  /**
   * List of accounts
   */
  accounts: (count: number = 2): MonoAccountResponse[] => {
    return Array.from({ length: count }, (_, i) =>
      MonoMocks.account({
        id: generateTestId(),
        name: `Test Account ${i + 1}`,
        accountNumber: `123456789${i}`,
        balance: (i + 1) * 25000,
      })
    )
  },

  /**
   * Account transactions
   */
  transactions: (count: number = 10): MonoTransaction[] => {
    const now = new Date()
    return Array.from({ length: count }, (_, i) => {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const amount = (Math.random() * 10000 + 1000) * (i % 2 === 0 ? 1 : -1)
      
      return {
        id: generateTestId(),
        amount: Math.abs(amount),
        currency: 'NGN',
        type: amount > 0 ? 'credit' : 'debit',
        category: i % 2 === 0 ? 'transfer' : 'payment',
        description: `Transaction ${i + 1}`,
        date: date.toISOString(),
        balance: 50000 - i * 1000,
      }
    })
  },

  /**
   * Account statement
   */
  statement: (overrides: Partial<MonoStatementResponse> = {}): MonoStatementResponse => {
    const now = new Date()
    const startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const transactions = MonoMocks.transactions(30)
    
    return {
      account: {
        id: generateTestId(),
        name: 'Test Account',
        accountNumber: '1234567890',
        ...overrides.account,
      },
      statement: {
        period: {
          start: startDate.toISOString(),
          end: now.toISOString(),
          ...overrides.statement?.period,
        },
        transactions: transactions,
        openingBalance: 30000,
        closingBalance: 50000,
        ...overrides.statement,
      },
      ...overrides,
    }
  },

  /**
   * Successful balance sync
   */
  successfulBalanceSync: (balance: number = 50000) => {
    return {
      success: true,
      balance,
      syncedAt: new Date().toISOString(),
    }
  },
}

