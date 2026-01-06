/**
 * Disable TOTP Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DisableTotpCommand, DisableTotpHandler } from '../disable-totp'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

// Mock UserId
vi.mock('@/domain/user/value-objects', () => ({
  UserId: {
    fromTrusted: vi.fn((id: string) => ({ value: id })),
  },
}))

describe('DisableTotpCommand', () => {
  it('should create a command with required fields', () => {
    const command = new DisableTotpCommand('user-123', 'password123')

    expect(command.userId).toBe('user-123')
    expect(command.password).toBe('password123')
    expect(command.commandType).toBe('auth.disable_totp')
  })

  it('should create a command with optional fields', () => {
    const command = new DisableTotpCommand(
      'user-123',
      'password123',
      '192.168.1.1',
      'correlation-id-456'
    )

    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.correlationId).toBe('correlation-id-456')
  })
})

describe('DisableTotpHandler', () => {
  const mockUserRepository = {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
  }

  const mockTotpSecretRepository = {
    findByUserId: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
  }

  const mockBackupCodesRepository = {
    generate: vi.fn(),
    findByUserId: vi.fn(),
    use: vi.fn(),
    countRemaining: vi.fn(),
    deleteAll: vi.fn(),
  }

  const mockCredentialsRepository = {
    getPasswordHash: vi.fn(),
    updatePassword: vi.fn(),
  }

  const mockPasswordService = {
    verify: vi.fn(),
    hash: vi.fn(),
  }

  let handler: DisableTotpHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new DisableTotpHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof DisableTotpHandler>[0],
      mockTotpSecretRepository,
      mockBackupCodesRepository,
      mockCredentialsRepository,
      mockPasswordService
    )
  })

  describe('Successful TOTP disable scenarios', () => {
    it('should disable TOTP and clean up secrets', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: true,
        updatePreferences: vi.fn(),
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue('hashed-password')
      mockPasswordService.verify.mockResolvedValue(true)
      mockTotpSecretRepository.delete.mockResolvedValue(undefined)
      mockBackupCodesRepository.deleteAll.mockResolvedValue(undefined)
      mockUserRepository.update.mockResolvedValue(Result.ok(undefined))

      const command = new DisableTotpCommand('user-123', 'password123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.message).toBe('Two-factor authentication has been disabled')
      }

      expect(mockTotpSecretRepository.delete).toHaveBeenCalledWith('user-123')
      expect(mockBackupCodesRepository.deleteAll).toHaveBeenCalledWith('user-123')
      expect(mockUser.updatePreferences).toHaveBeenCalledWith({
        twoFactorEnabled: false,
        twoFactorMethod: undefined,
      })
      expect(mockUserRepository.update).toHaveBeenCalled()
    })
  })

  describe('Error scenarios', () => {
    it('should fail when user not found', async () => {
      mockUserRepository.findById.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new DisableTotpCommand('user-123', 'password123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should fail when TOTP is not enabled', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: false,
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))

      const command = new DisableTotpCommand('user-123', 'password123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toContain('not enabled')
      }
    })

    it('should fail when no password is set for account', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: true,
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue(null)

      const command = new DisableTotpCommand('user-123', 'password123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('No password set for this account')
      }
    })

    it('should fail when password is incorrect', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: true,
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockCredentialsRepository.getPasswordHash.mockResolvedValue('hashed-password')
      mockPasswordService.verify.mockResolvedValue(false)

      const command = new DisableTotpCommand('user-123', 'wrongPassword')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
      }
    })
  })
})
