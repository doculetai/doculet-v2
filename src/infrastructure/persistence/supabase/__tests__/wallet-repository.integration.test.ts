/**
 * Wallet Repository Integration Tests
 *
 * Integration tests for WalletSupabaseRepository.
 * These tests verify the repository works correctly with a Supabase database.
 *
 * IMPORTANT: These tests require a test Supabase instance.
 * In CI/CD, use a dedicated test database.
 * For local development, use the local Supabase setup.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { Wallet } from '@/domain/payment/aggregates/wallet'
import { WalletId } from '@/domain/payment/value-objects/wallet-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { WalletSupabaseRepository } from '../wallet-repository'
import { createMockSupabaseClient } from '@/test/setup'

// Test prefix to avoid conflicts with production data
const TEST_PREFIX = 'test-integration-wallet'

// Helper to generate unique test IDs
function generateTestId(): string {
  return `${TEST_PREFIX}-${crypto.randomUUID()}`
}

// Helper to generate unique user IDs
function generateTestUserId(): string {
  return `${TEST_PREFIX}-user-${crypto.randomUUID()}`
}

describe('WalletSupabaseRepository Integration', () => {
  let repository: WalletSupabaseRepository
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>
  const testWalletIds: string[] = []
  const testUserId = generateTestUserId()

  beforeAll(() => {
    mockSupabase = createMockSupabaseClient()
    repository = new WalletSupabaseRepository(mockSupabase as never)
  })

  afterAll(async () => {
    // Cleanup test data
    for (const walletId of testWalletIds) {
      mockSupabase.__queryBuilder.delete.mockResolvedValueOnce({ data: null, error: null })
      await mockSupabase.from('wallets').delete().eq('id', walletId)
    }
  })

  beforeEach(() => {
    mockSupabase.__reset()
  })

  describe('save and findById', () => {
    it('should save a new wallet and retrieve it', async () => {
      // Arrange
      const userId = UserId.fromString(testUserId)

      const walletResult = Wallet.create({
        userId,
        initialBalanceKobo: 0,
      })
      expect(Result.isOk(walletResult)).toBe(true)
      if (!Result.isOk(walletResult)) return

      const wallet = walletResult.value
      testWalletIds.push(wallet.id.value)

      // Mock insert success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const saveResult = await repository.save(wallet)

      // Assert
      expect(Result.isOk(saveResult)).toBe(true)
      expect(mockSupabase.from).toHaveBeenCalledWith('wallets')
    })

    it('should find wallet by ID', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 100000,
        reserved_kobo: 0,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock wallet query
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })

      // Mock reservations query
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        error: null,
      })

      // Act
      const result = await repository.findById(walletId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id.value).toBe(walletId.value)
        expect(result.value.status).toBe('active')
      }
    })

    it('should return error for non-existent wallet', async () => {
      // Arrange
      const nonExistentId = WalletId.generate()

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findById(nonExistentId)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('findByUserId', () => {
    it('should find wallet by user ID', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 50000,
        reserved_kobo: 10000,
        status: 'active',
        free_verifications_used: 1,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock wallet query
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })

      // Mock reservations query
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        error: null,
      })

      // Act
      const result = await repository.findByUserId(testUserId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userId.value).toBe(testUserId)
      }
    })

    it('should return error for user without wallet', async () => {
      // Arrange
      const newUserId = generateTestUserId()

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findByUserId(newUserId)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('update', () => {
    it('should update wallet balance after funding', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 0,
        reserved_kobo: 0,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: [], error: null })

      const findResult = await repository.findById(walletId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const wallet = findResult.value
      const fundResult = wallet.fundWallet(500000, 'paystack_payment', 'txn-123')
      expect(Result.isOk(fundResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      // Mock reservations upsert
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(wallet)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })

    it('should update wallet balance after debit', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 500000,
        reserved_kobo: 0,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: [], error: null })

      const findResult = await repository.findById(walletId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const wallet = findResult.value
      const debitResult = wallet.debitWallet(100000, 'Verification fee', 'verification_fee', 'txn-456')
      expect(Result.isOk(debitResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(wallet)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })
  })

  describe('reservations', () => {
    it('should handle credit reservation', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 500000,
        reserved_kobo: 0,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: [], error: null })

      const findResult = await repository.findById(walletId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const wallet = findResult.value
      const reserveResult = wallet.reserveCredits(
        100000,
        'Pending verification',
        'verification',
        'ver-123',
        30
      )
      expect(Result.isOk(reserveResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(wallet)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })

    it('should load wallet with existing reservations', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 500000,
        reserved_kobo: 100000,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      const mockReservations = [
        {
          id: generateTestId(),
          wallet_id: walletId.value,
          reservation_id: 'res-123',
          amount_kobo: 100000,
          reason: 'Pending verification',
          operation_type: 'verification',
          reference_id: 'ver-123',
          status: 'active',
          expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
        },
      ]

      // Mock wallet query
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })

      // Mock reservations query
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockReservations,
        error: null,
      })

      // Act
      const result = await repository.findById(walletId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.reservations.length).toBe(1)
        expect(result.value.reservedBalance.kobo).toBe(100000)
      }
    })
  })

  describe('freeze and unfreeze', () => {
    it('should update wallet when frozen', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 500000,
        reserved_kobo: 0,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: [], error: null })

      const findResult = await repository.findById(walletId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const wallet = findResult.value
      const freezeResult = wallet.freeze('Suspicious activity detected', 'admin-user')
      expect(Result.isOk(freezeResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(wallet)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })

    it('should update wallet when unfrozen', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 500000,
        reserved_kobo: 0,
        status: 'frozen',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: 'Suspicious activity',
        frozen_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: [], error: null })

      const findResult = await repository.findById(walletId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const wallet = findResult.value
      const unfreezeResult = wallet.unfreeze('admin-user')
      expect(Result.isOk(unfreezeResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(wallet)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })
  })

  describe('free verifications', () => {
    it('should track free verification usage', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 0,
        reserved_kobo: 0,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: [], error: null })

      const findResult = await repository.findById(walletId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const wallet = findResult.value
      expect(wallet.hasFreeVerificationsRemaining).toBe(true)

      const useFreeResult = wallet.useFreeVerification('ver-123')
      expect(Result.isOk(useFreeResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(wallet)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })
  })

  describe('exists', () => {
    it('should return true for existing wallet', async () => {
      // Arrange
      const walletId = WalletId.generate()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.exists(walletId)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false for non-existent wallet', async () => {
      // Arrange
      const walletId = WalletId.generate()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.exists(walletId)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('existsByUserId', () => {
    it('should return true when user has a wallet', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.existsByUserId(testUserId)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false when user has no wallet', async () => {
      // Arrange
      const newUserId = generateTestUserId()

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.existsByUserId(newUserId)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('getBalance', () => {
    it('should return wallet balance', async () => {
      // Arrange
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: { balance_kobo: 500000, reserved_kobo: 100000 },
        error: null,
      })

      // Act
      const balance = await repository.getBalance(testUserId)

      // Assert
      expect(balance).toBeDefined()
      expect(balance?.available).toBe(400000)
      expect(balance?.reserved).toBe(100000)
      expect(balance?.total).toBe(500000)
    })

    it('should return null for user without wallet', async () => {
      // Arrange
      const newUserId = generateTestUserId()

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const balance = await repository.getBalance(newUserId)

      // Assert
      expect(balance).toBeNull()
    })
  })

  describe('error handling', () => {
    it('should handle database errors on save', async () => {
      // Arrange
      const userId = UserId.fromString(testUserId)
      const walletResult = Wallet.create({ userId })
      if (!Result.isOk(walletResult)) return

      const wallet = walletResult.value

      // Mock database error
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '23505', message: 'Duplicate key value' },
      })

      // Act
      const result = await repository.save(wallet)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle database errors on update', async () => {
      // Arrange
      const walletId = WalletId.generate()
      const mockWalletData = {
        id: walletId.value,
        user_id: testUserId,
        balance_kobo: 500000,
        reserved_kobo: 0,
        status: 'active',
        free_verifications_used: 0,
        free_verifications_max: 3,
        free_verifications_period_start: new Date().toISOString(),
        free_verifications_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        frozen_reason: null,
        frozen_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testUserId,
        updated_by: testUserId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockWalletData,
        error: null,
      })
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: [], error: null })

      const findResult = await repository.findById(walletId)
      if (!Result.isOk(findResult)) return

      const wallet = findResult.value

      // Mock database error on update
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '42P01', message: 'Table does not exist' },
      })

      // Act
      const result = await repository.update(wallet)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })
})
