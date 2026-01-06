/**
 * Request Password Reset Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { RequestPasswordResetCommand, RequestPasswordResetHandler } from '../request-password-reset'
import { Result } from '@/domain/shared/types'

// Mock Email
vi.mock('@/domain/user/value-objects', () => ({
  Email: {
    create: vi.fn((email: string) => {
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return Result.fail({ code: 'VALIDATION_ERROR', message: 'Invalid email' })
      }
      return Result.ok({ value: email })
    }),
  },
}))

describe('RequestPasswordResetCommand', () => {
  it('should create a command with required fields', () => {
    const command = new RequestPasswordResetCommand('test@example.com')

    expect(command.email).toBe('test@example.com')
    expect(command.commandType).toBe('auth.request_password_reset')
  })

  it('should create a command with optional fields', () => {
    const command = new RequestPasswordResetCommand(
      'test@example.com',
      '192.168.1.1',
      'correlation-id-456'
    )

    expect(command.email).toBe('test@example.com')
    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.correlationId).toBe('correlation-id-456')
  })
})

describe('RequestPasswordResetHandler', () => {
  const mockUserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
  }

  const mockResetTokenRepository = {
    create: vi.fn(),
    findByToken: vi.fn(),
    markAsUsed: vi.fn(),
    deleteByUserId: vi.fn(),
    deleteExpired: vi.fn(),
  }

  const mockEmailService = {
    sendPasswordResetEmail: vi.fn(),
    sendMagicLinkEmail: vi.fn(),
  }

  let handler: RequestPasswordResetHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new RequestPasswordResetHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof RequestPasswordResetHandler>[0],
      mockResetTokenRepository,
      mockEmailService
    )
  })

  describe('Successful request scenarios', () => {
    it('should send reset email for valid user', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      const mockToken = {
        token: 'reset-token-123',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 1800000),
        used: false,
        createdAt: new Date(),
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockResetTokenRepository.deleteByUserId.mockResolvedValue(undefined)
      mockResetTokenRepository.create.mockResolvedValue(mockToken)
      mockEmailService.sendPasswordResetEmail.mockResolvedValue(undefined)

      const command = new RequestPasswordResetCommand('test@example.com')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.email).toBe('test@example.com')
        expect(result.value.expiresIn).toBe(1800) // 30 minutes in seconds
      }

      expect(mockResetTokenRepository.deleteByUserId).toHaveBeenCalledWith('user-123')
      expect(mockResetTokenRepository.create).toHaveBeenCalled()
      expect(mockEmailService.sendPasswordResetEmail).toHaveBeenCalledWith(
        'test@example.com',
        'reset-token-123',
        1800
      )
    })

    it('should delete existing tokens before creating new one', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      const mockToken = {
        token: 'new-reset-token',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 1800000),
        used: false,
        createdAt: new Date(),
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockResetTokenRepository.deleteByUserId.mockResolvedValue(undefined)
      mockResetTokenRepository.create.mockResolvedValue(mockToken)
      mockEmailService.sendPasswordResetEmail.mockResolvedValue(undefined)

      const command = new RequestPasswordResetCommand('test@example.com')
      await handler.execute(command)

      expect(mockResetTokenRepository.deleteByUserId).toHaveBeenCalledWith('user-123')
    })
  })

  describe('Security: Preventing email enumeration', () => {
    it('should return success for invalid email format', async () => {
      // Mock Email.create to fail
      const { Email } = await import('@/domain/user/value-objects')
      ;(Email.create as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ code: 'VALIDATION_ERROR', message: 'Invalid email' })
      )

      const command = new RequestPasswordResetCommand('invalid-email')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.message).toContain('If an account exists')
      }

      expect(mockUserRepository.findByEmail).not.toHaveBeenCalled()
    })

    it('should return success for non-existent user', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new RequestPasswordResetCommand('nonexistent@example.com')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.message).toContain('If an account exists')
      }

      expect(mockResetTokenRepository.create).not.toHaveBeenCalled()
      expect(mockEmailService.sendPasswordResetEmail).not.toHaveBeenCalled()
    })

    it('should return success but not send email for inactive user', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: false,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new RequestPasswordResetCommand('test@example.com')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.message).toContain('If an account exists')
      }

      expect(mockResetTokenRepository.create).not.toHaveBeenCalled()
      expect(mockEmailService.sendPasswordResetEmail).not.toHaveBeenCalled()
    })
  })

  describe('Error handling', () => {
    it('should handle email sending failure gracefully', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      const mockToken = {
        token: 'reset-token-123',
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 1800000),
        used: false,
        createdAt: new Date(),
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockResetTokenRepository.deleteByUserId.mockResolvedValue(undefined)
      mockResetTokenRepository.create.mockResolvedValue(mockToken)
      mockEmailService.sendPasswordResetEmail.mockRejectedValue(new Error('SMTP error'))

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const command = new RequestPasswordResetCommand('test@example.com')
      const result = await handler.execute(command)

      // Should still return success to prevent enumeration
      expect(Result.isOk(result)).toBe(true)
      expect(consoleSpy).toHaveBeenCalled()

      consoleSpy.mockRestore()
    })
  })
})
