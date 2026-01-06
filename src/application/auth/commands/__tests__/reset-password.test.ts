/**
 * Reset Password Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ResetPasswordCommand, ResetPasswordHandler } from '../reset-password'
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

describe('ResetPasswordCommand', () => {
  it('should create a command with required fields', () => {
    const command = new ResetPasswordCommand('reset-token-123', 'newPassword456!')

    expect(command.token).toBe('reset-token-123')
    expect(command.newPassword).toBe('newPassword456!')
    expect(command.commandType).toBe('auth.reset_password')
  })

  it('should create a command with optional fields', () => {
    const command = new ResetPasswordCommand(
      'reset-token-123',
      'newPassword456!',
      '192.168.1.1',
      'correlation-id-789'
    )

    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.correlationId).toBe('correlation-id-789')
  })
})

describe('ResetPasswordHandler', () => {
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

  const mockResetTokenRepository = {
    create: vi.fn(),
    findByToken: vi.fn(),
    markAsUsed: vi.fn(),
    deleteByUserId: vi.fn(),
    deleteExpired: vi.fn(),
  }

  const mockCredentialsRepository = {
    getPasswordHash: vi.fn(),
    updatePassword: vi.fn(),
  }

  const mockPasswordService = {
    verify: vi.fn(),
    hash: vi.fn(),
  }

  let handler: ResetPasswordHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new ResetPasswordHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof ResetPasswordHandler>[0],
      mockSessionRepository as unknown as ConstructorParameters<typeof ResetPasswordHandler>[1],
      mockResetTokenRepository,
      mockCredentialsRepository,
      mockPasswordService
    )
  })

  describe('Successful password reset scenarios', () => {
    it('should reset password and revoke all sessions', async () => {
      const mockToken = {
        token: 'reset-token-123',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
        used: false,
        createdAt: new Date(),
      }

      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
      }

      mockResetTokenRepository.findByToken.mockResolvedValue(mockToken)
      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockPasswordService.hash.mockResolvedValue('hashed-new-password')
      mockCredentialsRepository.updatePassword.mockResolvedValue(undefined)
      mockResetTokenRepository.markAsUsed.mockResolvedValue(undefined)
      mockSessionRepository.deleteAllByUserId.mockResolvedValue(Result.ok(3))

      const command = new ResetPasswordCommand('reset-token-123', 'newPassword456!')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.message).toBe('Password has been reset successfully')
        expect(result.value.sessionRevoked).toBe(true)
      }

      expect(mockCredentialsRepository.updatePassword).toHaveBeenCalledWith(
        'user-123',
        'hashed-new-password'
      )
      expect(mockResetTokenRepository.markAsUsed).toHaveBeenCalledWith('reset-token-123')
      expect(mockSessionRepository.deleteAllByUserId).toHaveBeenCalledWith('user-123')
    })
  })

  describe('Error scenarios', () => {
    it('should fail when token is not found', async () => {
      mockResetTokenRepository.findByToken.mockResolvedValue(null)

      const command = new ResetPasswordCommand('invalid-token', 'newPassword456!')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should fail when token is expired', async () => {
      const mockToken = {
        token: 'reset-token-123',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
        used: false,
        createdAt: new Date(),
      }

      mockResetTokenRepository.findByToken.mockResolvedValue(mockToken)
      mockResetTokenRepository.markAsUsed.mockResolvedValue(undefined)

      const command = new ResetPasswordCommand('reset-token-123', 'newPassword456!')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('expired')
      }

      expect(mockResetTokenRepository.markAsUsed).toHaveBeenCalled()
    })

    it('should fail when token is already used', async () => {
      const mockToken = {
        token: 'reset-token-123',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 3600000),
        used: true,
        createdAt: new Date(),
      }

      mockResetTokenRepository.findByToken.mockResolvedValue(mockToken)

      const command = new ResetPasswordCommand('reset-token-123', 'newPassword456!')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('already been used')
      }
    })

    it('should fail when new password does not meet requirements', async () => {
      const mockToken = {
        token: 'reset-token-123',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 3600000),
        used: false,
        createdAt: new Date(),
      }

      mockResetTokenRepository.findByToken.mockResolvedValue(mockToken)

      // Mock Password.create to fail
      const { Password } = await import('@/domain/auth/value-objects/password')
      ;(Password.create as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ code: 'VALIDATION_ERROR', message: 'Password too weak' })
      )

      const command = new ResetPasswordCommand('reset-token-123', 'weak')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should fail when user not found', async () => {
      const mockToken = {
        token: 'reset-token-123',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 3600000),
        used: false,
        createdAt: new Date(),
      }

      mockResetTokenRepository.findByToken.mockResolvedValue(mockToken)
      mockUserRepository.findById.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new ResetPasswordCommand('reset-token-123', 'newPassword456!')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })
  })
})
