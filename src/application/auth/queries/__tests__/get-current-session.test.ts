/**
 * Get Current Session Query Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GetCurrentSessionQuery, GetCurrentSessionHandler } from '../get-current-session'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

describe('GetCurrentSessionQuery', () => {
  it('should create a query with token', () => {
    const query = new GetCurrentSessionQuery('session-token-123')

    expect(query.token).toBe('session-token-123')
    expect(query.queryType).toBe('auth.getCurrentSession')
  })

  it('should create a query with correlation ID', () => {
    const query = new GetCurrentSessionQuery('session-token-123', 'correlation-id-456')

    expect(query.token).toBe('session-token-123')
    expect(query.correlationId).toBe('correlation-id-456')
  })
})

describe('GetCurrentSessionHandler', () => {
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

  let handler: GetCurrentSessionHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new GetCurrentSessionHandler(mockSessionRepository as unknown as ConstructorParameters<typeof GetCurrentSessionHandler>[0])
  })

  describe('Token validation', () => {
    it('should fail with VALIDATION_ERROR for empty token', async () => {
      const query = new GetCurrentSessionQuery('')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('Session token is required')
      }
    })

    it('should fail with VALIDATION_ERROR for whitespace-only token', async () => {
      const query = new GetCurrentSessionQuery('   ')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('Session token is required')
      }
    })
  })

  describe('Session retrieval', () => {
    it('should fail with HANDLER_NOT_FOUND when session does not exist', async () => {
      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(null))

      const query = new GetCurrentSessionQuery('non-existent-token')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.HANDLER_NOT_FOUND)
        expect(result.error.message).toBe('Session not found')
      }
    })

    it('should fail with PERSISTENCE_ERROR when repository fails', async () => {
      mockSessionRepository.findByToken.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Connection failed' })
      )

      const query = new GetCurrentSessionQuery('session-token-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toBe('Failed to retrieve session')
      }
    })
  })

  describe('Session status validation', () => {
    it('should fail with UNAUTHORIZED for expired session', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'expired',
        isActive: false,
        isExpired: true,
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        deviceFingerprint: undefined,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() - 1000), // expired
        lastActivityAt: new Date(),
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))

      const query = new GetCurrentSessionQuery('session-token-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toBe('Session has expired')
      }
    })

    it('should fail with UNAUTHORIZED for revoked session', async () => {
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'revoked',
        isActive: false,
        isExpired: false,
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        deviceFingerprint: undefined,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 86400000),
        lastActivityAt: new Date(),
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))

      const query = new GetCurrentSessionQuery('session-token-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_UNAUTHORIZED)
        expect(result.error.message).toBe('Session has been revoked')
      }
    })
  })

  describe('Successful session retrieval', () => {
    it('should return SessionDTO for active session', async () => {
      const now = new Date()
      const expiresAt = new Date(Date.now() + 86400000)
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'active',
        isActive: true,
        isExpired: false,
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0',
        deviceFingerprint: { hash: 'fp-hash-123' },
        createdAt: now,
        expiresAt,
        lastActivityAt: now,
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))

      const query = new GetCurrentSessionQuery('session-token-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toEqual({
          id: 'session-123',
          userId: 'user-123',
          status: 'active',
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0',
          deviceFingerprint: 'fp-hash-123',
          createdAt: now,
          expiresAt,
          lastActivityAt: now,
          isCurrentSession: true,
        })
      }
    })

    it('should handle session without optional fields', async () => {
      const now = new Date()
      const expiresAt = new Date(Date.now() + 86400000)
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'active',
        isActive: true,
        isExpired: false,
        ipAddress: undefined,
        userAgent: undefined,
        deviceFingerprint: undefined,
        createdAt: now,
        expiresAt,
        lastActivityAt: now,
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))

      const query = new GetCurrentSessionQuery('session-token-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.ipAddress).toBeUndefined()
        expect(result.value.userAgent).toBeUndefined()
        expect(result.value.deviceFingerprint).toBeUndefined()
        expect(result.value.isCurrentSession).toBe(true)
      }
    })
  })

  describe('Edge cases', () => {
    it('should handle token with leading/trailing whitespace', async () => {
      const now = new Date()
      const mockSession = {
        id: { value: 'session-123' },
        userId: 'user-123',
        status: 'active',
        isActive: true,
        isExpired: false,
        createdAt: now,
        expiresAt: new Date(Date.now() + 86400000),
        lastActivityAt: now,
      }

      mockSessionRepository.findByToken.mockResolvedValue(Result.ok(mockSession))

      // Token with whitespace - should pass validation since it's not empty after trim check
      const query = new GetCurrentSessionQuery('  session-token-123  ')

      await handler.execute(query)

      // The handler will pass the token as-is to the repository
      expect(mockSessionRepository.findByToken).toHaveBeenCalledWith('  session-token-123  ')
    })
  })
})
