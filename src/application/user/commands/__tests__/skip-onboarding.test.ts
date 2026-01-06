/**
 * Skip Onboarding Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { SkipOnboardingCommand, SkipOnboardingHandler } from '../skip-onboarding'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { IUserRepository } from '@/domain/user/repositories'
import { AppErrorCodes } from '@/application/shared/errors'

// Helper to create a mock user
function createMockUser(
  options: {
    role?: 'student' | 'sponsor' | 'university' | 'admin'
    status?: 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'
    emailVerified?: boolean
    profileCompleted?: boolean
    onboardingComplete?: boolean
  } = {}
): User {
  const {
    role = 'student',
    emailVerified = false,
    profileCompleted = false,
  } = options

  const emailResult = Email.create('test@example.com')
  const roleResult = UserRole.create(role)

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

  // Verify email if needed
  if (emailVerified) {
    user.verifyEmail()
  }

  // Complete profile if needed
  if (profileCompleted) {
    user.updateProfile({
      firstName: 'John',
      lastName: 'Doe',
    })
  }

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

describe('SkipOnboardingHandler', () => {
  let handler: SkipOnboardingHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new SkipOnboardingHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully skip onboarding for pending user', async () => {
      const mockUser = createMockUser({ status: 'pending' })
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new SkipOnboardingCommand(mockUser.id.value, 'User wants to explore first')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.skipped).toBe(true)
        expect(result.value.completedAt).toBeInstanceOf(Date)
        expect(result.value.skippedSteps).toContain('email_verification')
        expect(result.value.skippedSteps).toContain('profile_completion')
      }
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully skip onboarding for onboarding user', async () => {
      const mockUser = createMockUser({ emailVerified: true })
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new SkipOnboardingCommand(mockUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.skipped).toBe(true)
        // Email already verified so not in skipped list
        expect(result.value.skippedSteps).not.toContain('email_verification')
        expect(result.value.skippedSteps).toContain('profile_completion')
      }
    })

    it('should include all unfinished steps in skipped list', async () => {
      const mockUser = createMockUser({ status: 'pending' })
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new SkipOnboardingCommand(mockUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.skippedSteps).toContain('email_verification')
        expect(result.value.skippedSteps).toContain('profile_completion')
        expect(result.value.skippedSteps).toContain('phone_verification')
        expect(result.value.skippedSteps).toContain('identity_verification')
        expect(result.value.skippedSteps).toContain('role_specific_data')
      }
    })

    it('should reject skip for already completed onboarding', async () => {
      const mockUser = createMockUser({
        emailVerified: true,
        profileCompleted: true,
      })
      // Manually complete onboarding - simulate completed state
      const userState = mockUser.toState()
      userState.onboarding.completedAt = new Date()
      const completedUserResult = User.fromState(userState)

      if (!Result.isOk(completedUserResult)) {
        throw new Error('Failed to create completed user')
      }

      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(completedUserResult.value))

      const command = new SkipOnboardingCommand(completedUserResult.value.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already complete')
      }
    })

    it('should reject skip for active user', async () => {
      const mockUser = createMockUser({ emailVerified: true, profileCompleted: true })
      const userState = mockUser.toState()
      userState.status = 'active'
      const activeUserResult = User.fromState(userState)

      if (!Result.isOk(activeUserResult)) {
        throw new Error('Failed to create active user')
      }

      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(activeUserResult.value))

      const command = new SkipOnboardingCommand(activeUserResult.value.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject with invalid user ID format', async () => {
      const command = new SkipOnboardingCommand('')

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
      const command = new SkipOnboardingCommand('550e8400-e29b-41d4-a716-446655440001')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should reject for suspended user', async () => {
      const mockUser = createMockUser()
      const userState = mockUser.toState()
      userState.status = 'suspended'
      const suspendedUserResult = User.fromState(userState)

      if (!Result.isOk(suspendedUserResult)) {
        throw new Error('Failed to create suspended user')
      }

      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUserResult.value))

      const command = new SkipOnboardingCommand(suspendedUserResult.value.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('not in an onboarding state')
      }
    })

    it('should handle repository save failure', async () => {
      const mockUser = createMockUser({ status: 'pending' })
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

      const command = new SkipOnboardingCommand(mockUser.id.value)

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })

    it('should preserve correlation ID', async () => {
      const correlationId = 'test-correlation-id'
      const command = new SkipOnboardingCommand('user-id', 'reason', correlationId)

      expect(command.correlationId).toBe(correlationId)
    })
  })

  describe('handlesCommand', () => {
    it('should have correct command type', () => {
      expect(handler.handlesCommand).toBe('user.skipOnboarding')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new SkipOnboardingCommand('user-id', 'reason')
      expect(command.commandType).toBe('user.skipOnboarding')
    })

    it('should accept optional reason', () => {
      const command = new SkipOnboardingCommand('user-id', 'User prefers to skip')
      expect(command.reason).toBe('User prefers to skip')
    })

    it('should work without reason', () => {
      const command = new SkipOnboardingCommand('user-id')
      expect(command.reason).toBeUndefined()
    })
  })
})
