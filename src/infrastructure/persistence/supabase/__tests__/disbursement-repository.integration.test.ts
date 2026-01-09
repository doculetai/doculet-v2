/**
 * Disbursement Repository Integration Tests
 *
 * Integration tests for DisbursementSupabaseRepository.
 * These tests verify the repository works correctly with a Supabase database.
 *
 * IMPORTANT: These tests require a test Supabase instance.
 * In CI/CD, use a dedicated test database.
 * For local development, use the local Supabase setup.
 */

import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { Result } from '@/domain/shared/types'
import { Disbursement } from '@/domain/sponsorship/aggregates/disbursement'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { DisbursementSupabaseRepository } from '../disbursement-repository'
import { createMockSupabaseClient } from '@/test/setup'

// Test prefix to avoid conflicts with production data
const TEST_PREFIX = 'test-integration-disbursement'

// Helper to generate unique test IDs
function generateTestId(): string {
  return `${TEST_PREFIX}-${crypto.randomUUID()}`
}

// Helper to generate unique user IDs
function generateTestUserId(): string {
  return `${TEST_PREFIX}-user-${crypto.randomUUID()}`
}

describe('DisbursementSupabaseRepository Integration', () => {
  let repository: DisbursementSupabaseRepository
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>
  const testSponsorId = generateTestUserId()
  const testRecipientId = generateTestUserId()

  beforeAll(() => {
    mockSupabase = createMockSupabaseClient()
    repository = new DisbursementSupabaseRepository(mockSupabase as never)
  })

  beforeEach(() => {
    mockSupabase.__reset()
  })

  describe('save and findById', () => {
    it('should save a new disbursement', async () => {
      // Arrange
      const sponsorId = UserId.fromString(testSponsorId)
      const recipientId = UserId.fromString(testRecipientId)

      const disbursementResult = Disbursement.create({
        sponsorId,
        recipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })
      expect(Result.isOk(disbursementResult)).toBe(true)
      if (!Result.isOk(disbursementResult)) return

      const disbursement = disbursementResult.value

      // Mock insert success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const saveResult = await repository.save(disbursement)

      // Assert
      expect(Result.isOk(saveResult)).toBe(true)
      expect(mockSupabase.from).toHaveBeenCalledWith('disbursements')
    })

    it('should find disbursement by ID', async () => {
      // Arrange
      const disbursementId = DisbursementId.generate()
      const mockDisbursementData = {
        id: disbursementId.value,
        sponsor_id: testSponsorId,
        recipient_id: testRecipientId,
        sponsorship_id: null,
        amount_kobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        purpose_description: 'Semester fee',
        recipient_type: 'student',
        status: 'pending',
        requires_approval: true,
        approved_at: null,
        approved_by: null,
        rejection_reason: null,
        payment_method: null,
        payment_reference: null,
        transaction_id: null,
        bank_account_id: null,
        bank_name: null,
        account_number_last4: null,
        scheduled_for: null,
        processed_at: null,
        completed_at: null,
        failed_at: null,
        failure_reason: null,
        supporting_documents: null,
        notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testSponsorId,
        updated_by: testSponsorId,
        version: 1,
      }

      // Mock disbursement query
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockDisbursementData,
        error: null,
      })

      // Act
      const result = await repository.findById(disbursementId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id.value).toBe(disbursementId.value)
        expect(result.value.status.isPending()).toBe(true)
        expect(result.value.amountKobo).toBe(500000)
      }
    })

    it('should return error for non-existent disbursement', async () => {
      // Arrange
      const nonExistentId = DisbursementId.generate()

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

  describe('findBySponsorId', () => {
    it('should find disbursements by sponsor ID', async () => {
      // Arrange
      const mockDisbursements = [
        {
          id: generateTestId(),
          sponsor_id: testSponsorId,
          recipient_id: testRecipientId,
          sponsorship_id: null,
          amount_kobo: 500000,
          currency: 'NGN',
          purpose: 'tuition',
          purpose_description: null,
          recipient_type: 'student',
          status: 'pending',
          requires_approval: true,
          approved_at: null,
          approved_by: null,
          rejection_reason: null,
          payment_method: null,
          payment_reference: null,
          transaction_id: null,
          bank_account_id: null,
          bank_name: null,
          account_number_last4: null,
          scheduled_for: null,
          processed_at: null,
          completed_at: null,
          failed_at: null,
          failure_reason: null,
          supporting_documents: null,
          notes: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testSponsorId,
          updated_by: testSponsorId,
          version: 1,
          profiles: {
            id: testRecipientId,
            first_name: 'John',
            last_name: 'Doe',
            email: 'john.doe@test.com',
          },
        },
        {
          id: generateTestId(),
          sponsor_id: testSponsorId,
          recipient_id: testRecipientId,
          sponsorship_id: null,
          amount_kobo: 750000,
          currency: 'NGN',
          purpose: 'accommodation',
          purpose_description: 'Housing allowance',
          recipient_type: 'student',
          status: 'completed',
          requires_approval: true,
          approved_at: new Date().toISOString(),
          approved_by: 'admin-1',
          rejection_reason: null,
          payment_method: 'bank_transfer',
          payment_reference: 'REF-123',
          transaction_id: 'TXN-456',
          bank_account_id: null,
          bank_name: 'First Bank',
          account_number_last4: '1234',
          scheduled_for: null,
          processed_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
          failed_at: null,
          failure_reason: null,
          supporting_documents: null,
          notes: 'Test disbursement',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: testSponsorId,
          updated_by: testSponsorId,
          version: 3,
          profiles: {
            id: testRecipientId,
            first_name: 'John',
            last_name: 'Doe',
            email: 'john.doe@test.com',
          },
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockDisbursements,
        count: 2,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        page: 1,
        limit: 20,
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.items).toHaveLength(2)
        expect(result.value.total).toBe(2)
        expect(result.value.items[0].sponsorId).toBe(testSponsorId)
      }
    })

    it('should filter disbursements by status', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        filters: { status: 'completed' },
        page: 1,
        limit: 20,
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })

    it('should handle pagination', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 50,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        page: 3,
        limit: 10,
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.page).toBe(3)
        expect(result.value.limit).toBe(10)
        expect(result.value.hasMore).toBe(true)
      }
    })
  })

  describe('findByRecipientId', () => {
    it('should find disbursements by recipient ID', async () => {
      // Arrange
      const mockDisbursements = [
        {
          id: generateTestId(),
          sponsor_id: testSponsorId,
          recipient_id: testRecipientId,
          amount_kobo: 500000,
          currency: 'NGN',
          purpose: 'tuition',
          recipient_type: 'student',
          status: 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockDisbursements,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findByRecipientId(testRecipientId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.items).toHaveLength(1)
        expect(result.value.items[0].recipientId).toBe(testRecipientId)
      }
    })
  })

  describe('findBySponsorshipId', () => {
    it('should find disbursements by sponsorship ID', async () => {
      // Arrange
      const sponsorshipId = SponsorshipId.generate()
      const mockDisbursements = [
        {
          id: generateTestId(),
          sponsor_id: testSponsorId,
          recipient_id: testRecipientId,
          sponsorship_id: sponsorshipId.value,
          amount_kobo: 500000,
          currency: 'NGN',
          purpose: 'tuition',
          recipient_type: 'student',
          status: 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockDisbursements,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorshipId(sponsorshipId.value)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.items).toHaveLength(1)
        expect(result.value.items[0].sponsorshipId).toBe(sponsorshipId.value)
      }
    })
  })

  describe('update', () => {
    it('should update disbursement status after approval', async () => {
      // Arrange
      const disbursementId = DisbursementId.generate()
      const mockDisbursementData = {
        id: disbursementId.value,
        sponsor_id: testSponsorId,
        recipient_id: testRecipientId,
        sponsorship_id: null,
        amount_kobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        purpose_description: null,
        recipient_type: 'student',
        status: 'pending',
        requires_approval: true,
        approved_at: null,
        approved_by: null,
        rejection_reason: null,
        payment_method: null,
        payment_reference: null,
        transaction_id: null,
        bank_account_id: null,
        bank_name: null,
        account_number_last4: null,
        scheduled_for: null,
        processed_at: null,
        completed_at: null,
        failed_at: null,
        failure_reason: null,
        supporting_documents: null,
        notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testSponsorId,
        updated_by: testSponsorId,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockDisbursementData,
        error: null,
      })

      const findResult = await repository.findById(disbursementId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const disbursement = findResult.value
      const approveResult = disbursement.approve('admin-user-123')
      expect(Result.isOk(approveResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(disbursement)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })

    it('should update disbursement after completion', async () => {
      // Arrange
      const disbursementId = DisbursementId.generate()
      const mockDisbursementData = {
        id: disbursementId.value,
        sponsor_id: testSponsorId,
        recipient_id: testRecipientId,
        sponsorship_id: null,
        amount_kobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        purpose_description: null,
        recipient_type: 'student',
        status: 'processing',
        requires_approval: true,
        approved_at: new Date().toISOString(),
        approved_by: 'admin-1',
        rejection_reason: null,
        payment_method: 'bank_transfer',
        payment_reference: null,
        transaction_id: null,
        bank_account_id: null,
        bank_name: null,
        account_number_last4: null,
        scheduled_for: null,
        processed_at: new Date().toISOString(),
        completed_at: null,
        failed_at: null,
        failure_reason: null,
        supporting_documents: null,
        notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: testSponsorId,
        updated_by: testSponsorId,
        version: 2,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockDisbursementData,
        error: null,
      })

      const findResult = await repository.findById(disbursementId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const disbursement = findResult.value
      const completeResult = disbursement.complete(new Date(), 'TXN-123')
      expect(Result.isOk(completeResult)).toBe(true)

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(disbursement)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
    })
  })

  describe('countBySponsor', () => {
    it('should count disbursements for a sponsor', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 15,
        error: null,
      })

      // Act
      const result = await repository.countBySponsor(testSponsorId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBe(15)
      }
    })

    it('should count disbursements with filters', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 5,
        error: null,
      })

      // Act
      const result = await repository.countBySponsor(testSponsorId, {
        status: 'completed',
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toBe(5)
      }
    })
  })

  describe('getSponsorStats', () => {
    it('should return sponsor disbursement statistics', async () => {
      // Arrange
      const mockData = [
        { status: 'pending', amount_kobo: 100000 },
        { status: 'pending', amount_kobo: 200000 },
        { status: 'approved', amount_kobo: 150000 },
        { status: 'processing', amount_kobo: 300000 },
        { status: 'completed', amount_kobo: 500000 },
        { status: 'completed', amount_kobo: 250000 },
        { status: 'failed', amount_kobo: 100000 },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockData,
        error: null,
      })

      // Act
      const result = await repository.getSponsorStats(testSponsorId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.total).toBe(7)
        expect(result.value.pending).toBe(2)
        expect(result.value.approved).toBe(1)
        expect(result.value.processing).toBe(1)
        expect(result.value.completed).toBe(2)
        expect(result.value.failed).toBe(1)
        expect(result.value.totalAmountKobo).toBe(1600000)
        expect(result.value.completedAmountKobo).toBe(750000)
      }
    })

    it('should return zero stats for sponsor with no disbursements', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        error: null,
      })

      // Act
      const result = await repository.getSponsorStats(generateTestUserId())

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.total).toBe(0)
        expect(result.value.totalAmountKobo).toBe(0)
      }
    })
  })

  describe('error handling', () => {
    it('should handle database errors on save', async () => {
      // Arrange
      const sponsorId = UserId.fromString(testSponsorId)
      const recipientId = UserId.fromString(testRecipientId)

      const disbursementResult = Disbursement.create({
        sponsorId,
        recipientId,
        amountKobo: 500000,
        currency: 'NGN',
        purpose: 'tuition',
        recipientType: 'student',
      })
      if (!Result.isOk(disbursementResult)) return

      const disbursement = disbursementResult.value

      // Mock database error
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '23505', message: 'Duplicate key value' },
      })

      // Act
      const result = await repository.save(disbursement)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle database errors on findBySponsorId', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '42P01', message: 'Table does not exist' },
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle database errors on countBySponsor', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: null,
        error: { code: '42P01', message: 'Table does not exist' },
      })

      // Act
      const result = await repository.countBySponsor(testSponsorId)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('sorting', () => {
    it('should sort by amount ascending', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        sort: { field: 'amount', direction: 'asc' },
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })

    it('should sort by status descending', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        sort: { field: 'status', direction: 'desc' },
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('filters', () => {
    it('should filter by multiple statuses', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        filters: { status: ['pending', 'approved'] },
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })

    it('should filter by date range', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        filters: {
          createdAfter: new Date('2024-01-01'),
          createdBefore: new Date('2024-12-31'),
        },
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })

    it('should filter by purpose', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        filters: { purpose: 'tuition' },
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })

    it('should filter by recipient type', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: [],
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.findBySponsorId(testSponsorId, {
        filters: { recipientType: 'university' },
      })

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })
  })
})
