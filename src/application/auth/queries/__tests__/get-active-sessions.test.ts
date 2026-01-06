/**
 * Get Active Sessions Query Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GetActiveSessionsQuery, GetActiveSessionsHandler } from '../get-active-sessions'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

describe('GetActiveSessionsQuery', () => {
  it('should create a query with userId only', () => {
    const query = new GetActiveSessionsQuery('user-123')

    expect(query.userId).toBe('user-123')
    expect(query.currentSessionId).toBeUndefined()
    expect(query.queryType).toBe('auth.getActiveSessions')
  })

  it('should create a query with currentSessionId', () => {
    const query = new GetActiveSessionsQuery('user-123', 'session-456')

    expect(query.userId).toBe('user-123')
    expect(query.currentSessionId).toBe('session-456')
  })

  it('should create a query with correlation ID', () => {
    const query = new GetActiveSessionsQuery('user-123', 'session-456', 'correlation-789')

    expect(query.userId).toBe('user-123')
    expect(query.currentSessionId).toBe('session-456')
    expect(query.correlationId).toBe('correlation-789')
  })
})

describe('GetActiveSessionsHandler', () => {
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

  let handler: GetActiveSessionsHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new GetActiveSessionsHandler(mockSessionRepository as unknown as ConstructorParameters<typeof GetActiveSessionsHandler>[0])
  })

  describe('User ID validation', () => {
    it('should fail with VALIDATION_ERROR for empty userId', async () => {
      const query = new GetActiveSessionsQuery('')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('User ID is required')
      }
    })

    it('should fail with VALIDATION_ERROR for whitespace-only userId', async () => {
      const query = new GetActiveSessionsQuery('   ')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('User ID is required')
      }
    })
  })

  describe('Session retrieval', () => {
    it('should fail with PERSISTENCE_ERROR when repository fails', async () => {
      mockSessionRepository.findActiveByUserId.mockResolvedValue(
        Result.fail({ code: 'DATABASE_ERROR', message: 'Connection failed' })
      )

      const query = new GetActiveSessionsQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toBe('Failed to retrieve sessions')
      }
    })

    it('should return empty array when user has no active sessions', async () => {
      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok([]))

      const query = new GetActiveSessionsQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toEqual([])
      }
    })
  })

  describe('Successful session retrieval', () => {
    it('should return SessionDTO array for multiple sessions', async () => {
      const now = new Date()
      const session1Time = new Date(now.getTime() - 1000)
      const session2Time = new Date(now.getTime() - 2000)

      const mockSessions = [
        {
          id: { value: 'session-1' },
          userId: 'user-123',
          status: 'active',
          ipAddress: '192.168.1.1',
          userAgent: 'Chrome',
          deviceFingerprint: { hash: 'fp-1' },
          createdAt: session1Time,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: session1Time,
        },
        {
          id: { value: 'session-2' },
          userId: 'user-123',
          status: 'active',
          ipAddress: '192.168.1.2',
          userAgent: 'Firefox',
          deviceFingerprint: { hash: 'fp-2' },
          createdAt: session2Time,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: session2Time,
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))

      const query = new GetActiveSessionsQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveLength(2)
        expect(result.value[0].id).toBe('session-1')
        expect(result.value[1].id).toBe('session-2')
      }
    })

    it('should mark current session correctly', async () => {
      const now = new Date()
      const mockSessions = [
        {
          id: { value: 'session-1' },
          userId: 'user-123',
          status: 'active',
          ipAddress: '192.168.1.1',
          userAgent: 'Chrome',
          deviceFingerprint: undefined,
          createdAt: now,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: now,
        },
        {
          id: { value: 'session-2' },
          userId: 'user-123',
          status: 'active',
          ipAddress: '192.168.1.2',
          userAgent: 'Firefox',
          deviceFingerprint: undefined,
          createdAt: now,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: new Date(now.getTime() + 1000), // More recent
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))

      const query = new GetActiveSessionsQuery('user-123', 'session-1')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session1 = result.value.find(s => s.id === 'session-1')
        const session2 = result.value.find(s => s.id === 'session-2')
        expect(session1?.isCurrentSession).toBe(true)
        expect(session2?.isCurrentSession).toBe(false)
      }
    })

    it('should mark no session as current when currentSessionId is not provided', async () => {
      const now = new Date()
      const mockSessions = [
        {
          id: { value: 'session-1' },
          userId: 'user-123',
          status: 'active',
          createdAt: now,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: now,
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))

      const query = new GetActiveSessionsQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].isCurrentSession).toBe(false)
      }
    })
  })

  describe('Session sorting', () => {
    it('should sort sessions by lastActivityAt in descending order (most recent first)', async () => {
      const now = new Date()
      const mockSessions = [
        {
          id: { value: 'session-old' },
          userId: 'user-123',
          status: 'active',
          createdAt: now,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: new Date(now.getTime() - 10000), // Oldest
        },
        {
          id: { value: 'session-new' },
          userId: 'user-123',
          status: 'active',
          createdAt: now,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: new Date(now.getTime()), // Newest
        },
        {
          id: { value: 'session-mid' },
          userId: 'user-123',
          status: 'active',
          createdAt: now,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: new Date(now.getTime() - 5000), // Middle
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))

      const query = new GetActiveSessionsQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].id).toBe('session-new')
        expect(result.value[1].id).toBe('session-mid')
        expect(result.value[2].id).toBe('session-old')
      }
    })
  })

  describe('DTO mapping', () => {
    it('should correctly map all session fields to DTO', async () => {
      const now = new Date()
      const expiresAt = new Date(Date.now() + 86400000)
      const mockSessions = [
        {
          id: { value: 'session-123' },
          userId: 'user-123',
          status: 'active',
          ipAddress: '10.0.0.1',
          userAgent: 'Safari/15.0',
          deviceFingerprint: { hash: 'fingerprint-hash' },
          createdAt: now,
          expiresAt,
          lastActivityAt: now,
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))

      const query = new GetActiveSessionsQuery('user-123', 'session-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0]).toEqual({
          id: 'session-123',
          userId: 'user-123',
          status: 'active',
          ipAddress: '10.0.0.1',
          userAgent: 'Safari/15.0',
          deviceFingerprint: 'fingerprint-hash',
          createdAt: now,
          expiresAt,
          lastActivityAt: now,
          isCurrentSession: true,
        })
      }
    })

    it('should handle sessions without optional fields', async () => {
      const now = new Date()
      const mockSessions = [
        {
          id: { value: 'session-123' },
          userId: 'user-123',
          status: 'active',
          ipAddress: undefined,
          userAgent: undefined,
          deviceFingerprint: undefined,
          createdAt: now,
          expiresAt: new Date(Date.now() + 86400000),
          lastActivityAt: now,
        },
      ]

      mockSessionRepository.findActiveByUserId.mockResolvedValue(Result.ok(mockSessions))

      const query = new GetActiveSessionsQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].ipAddress).toBeUndefined()
        expect(result.value[0].userAgent).toBeUndefined()
        expect(result.value[0].deviceFingerprint).toBeUndefined()
      }
    })
  })
})
