/**
 * Payment Test Fixtures
 *
 * Provides test data factories for payments, subscriptions, and credits.
 */

import { generateTestId } from '@/test'

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'refunded'
export type PaymentMethod = 'paystack' | 'bank_transfer' | 'wallet'
export type SubscriptionStatus = 'active' | 'cancelled' | 'paused' | 'expired'
export type SubscriptionPlan = 'free' | 'basic' | 'premium'

export interface TestPayment {
  id: string
  userId: string
  amount: number
  currency: string
  status: PaymentStatus
  paymentMethod: PaymentMethod
  reference: string
  paystackReference?: string
  description?: string
  metadata?: Record<string, unknown>
  completedAt?: Date
  failedAt?: Date
  failureReason?: string
  createdAt: Date
  updatedAt: Date
}

export interface TestSubscription {
  id: string
  userId: string
  plan: SubscriptionPlan
  status: SubscriptionStatus
  currentPeriodStart: Date
  currentPeriodEnd: Date
  cancelAtPeriodEnd: boolean
  cancelledAt?: Date
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

export interface TestCreditPackage {
  id: string
  name: string
  description: string
  credits: number
  price: number
  currency: string
  isActive: boolean
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

/**
 * Base payment factory
 */
function createBasePayment(overrides: Partial<TestPayment> = {}): TestPayment {
  const now = new Date()
  const id = overrides.id ?? generateTestId()
  const userId = overrides.userId ?? generateTestId('user')
  const reference = overrides.reference ?? `PAY-${generateTestId()}`
  
  return {
    id,
    userId,
    amount: overrides.amount ?? 10000, // 100.00 in minor units
    currency: overrides.currency ?? 'NGN',
    status: overrides.status ?? 'pending',
    paymentMethod: overrides.paymentMethod ?? 'paystack',
    reference,
    paystackReference: overrides.paystackReference,
    description: overrides.description,
    metadata: overrides.metadata,
    completedAt: overrides.completedAt,
    failedAt: overrides.failedAt,
    failureReason: overrides.failureReason,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  }
}

/**
 * Payment fixtures
 */
export const PaymentFixtures = {
  /**
   * Pending payment
   */
  pending: (overrides: Partial<TestPayment> = {}): TestPayment => {
    return createBasePayment({
      status: 'pending',
      ...overrides,
    })
  },

  /**
   * Processing payment
   */
  processing: (overrides: Partial<TestPayment> = {}): TestPayment => {
    return createBasePayment({
      status: 'processing',
      paystackReference: overrides.paystackReference ?? `PS-${generateTestId()}`,
      ...overrides,
    })
  },

  /**
   * Completed payment
   */
  completed: (overrides: Partial<TestPayment> = {}): TestPayment => {
    const now = new Date()
    return createBasePayment({
      status: 'completed',
      paystackReference: overrides.paystackReference ?? `PS-${generateTestId()}`,
      completedAt: overrides.completedAt ?? now,
      metadata: {
        channel: 'card',
        gateway_response: 'Successful',
        ...overrides.metadata,
      },
      ...overrides,
    })
  },

  /**
   * Failed payment
   */
  failed: (overrides: Partial<TestPayment> = {}): TestPayment => {
    const now = new Date()
    return createBasePayment({
      status: 'failed',
      failedAt: overrides.failedAt ?? now,
      failureReason: overrides.failureReason ?? 'Insufficient funds',
      ...overrides,
    })
  },

  /**
   * Refunded payment
   */
  refunded: (overrides: Partial<TestPayment> = {}): TestPayment => {
    const now = new Date()
    return createBasePayment({
      status: 'refunded',
      completedAt: overrides.completedAt ?? new Date(now.getTime() - 86400000), // Yesterday
      metadata: {
        refundedAt: now.toISOString(),
        refundReason: 'Customer request',
        ...overrides.metadata,
      },
      ...overrides,
    })
  },
}

/**
 * Subscription fixtures
 */
export const SubscriptionFixtures = {
  /**
   * Active subscription
   */
  active: (overrides: Partial<TestSubscription> = {}): TestSubscription => {
    const now = new Date()
    const periodStart = overrides.currentPeriodStart ?? now
    const periodEnd = overrides.currentPeriodEnd ?? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) // 30 days
    
    return {
      id: overrides.id ?? generateTestId(),
      userId: overrides.userId ?? generateTestId('user'),
      plan: overrides.plan ?? 'basic',
      status: 'active',
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: overrides.cancelAtPeriodEnd ?? false,
      cancelledAt: overrides.cancelledAt,
      metadata: overrides.metadata,
      createdAt: overrides.createdAt ?? now,
      updatedAt: overrides.updatedAt ?? now,
    }
  },

