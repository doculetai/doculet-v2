/**
 * Request Magic Link Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { RequestMagicLinkCommand, RequestMagicLinkHandler } from '../request-magic-link'
import { Result } from '@/domain/shared/types'

// Mock the Email import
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

// Mock MagicLinkToken
vi.mock('@/domain/auth/value-objects/magic-link-token', () => ({
  MagicLinkToken: {
    generate: vi.fn((email: string) =>
      Result.ok({
        value: 'magic-link-token-123',
        email,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      })
    ),
  },
}))

describe('RequestMagicLinkCommand', () => {
  it('should create a request magic link command with email only', () => {
    const command = new RequestMagicLinkCommand('test@example.com')

    expect(command.email).toBe('test@example.com')
    expect(command.ipAddress).toBeUndefined()
    expect(command.userAgent).toBeUndefined()
    expect(command.commandType).toBe('auth.request_magic_link')
  })

  it('should create a request magic link command with all optional fields', () => {
    const command = new RequestMagicLinkCommand(
      'test@example.com',
      '192.168.1.1',
      'Mozilla/5.0',
      'correlation-id-789'
    )

    expect(command.email).toBe('test@example.com')
    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.userAgent).toBe('Mozilla/5.0')
    expect(command.correlationId).toBe('correlation-id-789')
  })
})

describe('RequestMagicLinkHandler', () => {
  const mockUserRepository = {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
  }

  const mockMagicLinkRepository = {
    create: vi.fn(),
    findByToken: vi.fn(),
    markAsUsed: vi.fn(),
    deleteByUserId: vi.fn(),
    deleteExpired: vi.fn(),
  }

  const mockEmailService = {
    sendMagicLinkEmail: vi.fn(),
  }

  let handler: RequestMagicLinkHandler

  beforeEach(() => {
    vi.clearAllMocks()

    handler = new RequestMagicLinkHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof RequestMagicLinkHandler>[0],
      mockMagicLinkRepository,
      mockEmailService
    )

    // Default mock implementations
    mockMagicLinkRepository.deleteByUserId.mockResolvedValue(undefined)
    mockMagicLinkRepository.create.mockResolvedValue({
      token: 'magic-link-token-123',
      userId: 'user-123',
      email: 'test@example.com',
      expiresAt: new Date(),
      used: false,
      createdAt: new Date(),
    })
    mockEmailService.sendMagicLinkEmail.mockResolvedValue(undefined)
  })

  describe('Privacy-preserving response (preventing email enumeration)', () => {
    it('should return success even for invalid email format', async () => {
      const { Email } = await import('@/domain/user/value-objects')
      ;(Email.create as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ code: 'VALIDATION_ERROR', message: 'Invalid email' })
      )

      const command = new RequestMagicLinkCommand('invalid-email')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.message).toContain('If an account exists')
        expect(result.value.expiresIn).toBe(900) // 15 minutes in seconds
      }
    })

    it('should return success for non-existent user', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new RequestMagicLinkCommand('nonexistent@example.com')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.email).toBe('nonexistent@example.com')
        expect(result.value.message).toContain('If an account exists')
      }

      // Should NOT send email for non-existent user
      expect(mockEmailService.sendMagicLinkEmail).not.toHaveBeenCalled()
    })

    it('should return success for inactive user without sending email', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'inactive@example.com' },
        isActive: false,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new RequestMagicLinkCommand('inactive@example.com')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.message).toContain('If an account exists')
      }

      // Should NOT send email for inactive user
      expect(mockEmailService.sendMagicLinkEmail).not.toHaveBeenCalled()
    })
  })

  describe('Successful magic link request', () => {
    it('should send magic link email for valid active user', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new RequestMagicLinkCommand('test@example.com')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
        expect(result.value.email).toBe('test@example.com')
        expect(result.value.expiresIn).toBe(900)
      }

      expect(mockMagicLinkRepository.deleteByUserId).toHaveBeenCalledWith('user-123')
      expect(mockMagicLinkRepository.create).toHaveBeenCalled()
      expect(mockEmailService.sendMagicLinkEmail).toHaveBeenCalledWith(
        'test@example.com',
        'magic-link-token-123',
        900
      )
    })

    it('should delete existing magic link tokens before creating new one', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new RequestMagicLinkCommand('test@example.com')

      await handler.execute(command)

      expect(mockMagicLinkRepository.deleteByUserId).toHaveBeenCalledWith('user-123')
      // Verify delete is called before create
      const deleteCallOrder = mockMagicLinkRepository.deleteByUserId.mock.invocationCallOrder[0]
      const createCallOrder = mockMagicLinkRepository.create.mock.invocationCallOrder[0]
      expect(deleteCallOrder).toBeLessThan(createCallOrder)
    })
  })

  describe('Error handling', () => {
    it('should return success even when token generation fails', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const { MagicLinkToken } = await import('@/domain/auth/value-objects/magic-link-token')
      ;(MagicLinkToken.generate as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ code: 'ERROR', message: 'Token generation failed' })
      )

      const command = new RequestMagicLinkCommand('test@example.com')

      const result = await handler.execute(command)

      // Should still return success to prevent enumeration
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
      }
    })

    it('should return success even when email sending fails', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockEmailService.sendMagicLinkEmail.mockRejectedValue(new Error('Email service error'))

      // Spy on console.error
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const command = new RequestMagicLinkCommand('test@example.com')

      const result = await handler.execute(command)

      // Should still return success to prevent enumeration
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sent).toBe(true)
      }

      // Error should be logged
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to send magic link email:',
        expect.any(Error)
      )

      consoleSpy.mockRestore()
    })
  })

  describe('Response format', () => {
    it('should include correct response fields', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new RequestMagicLinkCommand('test@example.com')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toEqual({
          sent: true,
          email: 'test@example.com',
          expiresIn: 900,
          message: 'If an account exists with this email, a magic link has been sent.',
        })
      }
    })
  })

  describe('Token persistence', () => {
    it('should create token with correct parameters', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new RequestMagicLinkCommand('test@example.com')

      await handler.execute(command)

      expect(mockMagicLinkRepository.create).toHaveBeenCalledWith(
        'user-123',
        'test@example.com',
        expect.objectContaining({
          value: 'magic-link-token-123',
        })
      )
    })
  })
})
