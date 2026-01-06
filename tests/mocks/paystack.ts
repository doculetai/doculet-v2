/**
 * PayStack Mock Service
 *
 * Provides mock implementations for PayStack API calls.
 * Used in integration tests to avoid actual API calls.
 */

import { vi } from 'vitest'
import { generateTestId } from '@/test'

export interface PayStackInitializeResponse {
  status: boolean
  message: string
  data: {
    authorization_url: string
    access_code: string
    reference: string
  }
}

export interface PayStackVerifyResponse {
  status: boolean
  message: string
  data: {
    id: number
    domain: string
    status: string
    reference: string
    amount: number
    currency: string
    channel: string
    paid_at: string | null
    created_at: string
    customer: {
      email: string
      customer_code: string
    }
    metadata?: Record<string, unknown>
  }
}

export interface PayStackWebhookEvent {
  event: string
  data: {
    id: number
    domain: string
    status: string
    reference: string
    amount: number
    currency: string
    channel: string
    paid_at: string | null
    created_at: string
    customer: {
      email: string
      customer_code: string
    }
    metadata?: Record<string, unknown>
  }
}

/**
 * Creates a mock PayStack client
 */
export function createMockPayStackClient() {
  const mockInitialize = vi.fn()
  const mockVerify = vi.fn()
  const mockVerifyWebhook = vi.fn()

  return {
    /**
     * Initialize a payment
     */
    initialize: mockInitialize,

    /**
     * Verify a payment
     */
    verify: mockVerify,

    /**
     * Verify webhook signature
     */
    verifyWebhook: mockVerifyWebhook,

    /**
     * Reset all mocks
     */
    __reset: () => {
      mockInitialize.mockReset()
      mockVerify.mockReset()
      mockVerifyWebhook.mockReset()
    },
  }
}

/**
 * Default mock responses
 */
export const PayStackMocks = {
  /**
   * Successful payment initialization
   */
  successfulInitialize: (overrides: Partial<PayStackInitializeResponse> = {}): PayStackInitializeResponse => {
    const reference = `PAY-${generateTestId()}`
    return {
      status: true,
      message: 'Authorization URL created',
      data: {
        authorization_url: `https://checkout.paystack.com/${reference}`,
        access_code: `access-${generateTestId()}`,
        reference,
        ...overrides.data,
      },
      ...overrides,
    }
  },

  /**
   * Failed payment initialization
   */
  failedInitialize: (): PayStackInitializeResponse => {
    return {
      status: false,
      message: 'Invalid amount',
      data: {
        authorization_url: '',
        access_code: '',
        reference: '',
      },
    }
  },

  /**
   * Successful payment verification
   */
  successfulVerify: (overrides: Partial<PayStackVerifyResponse> = {}): PayStackVerifyResponse => {
    const reference = overrides.data?.reference ?? `PAY-${generateTestId()}`
    const now = new Date()
    
    return {
      status: true,
      message: 'Verification successful',
      data: {
        id: Math.floor(Math.random() * 1000000),
        domain: 'test',
        status: 'success',
        reference,
        amount: 10000,
        currency: 'NGN',
        channel: 'card',
        paid_at: now.toISOString(),
        created_at: now.toISOString(),
        customer: {
          email: 'test@example.com',
          customer_code: `CUS-${generateTestId()}`,
        },
        metadata: {},
        ...overrides.data,
      },
      ...overrides,
    }
  },

  /**
   * Pending payment verification
   */
  pendingVerify: (overrides: Partial<PayStackVerifyResponse> = {}): PayStackVerifyResponse => {
    const reference = overrides.data?.reference ?? `PAY-${generateTestId()}`
    const now = new Date()
    
    return {
      status: true,
      message: 'Payment pending',
      data: {
        id: Math.floor(Math.random() * 1000000),
        domain: 'test',
        status: 'pending',
        reference,
        amount: 10000,
        currency: 'NGN',
        channel: 'card',
        paid_at: null,
        created_at: now.toISOString(),
        customer: {
          email: 'test@example.com',
          customer_code: `CUS-${generateTestId()}`,
        },
        metadata: {},
        ...overrides.data,
      },
      ...overrides,
    }
  },

  /**
   * Failed payment verification
   */
  failedVerify: (overrides: Partial<PayStackVerifyResponse> = {}): PayStackVerifyResponse => {
    const reference = overrides.data?.reference ?? `PAY-${generateTestId()}`
    const now = new Date()
    
    return {
      status: true,
      message: 'Payment failed',
      data: {
        id: Math.floor(Math.random() * 1000000),
        domain: 'test',
        status: 'failed',
        reference,
        amount: 10000,
        currency: 'NGN',
        channel: 'card',
        paid_at: null,
        created_at: now.toISOString(),
        customer: {
          email: 'test@example.com',
          customer_code: `CUS-${generateTestId()}`,
        },
        metadata: {},
        ...overrides.data,
      },
      ...overrides,
    }
  },

  /**
   * Webhook event for successful payment
   */
  webhookSuccess: (overrides: Partial<PayStackWebhookEvent> = {}): PayStackWebhookEvent => {
    const reference = overrides.data?.reference ?? `PAY-${generateTestId()}`
    const now = new Date()
    
    return {
      event: 'charge.success',
      data: {
        id: Math.floor(Math.random() * 1000000),
        domain: 'test',
        status: 'success',
        reference,
        amount: 10000,
        currency: 'NGN',
        channel: 'card',
        paid_at: now.toISOString(),
        created_at: now.toISOString(),
        customer: {
          email: 'test@example.com',
          customer_code: `CUS-${generateTestId()}`,
        },
        metadata: {},
        ...overrides.data,
      },
      ...overrides,
    }
  },

  /**
   * Webhook event for failed payment
   */
  webhookFailure: (overrides: Partial<PayStackWebhookEvent> = {}): PayStackWebhookEvent => {
    const reference = overrides.data?.reference ?? `PAY-${generateTestId()}`
    const now = new Date()
    
    return {
      event: 'charge.failed',
      data: {
        id: Math.floor(Math.random() * 1000000),
        domain: 'test',
        status: 'failed',
        reference,
        amount: 10000,
        currency: 'NGN',
        channel: 'card',
        paid_at: null,
        created_at: now.toISOString(),
        customer: {
          email: 'test@example.com',
          customer_code: `CUS-${generateTestId()}`,
        },
        metadata: {},
        ...overrides.data,
      },
      ...overrides,
    }
  },
}

