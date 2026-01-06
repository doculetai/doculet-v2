/**
 * User Query Handler Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { GetUserByIdQuery, GetUserByIdHandler } from '../queries/get-user-by-id'
import { GetUserByEmailQuery, GetUserByEmailHandler } from '../queries/get-user-by-email'
import { GetUserProfileQuery, GetUserProfileHandler } from '../queries/get-user-profile'
import { GetUserSettingsQuery, GetUserSettingsHandler } from '../queries/get-user-settings'
import { GetOnboardingStatusQuery, GetOnboardingStatusHandler } from '../queries/get-onboarding-status'
import { ListUsersQuery, ListUsersHandler } from '../queries/list-users'
import { GetUserStatisticsQuery, GetUserStatisticsHandler } from '../queries/get-user-statistics'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'

// Helper to create a mock user
function createMockUser(): User {
  const emailResult = Email.create('test@example.com')
  const roleResult = UserRole.create('student')

  if (!Result.isOk(emailResult) || !Result.isOk(roleResult)) {
    throw new Error('Failed to create mock user')
  }

  const userResult = User.register({
    email: emailResult.value,
    role: roleResult.value,
  })

  if (!Result.isOk(userResult)) {
    throw new Error('Failed to register mock user')
  }

  return userResult.value
}

function createMockRepository(): IUserRepository {
  return {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    findByAuthId: vi.fn(),
    findMany: vi.fn(),
    findByRole: vi.fn(),
    existsByEmail: vi.fn(),
    exists: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    hardDelete: vi.fn(),
    countByRole: vi.fn(),
    countByStatus: vi.fn(),
    getStats: vi.fn(),
    findPendingDeletion: vi.fn(),
  }
}

describe('User Query Handlers', () => {
  let mockRepository: IUserRepository
  let mockUser: User

  beforeEach(() => {
    mockUser = createMockUser()
    mockRepository = createMockRepository()
  })

  describe('GetUserByIdHandler', () => {
    let handler: GetUserByIdHandler

    beforeEach(() => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      handler = new GetUserByIdHandler(mockRepository)
    })

    it('should return user DTO for valid ID', async () => {
      const query = new GetUserByIdQuery(mockUser.id.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id).toBe(mockUser.id.value)
        expect(result.value.email).toBe('test@example.com')
        expect(result.value.role).toBe('student')
      }
    })

    it('should return error for invalid ID format', async () => {
      const query = new GetUserByIdQuery('')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should return error when user not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Not found' })
      )
      // Use valid UUID format so we test the not-found case (not validation failure)
      const query = new GetUserByIdQuery('550e8400-e29b-41d4-a716-446655440001')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('user.getById')
    })
  })

  describe('GetUserByEmailHandler', () => {
    let handler: GetUserByEmailHandler

    beforeEach(() => {
      mockRepository.findByEmail = vi.fn().mockResolvedValue(Result.ok(mockUser))
      handler = new GetUserByEmailHandler(mockRepository)
    })

    it('should return user DTO for valid email', async () => {
      const query = new GetUserByEmailQuery('test@example.com')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.email).toBe('test@example.com')
      }
    })

    it('should return error for invalid email format', async () => {
      const query = new GetUserByEmailQuery('invalid-email')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('user.getByEmail')
    })
  })

  describe('GetUserProfileHandler', () => {
    let handler: GetUserProfileHandler

    beforeEach(() => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      handler = new GetUserProfileHandler(mockRepository)
    })

    it('should return profile DTO', async () => {
      const query = new GetUserProfileQuery(mockUser.id.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveProperty('firstName')
        expect(result.value).toHaveProperty('lastName')
        expect(result.value).toHaveProperty('address')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('user.getProfile')
    })
  })

  describe('GetUserSettingsHandler', () => {
    let handler: GetUserSettingsHandler

    beforeEach(() => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      handler = new GetUserSettingsHandler(mockRepository)
    })

    it('should return preferences DTO', async () => {
      const query = new GetUserSettingsQuery(mockUser.id.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveProperty('emailNotifications')
        expect(result.value).toHaveProperty('smsNotifications')
        expect(result.value).toHaveProperty('twoFactorEnabled')
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('user.getSettings')
    })
  })

  describe('GetOnboardingStatusHandler', () => {
    let handler: GetOnboardingStatusHandler

    beforeEach(() => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      handler = new GetOnboardingStatusHandler(mockRepository)
    })

    it('should return onboarding status DTO', async () => {
      const query = new GetOnboardingStatusQuery(mockUser.id.value)
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveProperty('completed')
        expect(result.value).toHaveProperty('currentStep')
        expect(result.value).toHaveProperty('totalSteps')
        expect(result.value).toHaveProperty('progress')
        expect(result.value.emailVerified).toBe(false)
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('user.getOnboardingStatus')
    })
  })

  describe('ListUsersHandler', () => {
    let handler: ListUsersHandler

    beforeEach(() => {
      mockRepository.findMany = vi.fn().mockResolvedValue({
        users: [mockUser],
        total: 1,
        page: 1,
        limit: 20,
        hasMore: false,
      })
      handler = new ListUsersHandler(mockRepository)
    })

    it('should return paginated user summaries', async () => {
      const query = new ListUsersQuery()
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.items).toHaveLength(1)
        expect(result.value.total).toBe(1)
        expect(result.value.page).toBe(1)
      }
    })

    it('should apply filters', async () => {
      const query = new ListUsersQuery({
        role: 'student',
        status: 'active',
      })
      await handler.execute(query)

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({
            role: 'student',
            status: 'active',
          }),
        })
      )
    })

    it('should apply sorting', async () => {
      const query = new ListUsersQuery(
        undefined,
        { field: 'createdAt', direction: 'desc' }
      )
      await handler.execute(query)

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          sort: { field: 'createdAt', direction: 'desc' },
        })
      )
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('user.listUsers')
    })
  })

  describe('GetUserStatisticsHandler', () => {
    let handler: GetUserStatisticsHandler

    beforeEach(() => {
      mockRepository.getStats = vi.fn().mockResolvedValue({
        total: 100,
        byRole: {
          student: 60,
          sponsor: 25,
          university: 10,
          admin: 5,
        },
        byStatus: {
          pending: 5,
          onboarding: 10,
          active: 70,
          suspended: 5,
          deactivated: 5,
          deleted: 5,
        },
        activeToday: 45,
        newThisWeek: 15,
      })
      handler = new GetUserStatisticsHandler(mockRepository)
    })

    it('should return user statistics DTO', async () => {
      const query = new GetUserStatisticsQuery()
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.total).toBe(100)
        expect(result.value.byRole.student).toBe(60)
        expect(result.value.byStatus.active).toBe(70)
        expect(result.value.activeToday).toBe(45)
        expect(result.value.newThisWeek).toBe(15)
      }
    })

    it('should have correct query type', () => {
      expect(handler.handlesQuery).toBe('user.getStatistics')
    })
  })
})
