/**
 * Update Profile Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { UpdateProfileCommand, UpdateProfileHandler } from '../commands/update-profile'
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

  // Verify email to allow profile updates
  userResult.value.verifyEmail()

  return userResult.value
}

describe('UpdateProfileHandler', () => {
  let handler: UpdateProfileHandler
  let mockRepository: IUserRepository
  let mockUser: User

  beforeEach(() => {
    mockUser = createMockUser()

    // Create mock repository
    mockRepository = {
      findById: vi.fn().mockResolvedValue(Result.ok(mockUser)),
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

    handler = new UpdateProfileHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully update profile with first and last name', async () => {
      const command = new UpdateProfileCommand(mockUser.id.value, {
        firstName: 'John',
        lastName: 'Doe',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully update profile with address', async () => {
      const command = new UpdateProfileCommand(mockUser.id.value, {
        firstName: 'John',
        lastName: 'Doe',
        address: {
          street: '123 Main St',
          city: 'Lagos',
          state: 'Lagos State',
          country: 'Nigeria',
        },
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully update timezone and language', async () => {
      const command = new UpdateProfileCommand(mockUser.id.value, {
        timezone: 'Africa/Lagos',
        language: 'en',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should reject update with invalid user ID', async () => {
      const command = new UpdateProfileCommand('', {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
      }
    })

    it('should reject update with empty updates object', async () => {
      const command = new UpdateProfileCommand(mockUser.id.value, {})

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('APP_VALIDATION_ERROR')
        expect(result.error.message).toContain('No updates provided')
      }
    })

    it('should reject update when user not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Not found' })
      )

      const command = new UpdateProfileCommand('non-existent-id', {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('HANDLER_NOT_FOUND')
      }
    })

    it('should handle repository update failure', async () => {
      mockRepository.update = vi.fn().mockResolvedValue(
        Result.fail({ message: 'Database error' })
      )

      const command = new UpdateProfileCommand(mockUser.id.value, {
        firstName: 'John',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe('PERSISTENCE_ERROR')
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.updateProfile')
    })
  })
})
