/**
 * Logout All Sessions Command Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LogoutAllSessionsCommand, LogoutAllSessionsHandler } from '../logout-all-sessions'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

describe('LogoutAllSessionsCommand', () => {
  it('should create a command with required fields', () => {
    const command = new LogoutAllSessionsCommand('user-123')

    expect(command.userId).toBe('user-123')
    expect(command.commandType).toBe('auth.logout_all_sessions')
    expect(command.excludeCurrentSession).toBe(false)
  })

  it('should create a command with optional fields', () => {
    const command = new LogoutAllSessionsCommand(
      'user-123',
      'current-session-456',
      true,
      'correlation-id-789'
    )

    expect(command.userId).toBe('user-123')
    expect(command.currentSessionId).toBe('current-session-456')
    expect(command.excludeCurrentSession).toBe(true)
    expect(command.correlationId).toBe('correlation-id-789')
  })
})

describe('LogoutAllSessionsHandler', () => {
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

  let handler: LogoutAllSessionsHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new LogoutAllSessionsHandler(
      mockSessionRepository as unknown as ConstructorParameters<typeof LogoutAllSessionsHandler>[0]
    )
  })

  describe('Successful logout scenarios', () => {
    it('should revoke all sessions for a user', async () => {
      const mockSessions = [
        {
          id: { value: 'session-1' },
          userId: 'user-123',
          status: 'active',
          revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
        },
        {
          id: { value: 'session-2' },
          userId: 'user-123',
          status: 'active',
          revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new LogoutAllSessionsCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.sessionsRevoked).toBe(2)
      }

      expect(mockSessions[0].revoke).toHaveBeenCalledWith('security')
      expect(mockSessions[1].revoke).toHaveBeenCalledWith('security')
    })

    it('should exclude current session when excludeCurrentSession is true', async () => {
      const mockSessions = [
        {
          id: { value: 'current-session' },
          userId: 'user-123',
          status: 'active',
          revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
        },
        {
          id: { value: 'other-session' },
          userId: 'user-123',
          status: 'active',
          revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new LogoutAllSessionsCommand('user-123', 'current-session', true)
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sessionsRevoked).toBe(1)
      }

      expect(mockSessions[0].revoke).not.toHaveBeenCalled()
      expect(mockSessions[1].revoke).toHaveBeenCalledWith('security')
    })

    it('should return success with 0 revoked when no active sessions', async () => {
      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))
      mockSessionRepository.deleteAllByUserId.mockResolvedValue(Result.ok(0))

      const command = new LogoutAllSessionsCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.success).toBe(true)
        expect(result.value.sessionsRevoked).toBe(0)
        expect(result.value.message).toBe('No active sessions to revoke')
      }
    })
  })

  describe('Persistence error scenarios', () => {
    it('should fail with PERSISTENCE_ERROR when findActiveByUserId fails', async () => {
      mockSessionRepository.findActiveByUserId.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Connection failed' })
      )

      const command = new LogoutAllSessionsCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toBe('Failed to fetch sessions')
      }
    })
  })

  describe('Edge cases', () => {
    it('should continue even if individual revoke fails', async () => {
      const mockSessions = [
        {
          id: { value: 'session-1' },
          userId: 'user-123',
          status: 'active',
          revoke: vi.fn().mockReturnValue(Result.fail({ message: 'Already revoked' })),
        },
        {
          id: { value: 'session-2' },
          userId: 'user-123',
          status: 'active',
          revoke: vi.fn().mockReturnValue(Result.ok(undefined)),
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))
      mockSessionRepository.save.mockResolvedValue(Result.ok(undefined))

      const command = new LogoutAllSessionsCommand('user-123')
      const result = await handler.execute(command)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.sessionsRevoked).toBe(1) // Only one succeeded
      }
    })
  })
})
