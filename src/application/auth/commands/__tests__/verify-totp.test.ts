/**
 * Verify TOTP Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { VerifyTotpCommand, VerifyTotpHandler } from '../verify-totp'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

// Mock UserId import
vi.mock('@/domain/user/value-objects', () => ({
  UserId: {
    fromTrusted: vi.fn((id: string) => ({ value: id })),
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
        ipAddress: undefined,
        userAgent: undefined,
        deviceFingerprint: undefined,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 86400000),
        lastActivityAt: new Date(),
      })
    ),
  },
}))

describe('VerifyTotpCommand', () => {
  it('should create a verify TOTP command for login verification', () => {
    const command = new VerifyTotpCommand('pending-session-token', '123456')

    expect(command.pendingSessionToken).toBe('pending-session-token')
    expect(command.totpCode).toBe('123456')
    expect(command.isSetupVerification).toBe(false)
    expect(command.userId).toBeUndefined()
    expect(command.commandType).toBe('auth.verify_totp')
  })

  it('should create a verify TOTP command for setup verification', () => {
    const command = new VerifyTotpCommand(
      'pending-session-token',
      '654321',
      true,
      'user-123',
      'correlation-id'
    )

    expect(command.pendingSessionToken).toBe('pending-session-token')
    expect(command.totpCode).toBe('654321')
    expect(command.isSetupVerification).toBe(true)
    expect(command.userId).toBe('user-123')
    expect(command.correlationId).toBe('correlation-id')
  })
})

describe('VerifyTotpHandler', () => {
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

  const mockTotpSecretRepository = {
    findByUserId: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
  }

  const mockTotpVerificationService = {
    verify: vi.fn(),
  }

  const mockTokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    getAccessTokenExpiry: vi.fn(),
  }

  let handler: VerifyTotpHandler

  beforeEach(() => {
    vi.clearAllMocks()

    handler = new VerifyTotpHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof VerifyTotpHandler>[0],
      mockSessionRepository as unknown as ConstructorParameters<typeof VerifyTotpHandler>[1],
      mockTotpSecretRepository,
      mockTotpVerificationService,
      mockTokenService
    )

    // Default mock implementations
    mockTokenService.generateAccessToken.mockReturnValue('access-token-123')
    mockTokenService.generateRefreshToken.mockReturnValue('refresh-token-123')
    mockTokenService.getAccessTokenExpiry.mockReturnValue(3600)
  })

  describe('TOTP code validation', () => {
    it('should fail with VALIDATION_ERROR for non-6-digit code', async () => {
      const command = new VerifyTotpCommand('pending-session', '12345') // 5 digits

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('TOTP code must be 6 digits')
      }
    })

    it('should fail with VALIDATION_ERROR for non-numeric code', async () => {
      const command = new VerifyTotpCommand('pending-session', '12345a')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('TOTP code must be 6 digits')
      }
    })

    it('should fail with VALIDATION_ERROR for empty code', async () => {
      const command = new VerifyTotpCommand('pending-session', '')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })

  describe('Setup verification scenarios', () => {
    it('should fail with VALIDATION_ERROR when userId is missing for setup verification', async () => {
      const command = new VerifyTotpCommand('pending-session', '123456', true) // isSetupVerification but no userId

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('User ID required for setup verification')
      }
    })

    it('should fail with VALIDATION_ERROR when TOTP is not enabled for user', async () => {
      mockTotpSecretRepository.findByUserId.mockResolvedValue(null)

      const command = new VerifyTotpCommand('pending-session', '123456', true, 'user-123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Two-factor authentication is not enabled')
      }
    })

    it('should fail with UNAUTHORIZED for invalid TOTP code during setup', async () => {
      mockTotpSecretRepository.findByUserId.mockResolvedValue({
        secret: 'SECRET123',
      })
      mockTotpVerificationService.verify.mockReturnValue(false)

      const command = new VerifyTotpCommand('pending-session', '123456', true, 'user-123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toContain('Invalid two-factor authentication code')
      }
    })

    it('should succeed and enable 2FA for valid setup verification', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: false,
        updatePreferences: vi.fn(),
      }

      mockTotpSecretRepository.findByUserId.mockResolvedValue({
        secret: 'SECRET123',
      })
      mockTotpVerificationService.verify.mockReturnValue(true)
      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockUserRepository.update.mockResolvedValue(Result.ok(undefined))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new VerifyTotpCommand('pending-session', '123456', true, 'user-123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveProperty('session')
        expect(result.value).toHaveProperty('accessToken')
        expect(result.value).toHaveProperty('user')
        expect(result.value.user.has2FA).toBe(true)
      }

      expect(mockUser.updatePreferences).toHaveBeenCalledWith({
        twoFactorEnabled: true,
        twoFactorMethod: 'totp',
      })
    })

    it('should fail with NOT_FOUND when user not found during setup verification', async () => {
      mockTotpSecretRepository.findByUserId.mockResolvedValue({
        secret: 'SECRET123',
      })
      mockTotpVerificationService.verify.mockReturnValue(true)
      mockUserRepository.findById.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new VerifyTotpCommand('pending-session', '123456', true, 'user-123')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })
  })

  describe('Login verification scenarios', () => {
    it('should fail when session not found', async () => {
      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(null))

      const command = new VerifyTotpCommand('pending-session-token', '123456')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('Session not found')
      }
    })

    it('should fail when session repository returns error', async () => {
      mockSessionRepository.findByToken.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Connection failed' })
      )

      const command = new VerifyTotpCommand('pending-session-token', '123456')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })

    it('should succeed for valid login verification', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        tokenValue: 'token-123',
        status: 'active',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        deviceFingerprint: undefined,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 86400000),
        lastActivityAt: new Date(),
      }

      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        role: { value: 'student' },
        fullName: 'Test User',
        has2FA: true,
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))
      mockTotpSecretRepository.findByUserId.mockResolvedValue({
        secret: 'SECRET123',
      })
      mockTotpVerificationService.verify.mockReturnValue(true)
      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new VerifyTotpCommand('pending-session-token', '123456')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveProperty('session')
        expect(result.value).toHaveProperty('accessToken', 'access-token-123')
        expect(result.value).toHaveProperty('refreshToken', 'refresh-token-123')
        expect(result.value).toHaveProperty('expiresIn', 3600)
        expect(result.value.user.email).toBe('test@example.com')
      }

      expect(mockTotpVerificationService.verify).toHaveBeenCalledWith(
        'SECRET123',
        '123456'
      )
    })

    it('should fail with UNAUTHORIZED for invalid TOTP code during login', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))
      mockTotpSecretRepository.findByUserId.mockResolvedValue({
        secret: 'SECRET123',
      })
      mockTotpVerificationService.verify.mockReturnValue(false)

      const command = new VerifyTotpCommand('pending-session-token', '999999')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })
  })

  describe('User retrieval after verification', () => {
    it('should fail with NOT_FOUND when user not found after verification', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))
      mockTotpSecretRepository.findByUserId.mockResolvedValue({
        secret: 'SECRET123',
      })
      mockTotpVerificationService.verify.mockReturnValue(true)
      mockUserRepository.findById.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new VerifyTotpCommand('pending-session-token', '123456')

      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })
  })
})
