/**
 * Deactivate User Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { DeactivateUserCommand, DeactivateUserHandler } from '../deactivate-user'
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

describe('DeactivateUserHandler', () => {
  let handler: DeactivateUserHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new DeactivateUserHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully deactivate an active user', async () => {
      const activeUser = createMockUserWithStatus('active')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUser))

      const command = new DeactivateUserCommand(
        activeUser.id.value,
        'Taking a break from the platform'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should accept deactivation without reason', async () => {
      const activeUser = createMockUserWithStatus('active')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUser))

      const command = new DeactivateUserCommand(activeUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should accept valid feedback categories', async () => {
      const validCategories = [
        'not_needed',
        'too_expensive',
        'found_alternative',
        'too_complicated',
        'privacy_concerns',
        'other',
      ]

      for (const category of validCategories) {
        const activeUser = createMockUserWithStatus('active')
        mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUser))

        const command = new DeactivateUserCommand(
          activeUser.id.value,
          'Some reason',
          category
        )

        const result = await handler.execute(command)

        expect(Result.isOk(result)).toBe(true)
      }
    })

    it('should reject invalid feedback category', async () => {
      const activeUser = createMockUserWithStatus('active')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUser))

      const command = new DeactivateUserCommand(
        activeUser.id.value,
        'Some reason',
        'invalid_category'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid feedback category')
      }
    })

    it('should reject deactivation of pending user', async () => {
      const pendingUser = createMockUserWithStatus('pending')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(pendingUser))

      const command = new DeactivateUserCommand(pendingUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject deactivation of onboarding user', async () => {
      const onboardingUser = createMockUserWithStatus('onboarding')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(onboardingUser))

      const command = new DeactivateUserCommand(onboardingUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject deactivation of already deactivated user', async () => {
      const deactivatedUser = createMockUserWithStatus('deactivated')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deactivatedUser))

      const command = new DeactivateUserCommand(deactivatedUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should allow deactivation of suspended user', async () => {
      // Note: Domain model allows suspended -> deactivated transition
      // per profile-status.ts: suspended: ['active', 'deactivated', 'deleted']
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))

      const command = new DeactivateUserCommand(suspendedUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should reject deactivation of deleted user', async () => {
      const deletedUser = createMockUserWithStatus('deleted')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deletedUser))

      const command = new DeactivateUserCommand(deletedUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject with invalid user ID format', async () => {
      const command = new DeactivateUserCommand('')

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
      const command = new DeactivateUserCommand('550e8400-e29b-41d4-a716-446655440001')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should handle repository save failure', async () => {
      const activeUser = createMockUserWithStatus('active')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUser))
      mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

      const command = new DeactivateUserCommand(activeUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.deactivateUser')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new DeactivateUserCommand('user-id')
      expect(command.commandType).toBe('user.deactivateUser')
    })

    it('should store all properties correctly', () => {
      const command = new DeactivateUserCommand(
        'user-id',
        'Taking a break',
        'not_needed',
        'correlation-123'
      )

      expect(command.userId).toBe('user-id')
      expect(command.reason).toBe('Taking a break')
      expect(command.feedbackCategory).toBe('not_needed')
      expect(command.correlationId).toBe('correlation-123')
    })

    it('should allow all optional parameters to be undefined', () => {
      const command = new DeactivateUserCommand('user-id')
      expect(command.reason).toBeUndefined()
      expect(command.feedbackCategory).toBeUndefined()
    })
  })
})
