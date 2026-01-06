/**
 * Payment Coordinator Tests
 *
 * Tests that the PaymentCoordinator properly coordinates across bounded contexts
 * and uses injected dependencies correctly.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  PaymentCoordinator,
  createPaymentCoordinator,
  type PaymentCoordinatorDependencies,
  type ProcessPaymentCompletionInput,
  type AllocateCreditsInput,
  type RefundPaymentInput,
} from '../payment-coordinator'
import {
  createMockLogger,
  createMockEventBus,
  createMockPaymentRepository,
  createMockWalletRepository,
  createMockCreditRepository,
  createMockSubscriptionRepository,
  createMockUserRepository,
} from '@/test/mocks/di-mocks'
import { Result } from '@/domain/shared/types'
import { NotFoundError } from '@/domain/shared/errors'

// Mock the UserId value object to avoid validation issues
vi.mock('@/domain/user/value-objects', () => ({
  UserId: {
    create: vi.fn((id: string) => {
      if (!id || id.trim() === '') {
        return Result.fail(new Error('Invalid user ID'))
      }
      return Result.ok({ value: id })
    }),
  },
}))

vi.mock('@/domain/shared/value-objects/user-id', () => ({
  UserId: {
    fromTrusted: vi.fn((id: string) => ({ value: id })),
  },
}))

vi.mock('@/domain/payment/value-objects/payment-reference', () => ({
  PaymentReference: {
    create: vi.fn((ref: string) => {
      if (!ref || ref.trim() === '') {
        return Result.fail(new Error('Invalid payment reference'))
      }
      return Result.ok({ value: ref })
    }),
  },
}))

describe('PaymentCoordinator', () => {
  let coordinator: PaymentCoordinator
  let mockDeps: ReturnType<typeof createMockDependencies>

  function createMockDependencies() {
    return {
      paymentRepository: createMockPaymentRepository(),
      walletRepository: createMockWalletRepository(),
      creditRepository: createMockCreditRepository(),
      subscriptionRepository: createMockSubscriptionRepository(),
      userRepository: createMockUserRepository(),
      eventBus: createMockEventBus(),
      logger: createMockLogger(),
    }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockDeps = createMockDependencies()
    coordinator = createPaymentCoordinator(mockDeps as unknown as PaymentCoordinatorDependencies)
  })

  describe('constructor and factory', () => {
    it('should create coordinator with dependencies', () => {
      expect(coordinator).toBeInstanceOf(PaymentCoordinator)
    })

    it('should create coordinator using factory function', () => {
      const factoryCoordinator = createPaymentCoordinator(
        mockDeps as unknown as PaymentCoordinatorDependencies
      )
      expect(factoryCoordinator).toBeInstanceOf(PaymentCoordinator)
    })
  })

  describe('registerEventHandlers', () => {
    it('should subscribe to payment events', () => {
      coordinator.registerEventHandlers()

      expect(mockDeps.eventBus.subscribe).toHaveBeenCalledWith(
        'payment.completed',
        expect.any(Function)
      )
      expect(mockDeps.eventBus.subscribe).toHaveBeenCalledWith(
        'payment.failed',
        expect.any(Function)
      )
    })

    it('should subscribe to credit events', () => {
      coordinator.registerEventHandlers()

      expect(mockDeps.eventBus.subscribe).toHaveBeenCalledWith(
        'CreditPurchased',
        expect.any(Function)
      )
      expect(mockDeps.eventBus.subscribe).toHaveBeenCalledWith(
        'CreditExpired',
        expect.any(Function)
      )
    })
  })

  describe('dispose', () => {
    it('should unsubscribe from all events', () => {
      const unsubscribe1 = vi.fn()
      const unsubscribe2 = vi.fn()
      const unsubscribe3 = vi.fn()
      const unsubscribe4 = vi.fn()

      mockDeps.eventBus.subscribe
        .mockReturnValueOnce(unsubscribe1)
        .mockReturnValueOnce(unsubscribe2)
        .mockReturnValueOnce(unsubscribe3)
        .mockReturnValueOnce(unsubscribe4)

      coordinator.registerEventHandlers()
      coordinator.dispose()

      expect(unsubscribe1).toHaveBeenCalled()
      expect(unsubscribe2).toHaveBeenCalled()
      expect(unsubscribe3).toHaveBeenCalled()
      expect(unsubscribe4).toHaveBeenCalled()
    })
  })

  describe('getPaymentSummary', () => {
    it('should return payment summary for valid user', async () => {
      // Setup mocks
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.ok({ available: 10000, reserved: 2000, total: 12000 })
      )
      mockDeps.creditRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))
      mockDeps.subscriptionRepository.hasActiveSubscription.mockResolvedValue(false)
      mockDeps.paymentRepository.findByUserId.mockResolvedValue({
        payments: [],
        total: 5,
        page: 1,
        limit: 10,
        hasMore: false,
      })

      const result = await coordinator.getPaymentSummary('user-123')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userId).toBe('user-123')
        expect(result.value.walletBalance.available).toBe(10000)
        expect(result.value.walletBalance.reserved).toBe(2000)
        expect(result.value.recentPaymentsCount).toBe(5)
        expect(result.value.hasActiveSubscription).toBe(false)
      }
    })

    it('should return error for invalid user ID', async () => {
      const result = await coordinator.getPaymentSummary('')

      expect(Result.isOk(result)).toBe(false)
    })

    it('should return error for non-existent user', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(
        Result.fail(new NotFoundError('User', 'user-123'))
      )

      const result = await coordinator.getPaymentSummary('user-123')

      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle wallet not found gracefully', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.fail(new NotFoundError('Wallet', 'user-123'))
      )
      mockDeps.creditRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))
      mockDeps.subscriptionRepository.hasActiveSubscription.mockResolvedValue(false)
      mockDeps.paymentRepository.findByUserId.mockResolvedValue({ total: 0 })

      const result = await coordinator.getPaymentSummary('user-123')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.walletBalance).toEqual({ available: 0, reserved: 0, total: 0 })
      }
    })

    it('should include active subscription plan when present', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.ok({ available: 0, reserved: 0, total: 0 })
      )
      mockDeps.creditRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))
      mockDeps.subscriptionRepository.hasActiveSubscription.mockResolvedValue(true)
      mockDeps.subscriptionRepository.getCurrentPlanType.mockResolvedValue('premium')
      mockDeps.paymentRepository.findByUserId.mockResolvedValue({ total: 0 })

      const result = await coordinator.getPaymentSummary('user-123')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.hasActiveSubscription).toBe(true)
        expect(result.value.subscriptionPlan).toBe('premium')
      }
    })
  })

  describe('processPaymentCompletion', () => {
    const validInput: ProcessPaymentCompletionInput = {
      paymentReference: 'PAY-123456789012',
      userId: 'user-123',
      amountKobo: 100000,
      providerReference: 'PSK-REF-123',
      paymentType: 'wallet_topup',
    }

    it('should validate payment reference', async () => {
      const result = await coordinator.processPaymentCompletion({
        ...validInput,
        paymentReference: '',
      })

      expect(Result.isOk(result)).toBe(false)
    })

    it('should validate payment exists', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(
        Result.fail(new NotFoundError('Payment', 'PAY-123456789012'))
      )

      const result = await coordinator.processPaymentCompletion(validInput)

      expect(Result.isOk(result)).toBe(false)
    })

    it('should validate user exists', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))
      mockDeps.userRepository.findById.mockResolvedValue(
        Result.fail(new NotFoundError('User', 'user-123'))
      )

      const result = await coordinator.processPaymentCompletion(validInput)

      expect(Result.isOk(result)).toBe(false)
    })

    it('should reject unknown payment type', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))

      const result = await coordinator.processPaymentCompletion({
        ...validInput,
        paymentType: 'unknown_type' as 'wallet_topup',
      })

      expect(Result.isOk(result)).toBe(false)
    })

    it('should process wallet topup', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))

      // Mock wallet with fundWallet method
      const mockWallet = {
        fundWallet: vi.fn().mockReturnValue(Result.ok(undefined)),
        domainEvents: [],
        clearDomainEvents: vi.fn(),
      }
      mockDeps.walletRepository.findByUserId.mockResolvedValue(Result.ok(mockWallet))
      mockDeps.walletRepository.update.mockResolvedValue(Result.ok(undefined))

      const result = await coordinator.processPaymentCompletion({
        ...validInput,
        paymentType: 'wallet_topup',
      })

      expect(Result.isOk(result)).toBe(true)
      expect(mockWallet.fundWallet).toHaveBeenCalledWith(
        100000,
        'credit_purchase',
        expect.any(String)
      )
    })

    it('should process credit purchase', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.existsByUserId.mockResolvedValue(true)

      const result = await coordinator.processPaymentCompletion({
        ...validInput,
        paymentType: 'credit_purchase',
      })

      expect(Result.isOk(result)).toBe(true)
    })

    it('should process subscription payment', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))

      const result = await coordinator.processPaymentCompletion({
        ...validInput,
        paymentType: 'subscription',
        metadata: { plan: 'premium' },
      })

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('allocateCredits', () => {
    const validInput: AllocateCreditsInput = {
      userId: 'user-123',
      amountKobo: 50000,
      source: 'purchase',
      sourceReference: 'PAY-123',
    }

    it('should validate user exists', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(
        Result.fail(new NotFoundError('User', 'user-123'))
      )

      const result = await coordinator.allocateCredits(validInput)

      expect(Result.isOk(result)).toBe(false)
    })

    it('should verify wallet exists', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.existsByUserId.mockResolvedValue(false)

      const result = await coordinator.allocateCredits(validInput)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.message).toContain('wallet not found')
      }
    })

    it('should allocate credits and return credit ID', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.existsByUserId.mockResolvedValue(true)

      const result = await coordinator.allocateCredits(validInput)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toMatch(/^credit_\d+$/)
      }
    })

    it('should handle different credit sources', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.existsByUserId.mockResolvedValue(true)

      const sources: AllocateCreditsInput['source'][] = ['purchase', 'bonus', 'refund', 'sponsorship']

      for (const source of sources) {
        const result = await coordinator.allocateCredits({ ...validInput, source })
        expect(Result.isOk(result)).toBe(true)
      }
    })
  })

  describe('processRefund', () => {
    const validInput: RefundPaymentInput = {
      paymentReference: 'PAY-123456789012',
      userId: 'user-123',
      amountKobo: 50000,
      reason: 'Customer request',
      refundedBy: 'admin-456',
    }

    it('should validate payment reference', async () => {
      const result = await coordinator.processRefund({
        ...validInput,
        paymentReference: '',
      })

      expect(Result.isOk(result)).toBe(false)
    })

    it('should validate payment exists', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(
        Result.fail(new NotFoundError('Payment', 'PAY-123456789012'))
      )

      const result = await coordinator.processRefund(validInput)

      expect(Result.isOk(result)).toBe(false)
    })

    it('should validate user ID', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))

      const result = await coordinator.processRefund({
        ...validInput,
        userId: '',
      })

      expect(Result.isOk(result)).toBe(false)
    })

    it('should process refund successfully', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))

      const result = await coordinator.processRefund(validInput)

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('checkSufficientFunds', () => {
    it('should return sufficient for valid balance', async () => {
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.ok({ available: 50000, reserved: 0, total: 50000 })
      )
      mockDeps.creditRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))

      const result = await coordinator.checkSufficientFunds('user-123', 30000)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sufficient).toBe(true)
        expect(result.value.available).toBe(50000)
      }
    })

    it('should return insufficient for low balance', async () => {
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.ok({ available: 10000, reserved: 0, total: 10000 })
      )
      mockDeps.creditRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))

      const result = await coordinator.checkSufficientFunds('user-123', 30000)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sufficient).toBe(false)
        expect(result.value.available).toBe(10000)
      }
    })

    it('should include credits in available balance', async () => {
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.ok({ available: 10000, reserved: 0, total: 10000 })
      )
      mockDeps.creditRepository.findActiveByUserId.mockResolvedValue(
        Result.ok([
          { getRemainingAmount: () => ({ kobo: 15000 }) },
          { getRemainingAmount: () => ({ kobo: 10000 }) },
        ])
      )

      const result = await coordinator.checkSufficientFunds('user-123', 30000)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sufficient).toBe(true)
        expect(result.value.available).toBe(35000) // 10000 wallet + 25000 credits
      }
    })

    it('should return error for invalid user ID', async () => {
      const result = await coordinator.checkSufficientFunds('', 30000)

      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle wallet not found', async () => {
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.fail(new NotFoundError('Wallet', 'user-123'))
      )

      const result = await coordinator.checkSufficientFunds('user-123', 30000)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sufficient).toBe(false)
        expect(result.value.available).toBe(0)
      }
    })
  })

  describe('dependency injection usage', () => {
    it('should use injected logger for allocateCredits', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.existsByUserId.mockResolvedValue(true)

      await coordinator.allocateCredits({
        userId: 'user-123',
        amountKobo: 10000,
        source: 'bonus',
      })

      expect(mockDeps.logger.info).toHaveBeenCalled()
    })

    it('should use injected event bus when processing wallet topup', async () => {
      mockDeps.paymentRepository.findByReference.mockResolvedValue(Result.ok({}))
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))

      const mockWallet = {
        fundWallet: vi.fn().mockReturnValue(Result.ok(undefined)),
        domainEvents: [{ type: 'WalletFunded' }],
        clearDomainEvents: vi.fn(),
      }
      mockDeps.walletRepository.findByUserId.mockResolvedValue(Result.ok(mockWallet))
      mockDeps.walletRepository.update.mockResolvedValue(Result.ok(undefined))

      await coordinator.processPaymentCompletion({
        paymentReference: 'PAY-123456789012',
        userId: 'user-123',
        amountKobo: 10000,
        providerReference: 'PSK-123',
        paymentType: 'wallet_topup',
      })

      expect(mockDeps.eventBus.publishAll).toHaveBeenCalled()
    })

    it('should use payment repository when fetching summary', async () => {
      mockDeps.userRepository.findById.mockResolvedValue(Result.ok({ id: 'user-123' }))
      mockDeps.walletRepository.getBalanceByUserId.mockResolvedValue(
        Result.ok({ available: 0, reserved: 0, total: 0 })
      )
      mockDeps.creditRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))
      mockDeps.subscriptionRepository.hasActiveSubscription.mockResolvedValue(false)
      mockDeps.paymentRepository.findByUserId.mockResolvedValue({ total: 0 })

      await coordinator.getPaymentSummary('user-123')

      expect(mockDeps.paymentRepository.findByUserId).toHaveBeenCalled()
    })
  })
})
