/**
 * Activate User Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ActivateUserCommand, ActivateUserHandler } from '../activate-user'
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

describe('ActivateUserHandler', () => {
  let handler: ActivateUserHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new ActivateUserHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully activate a suspended user', async () => {
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))

      const command = new ActivateUserCommand(
        suspendedUser.id.value,
        'admin-user-id',
        'User complied with policies'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully activate a deactivated user', async () => {
      const deactivatedUser = createMockUserWithStatus('deactivated')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deactivatedUser))

      const command = new ActivateUserCommand(
        deactivatedUser.id.value,
        'admin-user-id',
        'User requested reactivation'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should accept activation without reason', async () => {
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))

      const command = new ActivateUserCommand(
        suspendedUser.id.value,
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject activation of pending user', async () => {
      const pendingUser = createMockUserWithStatus('pending')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(pendingUser))

      const command = new ActivateUserCommand(
        pendingUser.id.value,
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should allow activation of onboarding user (transitions to active)', async () => {
      // Note: The state machine allows onboarding → active transitions
      // So activating an onboarding user succeeds
      const onboardingUser = createMockUserWithStatus('onboarding')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(onboardingUser))

      const command = new ActivateUserCommand(
        onboardingUser.id.value,
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should reject activation of already active user', async () => {
      const activeUser = createMockUserWithStatus('active')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUser))

      const command = new ActivateUserCommand(
        activeUser.id.value,
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject activation of deleted user', async () => {
      const deletedUser = createMockUserWithStatus('deleted')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(deletedUser))

      const command = new ActivateUserCommand(
        deletedUser.id.value,
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject with invalid user ID format', async () => {
      const command = new ActivateUserCommand('', 'admin-user-id')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid user ID')
      }
    })

    it('should reject with empty activatedBy', async () => {
      // Use a valid UUID format for userId so we test the activatedBy validation
      const command = new ActivateUserCommand('550e8400-e29b-41d4-a716-446655440000', '')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Activated by user ID is required')
      }
    })

    it('should reject with whitespace-only activatedBy', async () => {
      // Use a valid UUID format for userId
      const command = new ActivateUserCommand('550e8400-e29b-41d4-a716-446655440000', '   ')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should reject when user not found', async () => {
      mockRepository.findById = vi.fn().mockResolvedValue(Result.fail({ message: 'Not found' }))

      // Use a valid UUID format so we test the not-found case (not validation failure)
      const command = new ActivateUserCommand('550e8400-e29b-41d4-a716-446655440001', 'admin-user-id')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should handle repository save failure', async () => {
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))
      mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

      const command = new ActivateUserCommand(
        suspendedUser.id.value,
        'admin-user-id'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.activateUser')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new ActivateUserCommand('user-id', 'admin-id')
      expect(command.commandType).toBe('user.activateUser')
    })

    it('should store all properties correctly', () => {
      const command = new ActivateUserCommand(
        'user-id',
        'admin-id',
        'Reactivation reason',
        'correlation-123'
      )

      expect(command.userId).toBe('user-id')
      expect(command.activatedBy).toBe('admin-id')
      expect(command.reason).toBe('Reactivation reason')
      expect(command.correlationId).toBe('correlation-123')
    })

    it('should allow optional reason', () => {
      const command = new ActivateUserCommand('user-id', 'admin-id')
      expect(command.reason).toBeUndefined()
    })
  })
})
