/**
 * Update Settings Command Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { UpdateSettingsCommand, UpdateSettingsHandler } from '../update-settings'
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

function createActiveUser(): User {
  return createMockUserWithStatus('active')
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

describe('UpdateSettingsHandler', () => {
  let handler: UpdateSettingsHandler
  let mockRepository: IUserRepository

  beforeEach(() => {
    mockRepository = createMockRepository()
    handler = new UpdateSettingsHandler(mockRepository)
  })

  describe('execute', () => {
    it('should successfully update email notifications setting', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        emailNotifications: false,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockRepository.update).toHaveBeenCalledTimes(1)
    })

    it('should successfully update SMS notifications setting', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        smsNotifications: true,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update marketing emails setting', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        marketingEmails: false,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully enable 2FA with TOTP method', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        twoFactorEnabled: true,
        twoFactorMethod: 'totp',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully enable 2FA with SMS method', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        twoFactorEnabled: true,
        twoFactorMethod: 'sms',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully enable 2FA with email method', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        twoFactorEnabled: true,
        twoFactorMethod: 'email',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully disable 2FA', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        twoFactorEnabled: false,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should successfully update multiple settings at once', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        emailNotifications: true,
        smsNotifications: true,
        marketingEmails: false,
        twoFactorEnabled: true,
        twoFactorMethod: 'totp',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject update with empty settings object', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {})

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('No settings provided')
      }
    })

    it('should reject invalid 2FA method', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        twoFactorEnabled: true,
        twoFactorMethod: 'invalid' as 'totp',
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Invalid 2FA method')
      }
    })

    it('should reject update for suspended user', async () => {
      const suspendedUser = createMockUserWithStatus('suspended')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(suspendedUser))

      const command = new UpdateSettingsCommand(suspendedUser.id.value, {
        emailNotifications: false,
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

      const command = new UpdateSettingsCommand(deletedUser.id.value, {
        emailNotifications: false,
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

      const command = new UpdateSettingsCommand(deactivatedUser.id.value, {
        emailNotifications: false,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject update for pending user', async () => {
      const pendingUser = createMockUserWithStatus('pending')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(pendingUser))

      const command = new UpdateSettingsCommand(pendingUser.id.value, {
        emailNotifications: false,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject update for onboarding user', async () => {
      const onboardingUser = createMockUserWithStatus('onboarding')
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(onboardingUser))

      const command = new UpdateSettingsCommand(onboardingUser.id.value, {
        emailNotifications: false,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
      }
    })

    it('should reject with invalid user ID format', async () => {
      const command = new UpdateSettingsCommand('', {
        emailNotifications: false,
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
      const command = new UpdateSettingsCommand('550e8400-e29b-41d4-a716-446655440001', {
        emailNotifications: false,
      })

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })

    it('should handle repository save failure', async () => {
      const mockUser = createActiveUser()
      mockRepository.findById = vi.fn().mockResolvedValue(Result.ok(mockUser))
      mockRepository.update = vi.fn().mockResolvedValue(Result.fail({ message: 'Database error' }))

      const command = new UpdateSettingsCommand(mockUser.id.value, {
        emailNotifications: false,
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
      expect(handler.handlesCommand).toBe('user.updateSettings')
    })
  })

  describe('command properties', () => {
    it('should set command type correctly', () => {
      const command = new UpdateSettingsCommand('user-id', { emailNotifications: true })
      expect(command.commandType).toBe('user.updateSettings')
    })

    it('should store all properties correctly', () => {
      const settings = {
        emailNotifications: true,
        smsNotifications: true,
        twoFactorEnabled: true,
        twoFactorMethod: 'totp' as const,
      }
      const command = new UpdateSettingsCommand('user-id', settings, 'correlation-123')

      expect(command.userId).toBe('user-id')
      expect(command.settings).toEqual(settings)
      expect(command.correlationId).toBe('correlation-123')
    })
  })
})
