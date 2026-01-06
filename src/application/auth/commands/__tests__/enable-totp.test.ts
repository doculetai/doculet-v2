/**
 * Enable TOTP Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EnableTotpCommand, EnableTotpHandler } from '../enable-totp'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

// Mock TotpSecret
vi.mock('@/domain/auth/value-objects/totp-secret', () => ({
  TotpSecret: {
    generate: vi.fn((appName: string, email: string) => {
      return Result.ok({
        secret: 'BASE32SECRETKEY',
        totpUri: `otpauth://totp/${appName}:${email}?secret=BASE32SECRETKEY&issuer=${appName}`,
      })
    }),
  },
}))

// Mock UserId
vi.mock('@/domain/user/value-objects', () => ({
  UserId: {
    fromTrusted: vi.fn((id: string) => ({ value: id })),
  },
}))

describe('EnableTotpCommand', () => {
  it('should create a command with required fields', () => {
    const command = new EnableTotpCommand('user-123')

    expect(command.userId).toBe('user-123')
    expect(command.commandType).toBe('auth.enable_totp')
  })

  it('should create a command with optional fields', () => {
    const command = new EnableTotpCommand('user-123', '192.168.1.1', 'correlation-id-456')

    expect(command.userId).toBe('user-123')
    expect(command.ipAddress).toBe('192.168.1.1')
    expect(command.correlationId).toBe('correlation-id-456')
  })
})

describe('EnableTotpHandler', () => {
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

  let handler: EnableTotpHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new EnableTotpHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof EnableTotpHandler>[0],
      mockTotpSecretRepository,
      mockBackupCodesRepository
    )
  })

  describe('Successful TOTP setup scenarios', () => {
    it('should generate TOTP secret and backup codes', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: false,
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue(null)
      mockTotpSecretRepository.save.mockResolvedValue(undefined)
      mockBackupCodesRepository.generate.mockResolvedValue([
        'BACKUP1234',
        'BACKUP5678',
        'BACKUP9012',
        'BACKUP3456',
        'BACKUP7890',
        'BACKUP1111',
        'BACKUP2222',
        'BACKUP3333',
        'BACKUP4444',
        'BACKUP5555',
      ])

      const command = new EnableTotpCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.secret).toBe('BASE32SECRETKEY')
        expect(result.value.totpUri).toContain('otpauth://totp/')
        expect(result.value.backupCodes).toHaveLength(10)
        expect(result.value.issuer).toBe('Doculet')
        expect(result.value.accountName).toBe('test@example.com')
      }

      expect(mockTotpSecretRepository.save).toHaveBeenCalled()
      expect(mockBackupCodesRepository.generate).toHaveBeenCalledWith('user-123', 10)
    })

    it('should delete existing pending setup before creating new one', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: false,
      }

      const existingSecret = { secret: 'OLD_SECRET' }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue(existingSecret)
      mockTotpSecretRepository.delete.mockResolvedValue(undefined)
      mockBackupCodesRepository.deleteAll.mockResolvedValue(undefined)
      mockTotpSecretRepository.save.mockResolvedValue(undefined)
      mockBackupCodesRepository.generate.mockResolvedValue(['CODE1', 'CODE2'])

      const command = new EnableTotpCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      expect(mockTotpSecretRepository.delete).toHaveBeenCalledWith('user-123')
      expect(mockBackupCodesRepository.deleteAll).toHaveBeenCalledWith('user-123')
    })
  })

  describe('Error scenarios', () => {
    it('should fail when user not found', async () => {
      mockUserRepository.findById.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const command = new EnableTotpCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.NOT_FOUND)
      }
    })

    it('should fail when TOTP is already enabled', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: true,
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))

      const command = new EnableTotpCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.CONFLICT)
        expect(result.error.message).toContain('already enabled')
      }
    })

    it('should fail when TOTP secret generation fails', async () => {
      const mockUser = {
        id: { value: 'user-123' },
        email: { value: 'test@example.com' },
        has2FA: false,
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue(null)

      // Mock TotpSecret.generate to fail
      const { TotpSecret } = await import('@/domain/auth/value-objects/totp-secret')
      ;(TotpSecret.generate as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(
        Result.fail({ code: 'GENERATION_ERROR', message: 'Failed to generate secret' })
      )

      const command = new EnableTotpCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APPLICATION_ERROR)
      }
    })
  })
})