  /**
   * Cancelled subscription
   */
  cancelled: (overrides: Partial<TestSubscription> = {}): TestSubscription => {
    const now = new Date()
    return {
      id: overrides.id ?? generateTestId(),
      userId: overrides.userId ?? generateTestId('user'),
      plan: overrides.plan ?? 'basic',
      status: 'cancelled',
      currentPeriodStart: overrides.currentPeriodStart ?? new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
      currentPeriodEnd: overrides.currentPeriodEnd ?? new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000),
      cancelAtPeriodEnd: true,
      cancelledAt: overrides.cancelledAt ?? now,
      metadata: overrides.metadata,
      createdAt: overrides.createdAt ?? new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
      updatedAt: overrides.updatedAt ?? now,
    }
  },

  /**
   * Paused subscription
   */
  paused: (overrides: Partial<TestSubscription> = {}): TestSubscription => {
    const now = new Date()
    return {
      id: overrides.id ?? generateTestId(),
      userId: overrides.userId ?? generateTestId('user'),
      plan: overrides.plan ?? 'premium',
      status: 'paused',
      currentPeriodStart: overrides.currentPeriodStart ?? new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      currentPeriodEnd: overrides.currentPeriodEnd ?? new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
      cancelAtPeriodEnd: false,
      cancelledAt: overrides.cancelledAt,
      metadata: {
        pausedAt: now.toISOString(),
        pauseReason: 'User request',
        ...overrides.metadata,
      },
      createdAt: overrides.createdAt ?? new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
      updatedAt: overrides.updatedAt ?? now,
    }
  },
}

/**
 * Credit package fixtures
 */
export const CreditPackageFixtures = {
  /**
   * Small credit package
   */
  small: (overrides: Partial<TestCreditPackage> = {}): TestCreditPackage => {
    const now = new Date()
    return {
      id: overrides.id ?? generateTestId(),
      name: 'Small Package',
      description: '10 verification credits',
      credits: 10,
      price: 5000, // 50.00 NGN
      currency: 'NGN',
      isActive: true,
      metadata: overrides.metadata,
      createdAt: overrides.createdAt ?? now,
      updatedAt: overrides.updatedAt ?? now,
    }
  },

  /**
   * Medium credit package
   */
  medium: (overrides: Partial<TestCreditPackage> = {}): TestCreditPackage => {
    const now = new Date()
    return {
      id: overrides.id ?? generateTestId(),
      name: 'Medium Package',
      description: '50 verification credits',
      credits: 50,
      price: 20000, // 200.00 NGN
      currency: 'NGN',
      isActive: true,
      metadata: overrides.metadata,
      createdAt: overrides.createdAt ?? now,
      updatedAt: overrides.updatedAt ?? now,
    }
  },

  /**
   * Large credit package
   */
  large: (overrides: Partial<TestCreditPackage> = {}): TestCreditPackage => {
    const now = new Date()
    return {
      id: overrides.id ?? generateTestId(),
      name: 'Large Package',
      description: '100 verification credits',
      credits: 100,
      price: 35000, // 350.00 NGN
      currency: 'NGN',
      isActive: true,
      metadata: overrides.metadata,
      createdAt: overrides.createdAt ?? now,
      updatedAt: overrides.updatedAt ?? now,
    }
  },

  /**
   * Inactive credit package
   */
  inactive: (overrides: Partial<TestCreditPackage> = {}): TestCreditPackage => {
    const now = new Date()
    return {
      id: overrides.id ?? generateTestId(),
      name: 'Old Package',
      description: 'Discontinued package',
      credits: 25,
      price: 15000,
      currency: 'NGN',
      isActive: false,
      metadata: overrides.metadata,
      createdAt: overrides.createdAt ?? new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
      updatedAt: overrides.updatedAt ?? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
    }
  },
}

/**
 * Get all test payments
 */
export function getAllTestPayments(): TestPayment[] {
  return [
    PaymentFixtures.pending(),
    PaymentFixtures.processing(),
    PaymentFixtures.completed(),
    PaymentFixtures.failed(),
    PaymentFixtures.refunded(),
  ]
}

/**
 * Get all test subscriptions
 */
export function getAllTestSubscriptions(): TestSubscription[] {
  return [
    SubscriptionFixtures.active(),
    SubscriptionFixtures.cancelled(),
    SubscriptionFixtures.paused(),
  ]
}

/**
 * Get all test credit packages
 */
export function getAllTestCreditPackages(): TestCreditPackage[] {
  return [
    CreditPackageFixtures.small(),
    CreditPackageFixtures.medium(),
    CreditPackageFixtures.large(),
    CreditPackageFixtures.inactive(),
  ]
}

