/**
 * Initialize Payment Command Handler Tests
 *
 * Comprehensive tests for the InitializePaymentHandler ensuring:
 * - Valid payment initialization
 * - Validation checks
 * - Error handling
 * - External service integration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { InitializePaymentCommand, InitializePaymentHandler } from '../initialize-payment'
import { Result } from '@/domain/shared/types'
import { Payment } from '@/domain/payment/aggregates/payment'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Money } from '@/domain/shared/value-objects/money'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { IPaymentService } from '@/domain/payment/services'
import { AppErrorCodes } from '@/application/shared/errors'

describe('InitializePaymentHandler', () => {
  let handler: InitializePaymentHandler
  let mockPaymentRepository: IPaymentRepository
  let mockPaymentService: IPaymentService
  let validUserId: UserId

  beforeEach(() => {
    validUserId = UserId.generate()

    mockPaymentRepository = {
      findByReference: vi.fn(),
      findByUserId: vi.fn(),
      save: vi.fn().mockResolvedValue(Result.ok(undefined)),
      update: vi.fn(),
      findMany: vi.fn(),
      exists: vi.fn(),
    }

    mockPaymentService = {
      isConfigured: vi.fn().mockReturnValue(true),
      initializePayment: vi.fn().mockResolvedValue(
        Result.ok({
          authorizationUrl: 'https://paystack.com/checkout/abc123',
          accessCode: 'access_code_123',
        })
      ),
      verifyPayment: vi.fn(),
      refundPayment: vi.fn(),
    }

    handler = new InitializePaymentHandler(mockPaymentRepository, mockPaymentService)
  })

  describe('execute', () => {
    it('should initialize payment successfully', async () => {
      const command = new InitializePaymentCommand(
        validUserId.value,
        10000, // 100 NGN
        'test@example.com',
        'Test payment'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.reference).toBeTruthy()
        expect(result.value.authorizationUrl).toBe('https://paystack.com/checkout/abc123')
        expect(result.value.accessCode).toBe('access_code_123')
      }
      expect(mockPaymentRepository.save).toHaveBeenCalled()
      expect(mockPaymentService.initializePayment).toHaveBeenCalled()
    })

    it('should reject when payment service is not configured', async () => {
      mockPaymentService.isConfigured = vi.fn().mockReturnValue(false)

      const command = new InitializePaymentCommand(
        validUserId.value,
        10000,
        'test@example.com',
        'Test payment'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.SERVICE_UNAVAILABLE)
      }
    })

    it('should reject invalid user ID', async () => {
      const command = new InitializePaymentCommand(
        'invalid-user-id',
        10000,
        'test@example.com',
        'Test payment'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid amount', async () => {
      const command = new InitializePaymentCommand(
        validUserId.value,
        -100, // Negative amount
        'test@example.com',
        'Test payment'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject invalid email', async () => {
      const command = new InitializePaymentCommand(
        validUserId.value,
        10000,
        'invalid-email',
        'Test payment'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should handle payment service initialization failure', async () => {
      mockPaymentService.initializePayment = vi.fn().mockResolvedValue(
        Result.fail(new Error('PayStack error'))
      )

      const command = new InitializePaymentCommand(
        validUserId.value,
        10000,
        'test@example.com',
        'Test payment'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.EXTERNAL_SERVICE_ERROR)
      }
    })

    it('should handle repository save failure', async () => {
      mockPaymentRepository.save = vi.fn().mockResolvedValue(
        Result.fail(new Error('Database error'))
      )

      const command = new InitializePaymentCommand(
        validUserId.value,
        10000,
        'test@example.com',
        'Test payment'
      )

      const result = await handler.execute(command)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})
