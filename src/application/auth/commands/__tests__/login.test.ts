/**
 * Login Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LoginCommand, LoginHandler } from '../login'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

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

// Mock AuthDomainService
vi.mock('@/domain/auth/services/auth-domain-service', () => ({
  AuthDomainService: {
    checkLoginAttempts: vi.fn(() =>
      Result.ok({ allowed: true, remainingAttempts: 5 })
    ),
  },
}))

// Mock LoginAttempt
vi.mock('@/domain/auth/entities/login-attempt', () => ({
  LoginAttempt: {
    create: vi.fn(() =>
      Result.ok({
        email: 'test@example.com',
        ipAddress: '127.0.0.1',
        status: 'success',
      })
    ),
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

describe('LoginCommand', () => {
  it('should create a login command with required fields', () => {
    const command = new LoginCommand('test@example.com', 'password123')

    expect(command.email).toBe('test@example.com')
    expect(command.password).toBe('password123')
    expect(command.commandType).toBe('auth.login')
  })

  it('should create a login command with all optional fields', () => {
    const deviceFingerprint = {
      browser: 'Chrome',
      os: 'Windows',
      screenResolution: '1920x1080',
      timezone: 'UTC',
    }

    const command = new LoginCommand(
      'test@example.com',
      'password123',
      '192.168.1.1',
      'Mozilla/5.0',
      deviceFingerprint,
      'correlation-id-123'
    )

    expect(command.email).toBe('test@example.com')
    expect(command.password).toBe('password123')
    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.userAgent).toBe('Mozilla/5.0')
    expect(command.deviceFingerprint).toEqual(deviceFingerprint)
    expect(command.correlationId).toBe('correlation-id-123')
  })
})

describe('LoginHandler', () => {
  // Mock repositories and services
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

  const mockLoginAttemptRepository = {
    findRecentByEmail: vi.fn(),
    save: vi.fn(),
  }

  const mockPasswordService = {
    verify: vi.fn(),
    hash: vi.fn(),
  }

  const mockTokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    getAccessTokenExpiry: vi.fn(),
  }

  let handler: LoginHandler

  beforeEach(() => {
    vi.clearAllMocks()

    handler = new LoginHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof LoginHandler>[0],
      mockSessionRepository as unknown as ConstructorParameters<typeof LoginHandler>[1],
      mockLoginAttemptRepository,
      mockPasswordService,
      mockTokenService
    )

    // Default mock implementations
    mockLoginAttemptRepository.findRecentByEmail.mockResolvedValue([])
    mockLoginAttemptRepository.save.mockResolvedValue(undefined)
    mockTokenService.generateAccessToken.mockReturnValue('access-token-123')
    mockTokenService.generateRefreshToken.mockReturnValue('refresh-token-123')
    mockTokenService.getAccessTokenExpiry.mockReturnValue(3600)
  })

  describe('Successful login scenarios', () => {
    it('should return LoginResultDTO on successful login without 2FA', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: false,
        isActive: true,
        recordLogin: vi.fn(),
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockPasswordService.verify.mockResolvedValue(true)
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      // Override the private getPasswordHash method
      ;(handler as unknown as { getPasswordHash: ReturnType<typeof vi.fn> }).getPasswordHash = vi.fn().mockResolvedValue('hashed-password')

      const command = new LoginCommand(
        'test@example.com',
        'password123',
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
        expect((result.value as unknown as { user: { email: string } }).user.email).toBe('test@example.com')
      }
    })

    it('should return TotpRequiredDTO when user has 2FA enabled', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: true,
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockPasswordService.verify.mockResolvedValue(true)
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      ;(handler as unknown as { getPasswordHash: ReturnType<typeof vi.fn> }).getPasswordHash = vi.fn().mockResolvedValue('hashed-password')

      const command = new LoginCommand('test@example.com', 'password123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveProperty('totpRequired', true)
        expect(result.value).toHaveProperty('pendingSessionToken')
        expect(result.value).toHaveProperty('message')
      }
    })
  })

  describe('Validation error scenarios', () => {
    it('should fail with UNAUTHORIZED for invalid email format', async () => {
      const command = new LoginCommand('invalid-email', 'password123')

      // Mock Email.create to return failure
      const { Email } = await import('@/domain/user/value-objects')
      ;(Email.create as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ code: 'VALIDATION_ERROR', message: 'Invalid email' })
      )

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should fail with UNAUTHORIZED for non-existent user', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new LoginCommand('nonexistent@example.com', 'password123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toBe('Invalid email or password')
      }
    })

    it('should fail with UNAUTHORIZED for invalid password', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockPasswordService.verify.mockResolvedValue(false)

      ;(handler as unknown as { getPasswordHash: ReturnType<typeof vi.fn> }).getPasswordHash = vi.fn().mockResolvedValue('hashed-password')

      const command = new LoginCommand('test@example.com', 'wrong-password')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should fail with UNAUTHORIZED for inactive user', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        isActive: false,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      const command = new LoginCommand('test@example.com', 'password123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })

    it('should fail with UNAUTHORIZED when no password hash exists', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        isActive: true,
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))

      ;(handler as unknown as { getPasswordHash: ReturnType<typeof vi.fn> }).getPasswordHash = vi.fn().mockResolvedValue(null)

      const command = new LoginCommand('test@example.com', 'password123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })
  })

  describe('Rate limiting scenarios', () => {
    it('should fail with RATE_LIMITED when too many attempts', async () => {
      const { AuthDomainService } = await import(
        '@/domain/auth/services/auth-domain-service'
      )
      ;(AuthDomainService.checkLoginAttempts as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ message: 'Too many login attempts' })
      )

      const command = new LoginCommand('test@example.com', 'password123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.RATE_LIMITED)
      }
    })
  })

  describe('Session creation error scenarios', () => {
    it('should fail with PERSISTENCE_ERROR when session save fails', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: false,
        isActive: true,
        recordLogin: vi.fn(),
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockPasswordService.verify.mockResolvedValue(true)
      mockSessionRepository.save.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Failed to save' })
      )

      ;(handler as unknown as { getPasswordHash: ReturnType<typeof vi.fn> }).getPasswordHash = vi.fn().mockResolvedValue('hashed-password')

      const command = new LoginCommand('test@example.com', 'password123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
      }
    })
  })

  describe('Login attempt recording', () => {
    it('should record successful login attempt', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: false,
        isActive: true,
        recordLogin: vi.fn(),
      }

      mockUserRepository.findByEmail.mockResolvedValue(Result.ok(mockUser))
      mockPasswordService.verify.mockResolvedValue(true)
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      ;(handler as unknown as { getPasswordHash: ReturnType<typeof vi.fn> }).getPasswordHash = vi.fn().mockResolvedValue('hashed-password')

      const command = new LoginCommand('test@example.com', 'password123')

      await handler.execute(command)

      expect(mockLoginAttemptRepository.save).toHaveBeenCalled()
      expect(mockUser.recordLogin).toHaveBeenCalled()
    })

    it('should record failed login attempt', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new LoginCommand('nonexistent@example.com', 'password123')

      await handler.execute(command)

      expect(mockLoginAttemptRepository.save).toHaveBeenCalled()
    })
  })
})
