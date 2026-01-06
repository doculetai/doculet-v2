/**
 * Get TOTP Status Query Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GetTotpStatusQuery, GetTotpStatusHandler } from '../get-totp-status'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

// Mock UserId
vi.mock('@/domain/user/value-objects/user-id', () => ({
  UserId: {
    create: vi.fn((id: string) => {
      // Valid UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      if (!id || !uuidRegex.test(id)) {
        return Result.fail({ code: 'VALIDATION_ERROR', message: 'Invalid user ID' })
      }
      return Result.ok({ value: id })
    }),
  },
}))

describe('GetTotpStatusQuery', () => {
  it('should create a query with userId', () => {
    const query = new GetTotpStatusQuery('user-123')

    expect(query.userId).toBe('user-123')
    expect(query.queryType).toBe('auth.getTotpStatus')
  })

  it('should create a query with correlation ID', () => {
    const query = new GetTotpStatusQuery('user-123', 'correlation-456')

    expect(query.userId).toBe('user-123')
    expect(query.correlationId).toBe('correlation-456')
  })
})

describe('GetTotpStatusHandler', () => {
  const mockUserRepository = {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
  }

  const mockTotpSecretRepository = {
    findByUserId: vi.fn(),
  }

  const mockBackupCodesRepository = {
    countRemainingByUserId: vi.fn(),
  }

  let handler: GetTotpStatusHandler

  beforeEach(() => {
    vi.clearAllMocks()

    handler = new GetTotpStatusHandler(
      mockUserRepository as unknown as ConstructorParameters<typeof GetTotpStatusHandler>[0],
      mockTotpSecretRepository,
      mockBackupCodesRepository
    )
  })

  describe('User ID validation', () => {
    it('should fail with VALIDATION_ERROR for invalid user ID format', async () => {
      const query = new GetTotpStatusQuery('invalid-id')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('Invalid user ID format')
      }
    })

    it('should fail with VALIDATION_ERROR for empty user ID', async () => {
      const query = new GetTotpStatusQuery('')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
      }
    })
  })

  describe('User retrieval', () => {
    it('should fail with HANDLER_NOT_FOUND when user not found', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      mockUserRepository.findById.mockResolvedValue(
        Result.fail({ code: 'NOT_FOUND', message: 'User not found' })
      )

      const query = new GetTotpStatusQuery(validUuid)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toContain('User not found')
      }
    })
  })

  describe('2FA disabled scenarios', () => {
    it('should return enabled: false when 2FA is not enabled', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const mockUser = {
        id: { value: validUuid },
        email: { value: 'test@example.com' },
        has2FA: false,
        preferences: {
          twoFactorEnabled: false,
          twoFactorMethod: undefined,
        },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))

      const query = new GetTotpStatusQuery(validUuid)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toEqual({
          enabled: false,
        })
      }

      // Should not query TOTP secret or backup codes when 2FA is disabled
      expect(mockTotpSecretRepository.findByUserId).not.toHaveBeenCalled()
      expect(mockBackupCodesRepository.countRemainingByUserId).not.toHaveBeenCalled()
    })
  })

  describe('2FA enabled scenarios', () => {
    it('should return full TOTP status when 2FA is enabled', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const enabledAt = new Date('2024-01-15T10:00:00Z')

      const mockUser = {
        id: { value: validUuid },
        email: { value: 'test@example.com' },
        has2FA: true,
        preferences: {
          twoFactorEnabled: true,
          twoFactorMethod: 'totp' as const,
        },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue({ enabledAt })
      mockBackupCodesRepository.countRemainingByUserId.mockResolvedValue(8)

      const query = new GetTotpStatusQuery(validUuid)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toEqual({
          enabled: true,
          enabledAt,
          method: 'totp',
          backupCodesRemaining: 8,
        })
      }

      expect(mockTotpSecretRepository.findByUserId).toHaveBeenCalledWith(validUuid)
      expect(mockBackupCodesRepository.countRemainingByUserId).toHaveBeenCalledWith(validUuid)
    })

    it('should handle SMS 2FA method', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const mockUser = {
        id: { value: validUuid },
        has2FA: true,
        preferences: {
          twoFactorEnabled: true,
          twoFactorMethod: 'sms' as const,
        },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue(null)
      mockBackupCodesRepository.countRemainingByUserId.mockResolvedValue(5)

      const query = new GetTotpStatusQuery(validUuid)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.method).toBe('sms')
        expect(result.value.enabled).toBe(true)
      }
    })

    it('should handle email 2FA method', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const mockUser = {
        id: { value: validUuid },
        has2FA: true,
        preferences: {
          twoFactorEnabled: true,
          twoFactorMethod: 'email' as const,
        },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue(null)
      mockBackupCodesRepository.countRemainingByUserId.mockResolvedValue(10)

      const query = new GetTotpStatusQuery(validUuid)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.method).toBe('email')
      }
    })

    it('should handle missing TOTP secret gracefully', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const mockUser = {
        id: { value: validUuid },
        has2FA: true,
        preferences: {
          twoFactorEnabled: true,
          twoFactorMethod: 'totp' as const,
        },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue(null)
      mockBackupCodesRepository.countRemainingByUserId.mockResolvedValue(10)

      const query = new GetTotpStatusQuery(validUuid)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.enabled).toBe(true)
        expect(result.value.enabledAt).toBeUndefined()
        expect(result.value.backupCodesRemaining).toBe(10)
      }
    })

    it('should handle zero remaining backup codes', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const mockUser = {
        id: { value: validUuid },
        has2FA: true,
        preferences: {
          twoFactorEnabled: true,
          twoFactorMethod: 'totp' as const,
        },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue({
        enabledAt: new Date(),
      })
      mockBackupCodesRepository.countRemainingByUserId.mockResolvedValue(0)

      const query = new GetTotpStatusQuery(validUuid)

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.backupCodesRemaining).toBe(0)
      }
    })
  })

  describe('Repository interactions', () => {
    it('should call repositories with correct user ID', async () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const mockUser = {
        id: { value: validUuid },
        has2FA: true,
        preferences: {
          twoFactorEnabled: true,
          twoFactorMethod: 'totp' as const,
        },
      }

      mockUserRepository.findById.mockResolvedValue(Result.ok(mockUser))
      mockTotpSecretRepository.findByUserId.mockResolvedValue(null)
      mockBackupCodesRepository.countRemainingByUserId.mockResolvedValue(5)

      const query = new GetTotpStatusQuery(validUuid)

      await handler.execute(query)

      expect(mockUserRepository.findById).toHaveBeenCalledWith(
        expect.objectContaining({ value: validUuid })
      )
      expect(mockTotpSecretRepository.findByUserId).toHaveBeenCalledWith(validUuid)
      expect(mockBackupCodesRepository.countRemainingByUserId).toHaveBeenCalledWith(validUuid)
    })
  })
})
