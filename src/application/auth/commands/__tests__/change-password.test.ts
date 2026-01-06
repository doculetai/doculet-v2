/**
 * Change Password Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ChangePasswordCommand, ChangePasswordHandler } from '../change-password'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

// Mock Password value object
vi.mock('@/domain/auth/value-objects/password', () => ({
  Password: {
    create: vi.fn((password: string) => {
      if (!password || password.length < 8) {
        return Result.fail({ code: 'VALIDATION_ERROR', message: 'Password must be at least 8 characters' })
      }
      return Result.ok({ value: password })
    }),
  },
}))

// Mock UserId
vi.mock('@/domain/user/value-objects', () => ({
  UserId: {
    fromTrusted: vi.fn((id: string) => ({ value: id })),
  },
}))

describe('ChangePasswordCommand', () => {
  it('should create a command with required fields', () => {
    const command = new ChangePasswordCommand(
      'user-123',
      'session-456',
      'currentPass123',
      'newPass456!'
    )

    expect(command.userId).toBe('user-123')
    expect(command.currentSessionId).toBe('session-456')
    expect(command.currentPassword).toBe('currentPass123')
    expect(command.newPassword).toBe('newPass456!')
    expect(command.commandType).toBe('auth.change_password')
    expect(command.revokeOtherSessions).toBe(true) // default
  })

  it('should create a command with optional fields', () => {
    const command = new ChangePasswordCommand(
      'user-123',
      'session-456',
      'currentPass123',
      'newPass456!',
      false,
      '192.168.1.1',
      'correlation-id-789'
    )

    expect(command.revokeOtherSessions).toBe(false)
    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.correlationId).toBe('correlation-id-789')
  })
})

describe('ChangePasswordHandler', () => {
  const mockUserRepository = {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
  }

  const mockSessionRepository = {
    findById: vi.fn(),
    findByToken: vi.fn(),
    findActiveByUserId: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
    deleteAllByUserId: vi.fn(),
    deleteExpired: vi.fn(),
    countActiveByUserId: vi.fn(),
  }

  const mockCredentialsRepository = {
    getPasswordHash: vi.fn(),
    updatePassword: vi.fn(),
  }

  const mockPasswordService = {
    verify: vi.fn(),
    hash: vi.fn(),
  }

  let handler: ChangePasswordHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new ChangePasswordHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof ChangePasswordHandler>[0],
      mockSessionRepository as unknown as ConstructorParameters<typeof ChangePasswordHandler>[1],
      mockCredentialsRepository,
      mockPasswordService
    )
  })

  describe('Successful password change scenarios', () => {
    it('should change password and revoke other sessions', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue('hashed-current-password')
      mockPasswordService.verify.mockImplementation((plain, hash) => {
        if (plain === 'currentPass123' && hash === 'hashed-current-password') return Promise.resolve(true)
        if (plain === 'newPass456!' && hash === 'hashed-current-password') return Promise.resolve(false)
        return Promise.resolve(false)
      })
      mockPasswordService.hash.mockResolvedValue('hashed-new-password')
      mockCredentialsRepository.updatePassword.mockResolvedValue(undefined)

      const mockOtherSession = {
        id: { value: 'other-session' },
        revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
      }
      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok([mockOtherSession]))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new ChangePasswordCommand(
        'user-123',
        'current-session',
        'currentPass123',
        'newPass456!'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.message).toBe('Password changed successfully')
        expect(result.value.sessionRevoked).toBe(true)
      }

      expect(mockCredentialsRepository.updatePassword).toHaveBeenCalledWith(
        'user-123',
        'hashed-new-password'
      )
      expect(mockOtherSession.revoke).toHaveBeenCalledWith('security')
    })

    it('should not revoke other sessions when revokeOtherSessions is false', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue('hashed-current-password')
      mockPasswordService.verify.mockImplementation((plain, hash) => {
        if (plain === 'currentPass123' && hash === 'hashed-current-password') return Promise.resolve(true)
        return Promise.resolve(false)
      })
      mockPasswordService.hash.mockResolvedValue('hashed-new-password')
      mockCredentialsRepository.updatePassword.mockResolvedValue(undefined)

      const command = new ChangePasswordCommand(
        'user-123',
        'current-session',
        'currentPass123',
        'newPass456!',
        false
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sessionRevoked).toBe(false)
      }

      expect(mockSessionRepository.findActiveByUserId).not.toHaveBeenCalled()
    })
  })

  describe('Validation error scenarios', () => {
    it('should fail when user not found', async () => {
      mockUserRepository.findById.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new ChangePasswordCommand(
        'user-123',
        'session-456',
        'currentPass123',
        'newPass456!'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should fail when no password is set for account', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue(null)

      const command = new ChangePasswordCommand(
        'user-123',
        'session-456',
        'currentPass123',
        'newPass456!'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('No password set for this account')
      }
    })

    it('should fail when current password is incorrect', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue('hashed-password')
      mockPasswordService.verify.mockResolvedValue(false)

      const command = new ChangePasswordCommand(
        'user-123',
        'session-456',
        'wrongPassword',
        'newPass456!'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should fail when new password is same as current', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue('hashed-password')
      mockPasswordService.verify.mockResolvedValue(true) // Both passwords verify as same

      const command = new ChangePasswordCommand(
        'user-123',
        'session-456',
        'samePassword123',
        'samePassword123'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('New password must be different from current password')
      }
    })

    it('should fail when new password does not meet requirements', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue('hashed-password')
      mockPasswordService.verify.mockResolvedValue(true)

      // Mock Password.create to fail for weak password
      const { Password } = await import('@/domain/auth/value-objects/password')
      ;(Password.create as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ code: 'VALIDATION_ERROR', message: 'Password too weak' })
      )

      const command = new ChangePasswordCommand(
        'user-123',
        'session-456',
        'currentPass123',
        'weak'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })
})
