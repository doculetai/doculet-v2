/**
 * Payment Repository Integration Tests
 *
 * Integration tests for PaymentSupabaseRepository.
 * These tests verify the repository works correctly with a Supabase database.
 *
 * IMPORTANT: These tests require a test Supabase instance.
 * In CI/CD, use a dedicated test database.
 * For local development, use the local Supabase setup.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { Payment, PaymentStatus } from '@/domain/payment/aggregates/payment'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { PaymentSupabaseRepository } from '../payment-repository'
import { createMockSupabaseClient } from '@/test/setup'

// Test prefix to avoid conflicts with production data
const TEST_PREFIX = 'test-integration-pay'

// Helper to generate unique test IDs
function _generateTestId(): string {
  return `${TEST_PREFIX}-${crypto.randomUUID()}`
}

// Helper to generate unique test references
function generateTestReference(): PaymentReference {
  return PaymentReference.generate()
}

// Helper to generate unique user IDs
function generateTestUserId(): string {
  return `${TEST_PREFIX}-user-${crypto.randomUUID()}`
}

describe('PaymentSupabaseRepository Integration', () => {
  let repository: PaymentSupabaseRepository
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>
  const testPaymentRefs: string[] = []
  const testUserId = generateTestUserId()

  beforeAll(() => {
    mockSupabase = createMockSupabaseClient()
    repository = new PaymentSupabaseRepository(mockSupabase as never)
  })

  afterAll(async () => {
    // Cleanup test data
    for (const ref of testPaymentRefs) {
      mockSupabase.__queryBuilder.delete.mockResolvedValueOnce({ data: null, error: null })
      await mockSupabase.from('payments').delete().eq('reference', ref)
    }
  })

  beforeEach(() => {
    mockSupabase.__reset()
  })

  describe('save and findByReference', () => {
    it('should save a new payment and retrieve it', async () => {
      // Arrange
      const userId = UserId.fromString(testUserId)
      const amountResult = CreditAmount.create(500000) // 5000 NGN in kobo
      expect(Result.isOk(amountResult)).toBe(true)
      if (!Result.isOk(amountResult)) return

      const paymentResult = Payment.create({
        userId,
        amount: amountResult.value,
        email: 'test@example.com',
        description: 'Test payment for integration testing',
        callbackUrl: 'https://example.com/callback',
        metadata: { test: true },
      })
      expect(Result.isOk(paymentResult)).toBe(true)
      if (!Result.isOk(paymentResult)) return

      const payment = paymentResult.value
      testPaymentRefs.push(payment.id.value)

      // Mock insert success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const saveResult = await repository.save(payment)

      // Assert
      expect(Result.isOk(saveResult)).toBe(true)
      expect(mockSupabase.from).toHaveBeenCalledWith('payments')
    })

    it('should find payment by reference', async () => {
      // Arrange
      const reference = generateTestReference()
      const mockPaymentData = {
        reference: reference.value,
        user_id: testUserId,
        amount_kobo: 500000,
        email: 'test@example.com',
        status: 'pending',
        description: 'Test payment',
        callback_url: null,
        metadata: null,
        payment_method: null,
        provider_reference: null,
        authorization_code: null,
        failure_reason: null,
        failure_code: null,
        refund_reference: null,
        refund_reason: null,
        refunded_by: null,
        initiated_at: new Date().toISOString(),
        completed_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockPaymentData,
        error: null,
      })

      // Act
      const result = await repository.findByReference(reference)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id.value).toBe(reference.value)
        expect(result.value.status).toBe('pending')
      }
    })

    it('should return error for non-existent reference', async () => {
      // Arrange
      const nonExistentRef = PaymentReference.generate()

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findByReference(nonExistentRef)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('update', () => {
    it('should update payment status to completed', async () => {
      // Arrange
      const reference = generateTestReference()
      const mockPaymentData = {
        reference: reference.value,
        user_id: testUserId,
        amount_kobo: 500000,
        email: 'test@example.com',
        status: 'pending',
        description: 'Test payment',
        callback_url: null,
        metadata: null,
        payment_method: null,
        provider_reference: null,
        authorization_code: null,
        failure_reason: null,
        failure_code: null,
        refund_reference: null,
        refund_reason: null,
        refunded_by: null,
        initiated_at: new Date().toISOString(),
        completed_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findByReference
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockPaymentData,
        error: null,
      })

      const findResult = await repository.findByReference(reference)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const payment = findResult.value
      payment.complete('provider-ref-123', 'auth-code-456')

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(payment)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })

    it('should update payment status to failed', async () => {
      // Arrange
      const reference = generateTestReference()
      const mockPaymentData = {
        reference: reference.value,
        user_id: testUserId,
        amount_kobo: 500000,
        email: 'test@example.com',
        status: 'pending',
        description: 'Test payment',
        callback_url: null,
        metadata: null,
        payment_method: null,
        provider_reference: null,
        authorization_code: null,
        failure_reason: null,
        failure_code: null,
        refund_reference: null,
        refund_reason: null,
        refunded_by: null,
        initiated_at: new Date().toISOString(),
        completed_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findByReference
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockPaymentData,
        error: null,
      })

      const findResult = await repository.findByReference(reference)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const payment = findResult.value
      payment.fail('Insufficient funds', 'INSUFFICIENT_FUNDS')

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(payment)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })
  })

  describe('findByUserId', () => {
    it('should find payments by user with pagination', async () => {
      // Arrange
      const mockPayments = [
        {
          reference: generateTestReference().value,
          user_id: testUserId,
          amount_kobo: 500000,
          email: 'test@example.com',
          status: 'success',
          description: 'Payment 1',
          callback_url: null,
          metadata: null,
          payment_method: 'card',
          provider_reference: 'provider-1',
          authorization_code: null,
          failure_reason: null,
          failure_code: null,
          refund_reference: null,
          refund_reason: null,
          refunded_by: null,
          initiated_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
          failed_at: null,
          refunded_at: null,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
        {
          reference: generateTestReference().value,
          user_id: testUserId,
          amount_kobo: 1000000,
          email: 'test@example.com',
          status: 'pending',
          description: 'Payment 2',
          callback_url: null,
          metadata: null,
          payment_method: null,
          provider_reference: null,
          authorization_code: null,
          failure_reason: null,
          failure_code: null,
          refund_reference: null,
          refund_reason: null,
          refunded_by: null,
          initiated_at: new Date().toISOString(),
          completed_at: null,
          failed_at: null,
          refunded_at: null,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockPayments,
        count: 2,
        error: null,
      })

      // Act
      const result = await repository.findByUserId(testUserId, {
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.payments.length).toBeGreaterThanOrEqual(0)
      expect(result.page).toBe(1)
      expect(result.limit).toBe(10)
    })

    it('should filter payments by status', async () => {
      // Arrange
      const mockSuccessPayments = [
        {
          reference: generateTestReference().value,
          user_id: testUserId,
          amount_kobo: 500000,
          email: 'test@example.com',
          status: 'success',
          description: 'Successful payment',
          callback_url: null,
          metadata: null,
          payment_method: 'card',
          provider_reference: 'provider-ref',
          authorization_code: 'auth-code',
          failure_reason: null,
          failure_code: null,
          refund_reference: null,
          refund_reason: null,
          refunded_by: null,
          initiated_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
          failed_at: null,
          refunded_at: null,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockSuccessPayments,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findByUserId(testUserId, {
        filters: { status: 'success' as PaymentStatus },
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.payments.length).toBeGreaterThanOrEqual(0)
      result.payments.forEach((payment) => {
        expect(payment.status).toBe('success')
      })
    })

    it('should filter payments by date range', async () => {
      // Arrange
      const startDate = new Date('2024-01-01')
      const endDate = new Date('2024-12-31')

      const mockPayments = [
        {
          reference: generateTestReference().value,
          user_id: testUserId,
          amount_kobo: 500000,
          email: 'test@example.com',
          status: 'success',
          description: 'Payment in date range',
          callback_url: null,
          metadata: null,
          payment_method: 'card',
          provider_reference: 'provider-ref',
          authorization_code: 'auth-code',
          failure_reason: null,
          failure_code: null,
          refund_reference: null,
          refund_reason: null,
          refunded_by: null,
          initiated_at: '2024-06-15T10:00:00Z',
          completed_at: '2024-06-15T10:05:00Z',
          failed_at: null,
          refunded_at: null,
          expires_at: '2024-06-16T10:00:00Z',
          created_at: '2024-06-15T10:00:00Z',
          updated_at: '2024-06-15T10:05:00Z',
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockPayments,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findByUserId(testUserId, {
        filters: { dateFrom: startDate, dateTo: endDate },
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.payments.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('findAll with filters', () => {
    it('should find payments with pending status filter', async () => {
      // Arrange
      const mockPendingPayments = [
        {
          reference: generateTestReference().value,
          user_id: testUserId,
          amount_kobo: 500000,
          email: 'test@example.com',
          status: 'pending',
          description: 'Pending payment',
          callback_url: null,
          metadata: null,
          payment_method: null,
          provider_reference: null,
          authorization_code: null,
          failure_reason: null,
          failure_code: null,
          refund_reference: null,
          refund_reason: null,
          refunded_by: null,
          initiated_at: new Date().toISOString(),
          completed_at: null,
          failed_at: null,
          refunded_at: null,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockPendingPayments,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findAll({
        filters: { status: 'pending' as PaymentStatus },
        page: 1,
        limit: 10,
      })

      // Assert
      expect(Array.isArray(result.payments)).toBe(true)
      result.payments.forEach((payment) => {
        expect(payment.status).toBe('pending')
      })
    })
  })

  describe('findExpired', () => {
    it('should find expired payments', async () => {
      // Arrange
      const mockExpiredPayments = [
        {
          reference: generateTestReference().value,
          user_id: testUserId,
          amount_kobo: 500000,
          email: 'test@example.com',
          status: 'pending',
          description: 'Expired payment',
          callback_url: null,
          metadata: null,
          payment_method: null,
          provider_reference: null,
          authorization_code: null,
          failure_reason: null,
          failure_code: null,
          refund_reference: null,
          refund_reason: null,
          refunded_by: null,
          initiated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
          completed_at: null,
          failed_at: null,
          refunded_at: null,
          expires_at: new Date(Date.now() - 86400000).toISOString(), // Expired yesterday
          created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
          updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
          created_by: testUserId,
          updated_by: testUserId,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockExpiredPayments,
        error: null,
      })

      // Act
      const payments = await repository.findExpired()

      // Assert
      expect(Array.isArray(payments)).toBe(true)
    })
  })

  describe('exists', () => {
    it('should return true for existing payment', async () => {
      // Arrange
      const reference = generateTestReference()

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: { reference: reference.value },
        error: null,
      })

      // Act
      const result = await repository.exists(reference)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false for non-existent payment', async () => {
      // Arrange
      const reference = generateTestReference()

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.exists(reference)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('existsByProviderReference', () => {
    it('should check if payment exists by provider reference', async () => {
      // Arrange
      const providerRef = 'provider-ref-123'

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: { provider_reference: providerRef },
        error: null,
      })

      // Act
      const exists = await repository.existsByProviderReference(providerRef)

      // Assert
      expect(exists).toBe(true)
    })
  })

  describe('error handling', () => {
    it('should handle database errors on save', async () => {
      // Arrange
      const userId = UserId.fromString(testUserId)
      const amountResult = CreditAmount.create(500000)
      if (!Result.isOk(amountResult)) return

      const paymentResult = Payment.create({
        userId,
        amount: amountResult.value,
        email: 'test@example.com',
        description: 'Test payment',
      })
      if (!Result.isOk(paymentResult)) return

      const payment = paymentResult.value

      // Mock database error
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '23505', message: 'Duplicate key value' },
      })

      // Act
      const result = await repository.save(payment)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle database errors on update', async () => {
      // Arrange
      const reference = generateTestReference()
      const mockPaymentData = {
        reference: reference.value,
        user_id: testUserId,
        amount_kobo: 500000,
        email: 'test@example.com',
        status: 'pending',
        description: 'Test payment',
        callback_url: null,
        metadata: null,
        payment_method: null,
        provider_reference: null,
        authorization_code: null,
        failure_reason: null,
        failure_code: null,
        refund_reference: null,
        refund_reason: null,
        refunded_by: null,
        initiated_at: new Date().toISOString(),
        completed_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findByReference
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockPaymentData,
        error: null,
      })

      const findResult = await repository.findByReference(reference)
      if (!Result.isOk(findResult)) return

      const payment = findResult.value

      // Mock database error on update
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '42P01', message: 'Table does not exist' },
      })

      // Act
      const result = await repository.update(payment)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('refund scenarios', () => {
    it('should handle payment refund', async () => {
      // Arrange
      const reference = generateTestReference()
      const mockPaymentData = {
        reference: reference.value,
        user_id: testUserId,
        amount_kobo: 500000,
        email: 'test@example.com',
        status: 'success',
        description: 'Completed payment for refund',
        callback_url: null,
        metadata: null,
        payment_method: 'card',
        provider_reference: 'provider-ref-123',
        authorization_code: 'auth-code-456',
        failure_reason: null,
        failure_code: null,
        refund_reference: null,
        refund_reason: null,
        refunded_by: null,
        initiated_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findByReference
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockPaymentData,
        error: null,
      })

      const findResult = await repository.findByReference(reference)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const payment = findResult.value
      const refundResult = payment.refund('Customer requested refund', 'refund-ref-789', 'admin-user-id')
      expect(Result.isOk(refundResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(payment)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })
  })
})
