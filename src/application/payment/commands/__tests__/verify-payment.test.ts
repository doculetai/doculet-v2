/**
 * Verify Payment Command Tests
 *
 * Tests for the VerifyPaymentCommand handler.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { VerifyPaymentCommand, VerifyPaymentHandler } from '../verify-payment'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IPaymentService } from '@/domain/payment/services'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import { Payment } from '@/domain/payment/aggregates/payment'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { Money } from '@/domain/shared/value-objects/money'

describe('VerifyPaymentHandler', () => {
  let handler: VerifyPaymentHandler
  let mockPaymentRepository: IPaymentRepository
  let mockPaymentService: IPaymentService
  let mockTransactionRepository: ITransactionRepository
  let mockWalletRepository: IWalletRepository

  beforeEach(() => {
    mockPaymentRepository = {
      save: vi.fn(),
      update: vi.fn(),
      findByReference: vi.fn(),
    } as unknown as IPaymentRepository

    mockPaymentService = {
      isConfigured: vi.fn(() => true),
      verifyPayment: vi.fn(),
    } as unknown as IPaymentService

    mockTransactionRepository = {
      save: vi.fn(),
    } as unknown as ITransactionRepository

    mockWalletRepository = {
      findByUserId: vi.fn(),
      update: vi.fn(),
    } as unknown as IWalletRepository

    handler = new VerifyPaymentHandler(
      mockPaymentRepository,
      mockPaymentService,
      mockTransactionRepository,
      mockWalletRepository
    )
  })

  describe('execute', () => {
    it('should verify and complete payment successfully', async () => {
      const userIdResult = UserId.create('123e4567-e89b-42d3-a456-426614174000')
      if (!Result.isOk(userIdResult)) throw new Error('Failed to create userId')
      const userId = userIdResult.value

      const amountResult = CreditAmount.create(50000)
      if (!Result.isOk(amountResult)) throw new Error('Failed to create amount')
      const amount = amountResult.value

      const reference = PaymentReference.generate()
      const paymentResult = Payment.create({
        userId,
        amount,
        email: 'test@example.com',
        description: 'Test payment',
      })
      if (!Result.isOk(paymentResult)) throw new Error('Failed to create payment')
      const payment = paymentResult.value

      const providerRef = PaymentReference.generate()

      vi.mocked(mockPaymentRepository.findByReference).mockResolvedValue(
        Result.ok(payment)
      )

      const moneyResult = Money.fromAmount(500, 'NGN')
      if (!Result.isOk(moneyResult)) throw new Error('Failed to create money')

      vi.mocked(mockPaymentService.verifyPayment).mockResolvedValue(
        Result.ok({
          verified: true,
          status: 'success',
          reference: providerRef,
          amount: moneyResult.value,
          authorizationCode: 'auth_code_123',
          gatewayResponse: 'Successful',
        })
      )

      vi.mocked(mockPaymentRepository.update).mockResolvedValue(Result.ok(undefined))
      vi.mocked(mockTransactionRepository.save).mockResolvedValue(Result.ok(undefined))
      vi.mocked(mockWalletRepository.findByUserId).mockResolvedValue(
        Result.ok({
          fundWallet: vi.fn(() => Result.ok(undefined)),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Mock wallet object for testing; full IWallet interface not needed
        } as any)
      )
      vi.mocked(mockWalletRepository.update).mockResolvedValue(Result.ok(undefined))

      const command = new VerifyPaymentCommand(reference.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.verified).toBe(true)
        expect(result.value.status).toBe('success')
      }

      expect(mockPaymentService.verifyPayment).toHaveBeenCalled()
      expect(mockPaymentRepository.update).toHaveBeenCalled()
    })

    it('should return current status if payment already verified', async () => {
      const userIdResult = UserId.create('123e4567-e89b-42d3-a456-426614174000')
      if (!Result.isOk(userIdResult)) throw new Error('Failed to create userId')
      const userId = userIdResult.value

      const amountResult = CreditAmount.create(50000)
      if (!Result.isOk(amountResult)) throw new Error('Failed to create amount')
      const amount = amountResult.value

      const reference = PaymentReference.generate()
      const paymentResult = Payment.create({
        userId,
        amount,
        email: 'test@example.com',
        description: 'Test payment',
      })
      if (!Result.isOk(paymentResult)) throw new Error('Failed to create payment')
      const payment = paymentResult.value

      // Mark as completed
      payment.complete('provider_ref_123', 'auth_code')

      vi.mocked(mockPaymentRepository.findByReference).mockResolvedValue(
        Result.ok(payment)
      )

      const command = new VerifyPaymentCommand(reference.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.verified).toBe(true)
        expect(result.value.status).toBe('success')
      }

      // Should not call PayStack if already verified
      expect(mockPaymentService.verifyPayment).not.toHaveBeenCalled()
    })

    it('should fail if payment not found', async () => {
      vi.mocked(mockPaymentRepository.findByReference).mockResolvedValue(
        Result.fail(new Error('Payment not found'))
      )

      const command = new VerifyPaymentCommand('invalid-reference')

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should mark payment as failed if verification fails', async () => {
      const userIdResult = UserId.create('123e4567-e89b-42d3-a456-426614174000')
      if (!Result.isOk(userIdResult)) throw new Error('Failed to create userId')
      const userId = userIdResult.value

      const amountResult = CreditAmount.create(50000)
      if (!Result.isOk(amountResult)) throw new Error('Failed to create amount')
      const amount = amountResult.value

      const reference = PaymentReference.generate()
      const paymentResult = Payment.create({
        userId,
        amount,
        email: 'test@example.com',
        description: 'Test payment',
      })
      if (!Result.isOk(paymentResult)) throw new Error('Failed to create payment')
      const payment = paymentResult.value

      vi.mocked(mockPaymentRepository.findByReference).mockResolvedValue(
        Result.ok(payment)
      )

      vi.mocked(mockPaymentService.verifyPayment).mockResolvedValue(
        Result.fail(new Error('Verification failed'))
      )

      vi.mocked(mockPaymentRepository.update).mockResolvedValue(Result.ok(undefined))

      const command = new VerifyPaymentCommand(reference.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.verified).toBe(false)
        expect(result.value.status).toBe('failed')
      }

      expect(mockPaymentRepository.update).toHaveBeenCalled()
    })
  })
})

