/**
 * Update Profile Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { UpdateProfileCommand, UpdateProfileHandler } from '../update-profile'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// Helper to create a mock user with specific status
function createMockUserWithStatus(status: string): User {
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

  const user = userResult.value
  const userState = user.toState()
  userState.status = status as 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'

  const rebuiltResult = User.fromState(userState)
  if (!Result.isOk(rebuiltResult)) {
    throw new Error('Failed to rebuild user from state')
  }

  return rebuiltResult.value
}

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

  // Verify email to move to onboarding status where profile can be updated
  const user = userResult.value
  user.verifyEmail()

  return user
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
    update: vi.fn().mockResolvedValue(Result.ok(undefined)),
    delete: vi.fn(),
    hardDelete: vi.fn(),
    countByRole: vi.fn(),
    countByStatus: vi.fn(),
    getStats: vi.fn(),
    findPendingDeletion: vi.fn(),
  }
}

describe('UpdateProfileHandler', () => {
  let handler: UpdateProfileHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new UpdateProfileHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully update firstName and lastName', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        firstName: 'John',
        lastName: 'Doe',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully update dateOfBirth', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        dateOfBirth: new Date('1990-01-15'),
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update nationality', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        nationality: 'Nigerian',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update address', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        address: {
          street: '123 Main St',
          city: 'Lagos',
          state: 'Lagos State',
          postalCode: '100001',
          country: 'Nigeria',
        },
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update avatar', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        avatar: 'https://example.com/avatar.jpg',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update timezone', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        timezone: 'Africa/Lagos',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update language', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        language: 'en',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update multiple fields at once', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        firstName: 'John',
        lastName: 'Doe',
        nationality: 'Nigerian',
        timezone: 'Africa/Lagos',
        language: 'en',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject update with empty updates object', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateProfileCommand(mockUser.id.value, {})

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('No updates provided')
      }
    })

    it('should reject update for suspended user', async () => {
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))

      const command = new UpdateProfileCommand(suspendedUser.id.value, {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject update for deleted user', async () => {
      const deletedUser = createMockUserWithStatus('deleted')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deletedUser))

      const command = new UpdateProfileCommand(deletedUser.id.value, {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject update for deactivated user', async () => {
      const deactivatedUser = createMockUserWithStatus('deactivated')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deactivatedUser))

      const command = new UpdateProfileCommand(deactivatedUser.id.value, {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should allow update for active user', async () => {
      const activeUser = createMockUserWithStatus('active')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUser))

      const command = new UpdateProfileCommand(activeUser.id.value, {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should allow update for onboarding user', async () => {
      const onboardingUser = createMockUserWithStatus('onboarding')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(onboardingUser))

      const command = new UpdateProfileCommand(onboardingUser.id.value, {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject with invalid user ID format', async () => {
      const command = new UpdateProfileCommand('', {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid user ID')
      }
    })

    it('should reject when user not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.fail({ message: 'Not found' }))

      // Use valid UUID format so we test the not-found case (not validation failure)
      const command = new UpdateProfileCommand('550e8400-e29b-41d4-a716-446655440001', {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should handle repository save failure', async () => {
      const mockUser = createMockUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

      const command = new UpdateProfileCommand(mockUser.id.value, {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.updateProfile')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new UpdateProfileCommand('user-id', { firstName: 'John' })
      expect(command.commandType).toBe('user.updateProfile')
    })

    it('should store all properties correctly', () => {
      const updates = {
        firstName: 'John',
        lastName: 'Doe',
        nationality: 'Nigerian',
      }
      const command = new UpdateProfileCommand('user-id', updates, 'correlation-123')

      expect(command.userId).toBe('user-id')
      expect(command.updates).toEqual(updates)
      expect(command.correlationId).toBe('correlation-123')
    })
  })
})
