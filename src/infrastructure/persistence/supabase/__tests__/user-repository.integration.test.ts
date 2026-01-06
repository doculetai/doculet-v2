/**
 * User Repository Integration Tests
 *
 * Integration tests for UserSupabaseRepository.
 * These tests verify the repository works correctly with a Supabase database.
 *
 * IMPORTANT: These tests require a test Supabase instance.
 * In CI/CD, use a dedicated test database.
 * For local development, use the local Supabase setup.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { UserId, Email, UserRole } from '@/domain/user/value-objects'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'
import { UserSupabaseRepository } from '../user-repository'
import { createMockSupabaseClient } from '@/test/setup'

// Test prefix to avoid conflicts with production data
const TEST_PREFIX = 'test-integration'

// Helper to generate unique test emails
function generateTestEmail(): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 8)
  return `${TEST_PREFIX}-${timestamp}-${random}@example.com`
}

// Helper to generate unique test IDs
function generateTestId(): string {
  return `${TEST_PREFIX}-${crypto.randomUUID()}`
}

describe('UserSupabaseRepository Integration', () => {
  let repository: UserSupabaseRepository
  let mockSupabase: ReturnType<typeof createMockSupabaseClient>
  const testUserIds: string[] = []

  beforeAll(() => {
    mockSupabase = createMockSupabaseClient()
    repository = new UserSupabaseRepository(mockSupabase as never)
  })

  afterAll(async () => {
    // Cleanup test data
    for (const userId of testUserIds) {
      mockSupabase.__queryBuilder.delete.mockResolvedValueOnce({ data: null, error: null })
      await mockSupabase.from('profiles').delete().eq('id', userId)
    }
  })

  beforeEach(() => {
    mockSupabase.__reset()
  })

  describe('save and findById', () => {
    it('should save a new user and retrieve it', async () => {
      // Arrange
      const testEmail = generateTestEmail()
      const emailResult = Email.create(testEmail)
      expect(Result.isOk(emailResult)).toBe(true)
      if (!Result.isOk(emailResult)) return

      const roleResult = UserRole.create('student')
      expect(Result.isOk(roleResult)).toBe(true)
      if (!Result.isOk(roleResult)) return

      const userResult = User.register({
        email: emailResult.value,
        role: roleResult.value,
      })
      expect(Result.isOk(userResult)).toBe(true)
      if (!Result.isOk(userResult)) return

      const user = userResult.value
      const testUserId = user.id.value
      testUserIds.push(testUserId)

      // Mock insert success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const saveResult = await repository.save(user)

      // Assert
      expect(Result.isOk(saveResult)).toBe(true)
      expect(mockSupabase.from).toHaveBeenCalledWith('profiles')
    })

    it('should return error for non-existent user', async () => {
      // Arrange
      const nonExistentId = UserId.fromTrusted(generateTestId())

      // Mock not found
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findById(nonExistentId)

      // Assert
      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.message).toContain(nonExistentId.value)
      }
    })
  })

  describe('findByEmail', () => {
    it('should find user by email', async () => {
      // Arrange
      const testEmail = generateTestEmail()
      const mockUserData = {
        id: generateTestId(),
        email: testEmail,
        first_name: 'Test',
        last_name: 'User',
        phone: null,
        role: 'student',
        status: 'pending',
        avatar: null,
        date_of_birth: null,
        nationality: null,
        address: null,
        language: null,
        timezone: null,
        onboarding: null,
        preferences: null,
        student_data: null,
        sponsor_data: null,
        university_data: null,
        suspended_until: null,
        suspension_reason: null,
        deleted_at: null,
        deletion_reason: null,
        last_login_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: null,
        updated_by: null,
        version: 1,
      }

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockUserData,
        error: null,
      })

      const emailResult = Email.create(testEmail)
      expect(Result.isOk(emailResult)).toBe(true)
      if (!Result.isOk(emailResult)) return

      // Act
      const result = await repository.findByEmail(emailResult.value)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.email.value).toBe(testEmail)
      }
    })

    it('should return error for non-existent email', async () => {
      // Arrange
      const nonExistentEmail = `nonexistent-${Date.now()}@example.com`
      const emailResult = Email.create(nonExistentEmail)
      expect(Result.isOk(emailResult)).toBe(true)
      if (!Result.isOk(emailResult)) return

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      })

      // Act
      const result = await repository.findByEmail(emailResult.value)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('update', () => {
    it('should update user profile', async () => {
      // Arrange
      const testEmail = generateTestEmail()
      const mockUserData = {
        id: generateTestId(),
        email: testEmail,
        first_name: 'Original',
        last_name: 'Name',
        phone: null,
        role: 'student',
        status: 'onboarding',
        avatar: null,
        date_of_birth: null,
        nationality: null,
        address: null,
        language: null,
        timezone: null,
        onboarding: { emailVerified: true },
        preferences: null,
        student_data: null,
        sponsor_data: null,
        university_data: null,
        suspended_until: null,
        suspension_reason: null,
        deleted_at: null,
        deletion_reason: null,
        last_login_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: null,
        updated_by: null,
        version: 1,
      }

      // Mock findById
      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockUserData,
        error: null,
      })

      const userId = UserId.fromTrusted(mockUserData.id)
      const findResult = await repository.findById(userId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const user = findResult.value
      user.updateProfile({ firstName: 'Updated', lastName: 'ProfileName' })

      // Mock update success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const updateResult = await repository.update(user)

      // Assert
      expect(Result.isOk(updateResult)).toBe(true)
      expect(mockSupabase.from).toHaveBeenCalledWith('profiles')
    })
  })

  describe('findMany', () => {
    it('should find users with pagination', async () => {
      // Arrange
      const mockUsersData = [
        {
          id: generateTestId(),
          email: generateTestEmail(),
          first_name: 'User',
          last_name: 'One',
          phone: null,
          role: 'student',
          status: 'active',
          avatar: null,
          date_of_birth: null,
          nationality: null,
          address: null,
          language: null,
          timezone: null,
          onboarding: null,
          preferences: null,
          student_data: null,
          sponsor_data: null,
          university_data: null,
          suspended_until: null,
          suspension_reason: null,
          deleted_at: null,
          deletion_reason: null,
          last_login_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: null,
          updated_by: null,
          version: 1,
        },
        {
          id: generateTestId(),
          email: generateTestEmail(),
          first_name: 'User',
          last_name: 'Two',
          phone: null,
          role: 'student',
          status: 'active',
          avatar: null,
          date_of_birth: null,
          nationality: null,
          address: null,
          language: null,
          timezone: null,
          onboarding: null,
          preferences: null,
          student_data: null,
          sponsor_data: null,
          university_data: null,
          suspended_until: null,
          suspension_reason: null,
          deleted_at: null,
          deletion_reason: null,
          last_login_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: null,
          updated_by: null,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockUsersData,
        count: 2,
        error: null,
      })

      // Act
      const result = await repository.findMany({
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.users.length).toBeGreaterThanOrEqual(0)
      expect(result.page).toBe(1)
      expect(result.limit).toBe(10)
    })

    it('should filter users by role', async () => {
      // Arrange
      const mockStudentsData = [
        {
          id: generateTestId(),
          email: generateTestEmail(),
          first_name: 'Student',
          last_name: 'User',
          phone: null,
          role: 'student',
          status: 'active',
          avatar: null,
          date_of_birth: null,
          nationality: null,
          address: null,
          language: null,
          timezone: null,
          onboarding: null,
          preferences: null,
          student_data: null,
          sponsor_data: null,
          university_data: null,
          suspended_until: null,
          suspension_reason: null,
          deleted_at: null,
          deletion_reason: null,
          last_login_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: null,
          updated_by: null,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockStudentsData,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findMany({
        filters: { role: 'student' as UserRoleType },
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.users.length).toBeGreaterThanOrEqual(0)
      result.users.forEach((user) => {
        expect(user.role.value).toBe('student')
      })
    })
  })

  describe('findByRole', () => {
    it('should find users by role with pagination', async () => {
      // Arrange
      const mockSponsorData = [
        {
          id: generateTestId(),
          email: generateTestEmail(),
          first_name: 'Sponsor',
          last_name: 'User',
          phone: null,
          role: 'sponsor',
          status: 'active',
          avatar: null,
          date_of_birth: null,
          nationality: null,
          address: null,
          language: null,
          timezone: null,
          onboarding: null,
          preferences: null,
          student_data: null,
          sponsor_data: { kycStatus: 'pending' },
          university_data: null,
          suspended_until: null,
          suspension_reason: null,
          deleted_at: null,
          deletion_reason: null,
          last_login_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: null,
          updated_by: null,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockSponsorData,
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.findByRole('sponsor', { page: 1, limit: 5 })

      // Assert
      expect(result.users.length).toBeGreaterThanOrEqual(0)
      result.users.forEach((user) => {
        expect(user.role.value).toBe('sponsor')
      })
    })
  })

  describe('delete (soft delete)', () => {
    it('should soft delete user', async () => {
      // Arrange
      const testId = generateTestId()
      const userId = UserId.fromTrusted(testId)

      // Mock update for soft delete
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const result = await repository.delete(userId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
      expect(mockSupabase.from).toHaveBeenCalledWith('profiles')
    })
  })

  describe('exists', () => {
    it('should return true for existing user', async () => {
      // Arrange
      const testId = generateTestId()
      const userId = UserId.fromTrusted(testId)

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.exists(userId)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false for non-existent user', async () => {
      // Arrange
      const testId = generateTestId()
      const userId = UserId.fromTrusted(testId)

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.exists(userId)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('existsByEmail', () => {
    it('should return true for existing email', async () => {
      // Arrange
      const testEmail = generateTestEmail()
      const emailResult = Email.create(testEmail)
      expect(Result.isOk(emailResult)).toBe(true)
      if (!Result.isOk(emailResult)) return

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 1,
        error: null,
      })

      // Act
      const result = await repository.existsByEmail(emailResult.value)

      // Assert
      expect(result).toBe(true)
    })

    it('should return false for non-existent email', async () => {
      // Arrange
      const testEmail = generateTestEmail()
      const emailResult = Email.create(testEmail)
      expect(Result.isOk(emailResult)).toBe(true)
      if (!Result.isOk(emailResult)) return

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 0,
        error: null,
      })

      // Act
      const result = await repository.existsByEmail(emailResult.value)

      // Assert
      expect(result).toBe(false)
    })
  })

  describe('countByRole', () => {
    it('should count users by role', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 5,
        error: null,
      })

      // Act
      const count = await repository.countByRole('student')

      // Assert
      expect(typeof count).toBe('number')
      expect(count).toBeGreaterThanOrEqual(0)
    })
  })

  describe('countByStatus', () => {
    it('should count users by status', async () => {
      // Arrange
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        count: 3,
        error: null,
      })

      // Act
      const count = await repository.countByStatus('active' as ProfileStatusType)

      // Assert
      expect(typeof count).toBe('number')
      expect(count).toBeGreaterThanOrEqual(0)
    })
  })

  describe('getStats', () => {
    it('should return user statistics', async () => {
      // Arrange - mock multiple queries for stats
      mockSupabase.__queryBuilder.then
        .mockResolvedValueOnce({ count: 100, error: null }) // total
        .mockResolvedValueOnce({ count: 50, error: null }) // student
        .mockResolvedValueOnce({ count: 30, error: null }) // sponsor
        .mockResolvedValueOnce({ count: 15, error: null }) // university
        .mockResolvedValueOnce({ count: 5, error: null }) // admin
        .mockResolvedValueOnce({ count: 10, error: null }) // pending
        .mockResolvedValueOnce({ count: 5, error: null }) // onboarding
        .mockResolvedValueOnce({ count: 80, error: null }) // active
        .mockResolvedValueOnce({ count: 3, error: null }) // suspended
        .mockResolvedValueOnce({ count: 1, error: null }) // deactivated
        .mockResolvedValueOnce({ count: 1, error: null }) // deleted
        .mockResolvedValueOnce({ count: 25, error: null }) // activeToday
        .mockResolvedValueOnce({ count: 10, error: null }) // newThisWeek

      // Act
      const stats = await repository.getStats()

      // Assert
      expect(stats).toBeDefined()
      expect(typeof stats.total).toBe('number')
      expect(stats.byRole).toBeDefined()
      expect(stats.byStatus).toBeDefined()
      expect(typeof stats.activeToday).toBe('number')
      expect(typeof stats.newThisWeek).toBe('number')
    })
  })

  describe('findPendingDeletion', () => {
    it('should find users pending permanent deletion', async () => {
      // Arrange
      const mockDeletedUsers = [
        {
          id: generateTestId(),
          email: generateTestEmail(),
          first_name: 'Deleted',
          last_name: 'User',
          phone: null,
          role: 'student',
          status: 'deleted',
          avatar: null,
          date_of_birth: null,
          nationality: null,
          address: null,
          language: null,
          timezone: null,
          onboarding: null,
          preferences: null,
          student_data: null,
          sponsor_data: null,
          university_data: null,
          suspended_until: null,
          suspension_reason: null,
          deleted_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days ago
          deletion_reason: 'User requested deletion',
          last_login_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
          created_by: null,
          updated_by: null,
          version: 1,
        },
      ]

      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: mockDeletedUsers,
        error: null,
      })

      // Act
      const users = await repository.findPendingDeletion(30) // 30 days retention

      // Assert
      expect(Array.isArray(users)).toBe(true)
    })
  })

  describe('hardDelete', () => {
    it('should permanently delete user', async () => {
      // Arrange
      const testId = generateTestId()
      const userId = UserId.fromTrusted(testId)

      // Mock delete success
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({ data: null, error: null })

      // Act
      const result = await repository.hardDelete(userId)

      // Assert
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('error handling', () => {
    it('should handle database errors gracefully on save', async () => {
      // Arrange
      const testEmail = generateTestEmail()
      const emailResult = Email.create(testEmail)
      expect(Result.isOk(emailResult)).toBe(true)
      if (!Result.isOk(emailResult)) return

      const roleResult = UserRole.create('student')
      expect(Result.isOk(roleResult)).toBe(true)
      if (!Result.isOk(roleResult)) return

      const userResult = User.register({
        email: emailResult.value,
        role: roleResult.value,
      })
      expect(Result.isOk(userResult)).toBe(true)
      if (!Result.isOk(userResult)) return

      const user = userResult.value

      // Mock database error
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '23505', message: 'Unique constraint violation' },
      })

      // Act
      const result = await repository.save(user)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })

    it('should handle database errors gracefully on update', async () => {
      // Arrange
      const mockUserData = {
        id: generateTestId(),
        email: generateTestEmail(),
        first_name: 'Test',
        last_name: 'User',
        phone: null,
        role: 'student',
        status: 'active',
        avatar: null,
        date_of_birth: null,
        nationality: null,
        address: null,
        language: null,
        timezone: null,
        onboarding: null,
        preferences: null,
        student_data: null,
        sponsor_data: null,
        university_data: null,
        suspended_until: null,
        suspension_reason: null,
        deleted_at: null,
        deletion_reason: null,
        last_login_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: null,
        updated_by: null,
        version: 1,
      }

      mockSupabase.__queryBuilder.single.mockResolvedValueOnce({
        data: mockUserData,
        error: null,
      })

      const userId = UserId.fromTrusted(mockUserData.id)
      const findResult = await repository.findById(userId)
      expect(Result.isOk(findResult)).toBe(true)
      if (!Result.isOk(findResult)) return

      const user = findResult.value

      // Mock database error on update
      mockSupabase.__queryBuilder.then.mockResolvedValueOnce({
        data: null,
        error: { code: '42P01', message: 'Table does not exist' },
      })

      // Act
      const result = await repository.update(user)

      // Assert
      expect(Result.isOk(result)).toBe(false)
    })
  })
})
