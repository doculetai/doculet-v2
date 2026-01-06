/**
 * Login With Magic Link Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LoginWithMagicLinkCommand, LoginWithMagicLinkHandler } from '../login-with-magic-link'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

// Mock MagicLinkToken
vi.mock('@/domain/auth/value-objects/magic-link-token', () => ({
  MagicLinkToken: {
    isValidFormat: vi.fn(() => true),
  },
}))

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

// Mock AuthSession
vi.mock('@/domain/auth/aggregates/auth-session', () => ({
  AuthSession: {
    create: vi.fn(({ userId }: { userId: string }) =>
      Result.ok({
        id: { value: 'session-123' },
        userId,
        tokenValue: 'token-123',
        status: 'active',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        deviceFingerprint: undefined,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 86400000),
        lastActivityAt: new Date(),
      })
    ),
  },
}))

// Mock DeviceFingerprint
vi.mock('@/domain/auth/value-objects/device-fingerprint', () => ({
  DeviceFingerprint: {
    create: vi.fn(() => Result.ok({ hash: 'fp-hash' })),
  },
}))

describe('LoginWithMagicLinkCommand', () => {
  it('should create a command with required fields', () => {
    const command = new LoginWithMagicLinkCommand('magic-token-123')

    expect(command.token).toBe('magic-token-123')
    expect(command.commandType).toBe('auth.login_with_magic_link')
  })

  it('should create a command with all optional fields', () => {
    const deviceFingerprint = {
      browser: 'Chrome',
      os: 'Windows',
      screenResolution: '1920x1080',
      timezone: 'UTC',
    }

    const command = new LoginWithMagicLinkCommand(
      'magic-token-123',
      '192.168.1.1',
      'Mozilla/5.0',
      deviceFingerprint,
      'correlation-id-456'
    )

    expect(command.token).toBe('magic-token-123')
    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.userAgent).toBe('Mozilla/5.0')
    expect(command.deviceFingerprint).toEqual(deviceFingerprint)
    expect(command.correlationId).toBe('correlation-id-456')
  })
})

describe('LoginWithMagicLinkHandler', () => {
  const mockUserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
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

  const mockMagicLinkRepository = {
    findByToken: vi.fn(),
    markAsUsed: vi.fn(),
    delete: vi.fn(),
  }

  const mockTokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    getAccessTokenExpiry: vi.fn(),
  }

  let handler: LoginWithMagicLinkHandler

  beforeEach(() => {
    vi.clearAllMocks()

    handler = new LoginWithMagicLinkHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof LoginWithMagicLinkHandler>[0],
      mockSessionRepository as unknown as ConstructorParameters<typeof LoginWithMagicLinkHandler>[1],
      mockMagicLinkRepository,
      mockTokenService
    )

    mockTokenService.generateAccessToken.mockReturnValue('access-token-123')
    mockTokenService.generateRefreshToken.mockReturnValue('refresh-token-123')
    mockTokenService.getAccessTokenExpiry.mockReturnValue(3600)
  })

  describe('Successful login scenarios', () => {
    it('should return LoginResultDTO on successful magic link login', async () => {
      const mockMagicLink = {
        email: 'test@example.com',
        isExpired: false,
      }

      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: false,
        isActive: true,
        recordLogin: vi.fn(),
      }

      mockMagicLinkRepository.findByToken.mockResolvedValue(mockMagicLink)
      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockMagicLinkRepository.markAsUsed.mockResolvedValue(undefined)
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new LoginWithMagicLinkCommand(
        'magic-token-123',
        '127.0.0.1',
        'test-agent'
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveProperty('session')
        expect(result.value).toHaveProperty('accessToken')
        expect(result.value).toHaveProperty('refreshToken')
        expect(result.value).toHaveProperty('user')
        expect(result.value.user.email).toBe('test@example.com')
      }

      expect(mockMagicLinkRepository.markAsUsed).toHaveBeenCalledWith('magic-token-123')
      expect(mockUser.recordLogin).toHaveBeenCalled()
    })
  })

  describe('Validation error scenarios', () => {
    it('should fail with invalid magic link format', async () => {
      const { MagicLinkToken } = await import('@/domain/auth/value-objects/magic-link-token')
      ;(MagicLinkToken.isValidFormat as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(false)

      const command = new LoginWithMagicLinkCommand('invalid-format')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('Invalid magic link format')
      }
    })

    it('should fail when magic link not found', async () => {
      mockMagicLinkRepository.findByToken.mockResolvedValue(null)

      const command = new LoginWithMagicLinkCommand('magic-token-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should fail when magic link is expired', async () => {
      const mockMagicLink = {
        email: 'test@example.com',
        isExpired: true,
      }

      mockMagicLinkRepository.findByToken.mockResolvedValue(mockMagicLink)
      mockMagicLinkRepository.delete.mockResolvedValue(undefined)

      const command = new LoginWithMagicLinkCommand('magic-token-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }

      expect(mockMagicLinkRepository.delete).toHaveBeenCalledWith('magic-token-123')
    })

    it('should fail when user not found', async () => {
      const mockMagicLink = {
        email: 'test@example.com',
        isExpired: false,
      }

      mockMagicLinkRepository.findByToken.mockResolvedValue(mockMagicLink)
      mockUserRepository.findByEmail.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new LoginWithMagicLinkCommand('magic-token-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should fail when user is not active', async () => {
      const mockMagicLink = {
        email: 'test@example.com',
        isExpired: false,
      }

      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        isActive: false,
      }

      mockMagicLinkRepository.findByToken.mockResolvedValue(mockMagicLink)
      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new LoginWithMagicLinkCommand('magic-token-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toBe('Account is not active')
      }
    })
  })

  describe('Session creation error scenarios', () => {
    it('should fail with PERSISTENCE_ERROR when session save fails', async () => {
      const mockMagicLink = {
        email: 'test@example.com',
        isExpired: false,
      }

      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: false,
        isActive: true,
        recordLogin: vi.fn(),
      }

      mockMagicLinkRepository.findByToken.mockResolvedValue(mockMagicLink)
      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockMagicLinkRepository.markAsUsed.mockResolvedValue(undefined)
      mockSessionRepository.save.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Failed to save' })
      )

      const command = new LoginWithMagicLinkCommand('magic-token-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })
})
