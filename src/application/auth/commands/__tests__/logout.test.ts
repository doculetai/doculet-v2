/**
 * Logout Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LogoutCommand, LogoutHandler } from '../logout'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

describe('LogoutCommand', () => {
  it('should create a logout command with required fields', () => {
    const command = new LogoutCommand('session-123', 'user-123')

    expect(command.sessionId).toBe('session-123')
    expect(command.userId).toBe('user-123')
    expect(command.commandType).toBe('auth.logout')
  })

  it('should create a logout command with correlation ID', () => {
    const command = new LogoutCommand('session-123', 'user-123', 'correlation-id-456')

    expect(command.sessionId).toBe('session-123')
    expect(command.userId).toBe('user-123')
    expect(command.correlationId).toBe('correlation-id-456')
  })
})

describe('LogoutHandler', () => {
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

  let handler: LogoutHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new LogoutHandler(mockSessionRepository as unknown as ConstructorParameters<typeof LogoutHandler>[0])
  })

  describe('Successful logout scenarios', () => {
    it('should return success when session is revoked', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'active',
        revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
      }

      mockSessionRepository.findById.mockResolvedValue(Result.ok(mockSession))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new LogoutCommand('session-123', 'user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.sessionId).toBe('session-123')
        expect(result.value.message).toBe('Successfully logged out')
      }

      expect(mockSession.revoke).toHaveBeenCalledWith('logout')
      expect(mockSessionRepository.save).toHaveBeenCalledWith(mockSession)
    })

    it('should return success when session does not exist (already logged out)', async () => {
      mockSessionRepository.findById.mockResolvedValue(Result.ok(null))

      const command = new LogoutCommand('session-123', 'user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.sessionId).toBe('session-123')
        expect(result.value.message).toBe('Session already terminated')
      }
    })

    it('should return success when session is already revoked', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'revoked',
        revoke: vi.fn().mockReturnValue(Result.ok(undefined)), // Idempotent revoke
      }

      mockSessionRepository.findById.mockResolvedValue(Result.ok(mockSession))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new LogoutCommand('session-123', 'user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('Authorization error scenarios', () => {
    it('should fail with UNAUTHORIZED when session belongs to different user', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'other-user-456',
        status: 'active',
      }

      mockSessionRepository.findById.mockResolvedValue(Result.ok(mockSession))

      const command = new LogoutCommand('session-123', 'user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toBe('Session does not belong to user')
      }
    })
  })

  describe('Persistence error scenarios', () => {
    it('should fail with PERSISTENCE_ERROR when findById fails', async () => {
      mockSessionRepository.findById.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Connection failed' })
      )

      const command = new LogoutCommand('session-123', 'user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toBe('Failed to find session')
      }
    })

    it('should fail with PERSISTENCE_ERROR when save fails', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'active',
        revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
      }

      mockSessionRepository.findById.mockResolvedValue(Result.ok(mockSession))
      mockSessionRepository.save.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Save failed' })
      )

      const command = new LogoutCommand('session-123', 'user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toBe('Failed to save session')
      }
    })
  })

  describe('Edge cases', () => {
    it('should handle revoke returning error (session already terminated)', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'expired',
        revoke: vi.fn().mockReturnValue(
          Result.fail({ code: 'SESSION_EXPIRED', message: 'Already expired' })
        ),
      }

      mockSessionRepository.findById.mockResolvedValue(Result.ok(mockSession))

      const command = new LogoutCommand('session-123', 'user-123')
      const result = await handler.execute(command)

      // According to the handler logic, if revoke fails, it returns success with "already terminated"
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.message).toBe('Session already terminated')
      }
    })
  })
})
