/**
 * Get Login History Query Handler Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  GetLoginHistoryQuery,
  GetLoginHistoryHandler,
  type LoginAttemptEntity,
} from '../get-login-history'
import { Result } from '@/domain/shared/types'
import { AppErrorCodes } from '@/application/shared/errors'

describe('GetLoginHistoryQuery', () => {
  it('should create a query with userId and default limit', () => {
    const query = new GetLoginHistoryQuery('user-123')

    expect(query.userId).toBe('user-123')
    expect(query.limit).toBe(50) // DEFAULT_LIMIT
    expect(query.queryType).toBe('auth.getLoginHistory')
  })

  it('should create a query with custom limit', () => {
    const query = new GetLoginHistoryQuery('user-123', 25)

    expect(query.userId).toBe('user-123')
    expect(query.limit).toBe(25)
  })

  it('should create a query with correlation ID', () => {
    const query = new GetLoginHistoryQuery('user-123', 50, 'correlation-789')

    expect(query.correlationId).toBe('correlation-789')
  })

  describe('Static constants', () => {
    it('should have DEFAULT_LIMIT of 50', () => {
      expect(GetLoginHistoryQuery.DEFAULT_LIMIT).toBe(50)
    })

    it('should have MAX_LIMIT of 100', () => {
      expect(GetLoginHistoryQuery.MAX_LIMIT).toBe(100)
    })
  })
})

describe('GetLoginHistoryHandler', () => {
  const mockLoginHistoryRepository = {
    getByUserId: vi.fn(),
  }

  let handler: GetLoginHistoryHandler

  beforeEach(() => {
    vi.clearAllMocks()
    handler = new GetLoginHistoryHandler(mockLoginHistoryRepository)
  })

  describe('User ID validation', () => {
    it('should fail with VALIDATION_ERROR for empty userId', async () => {
      const query = new GetLoginHistoryQuery('')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('User ID is required')
      }
    })

    it('should fail with VALIDATION_ERROR for whitespace-only userId', async () => {
      const query = new GetLoginHistoryQuery('   ')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.APP_VALIDATION_ERROR)
        expect(result.error.message).toBe('User ID is required')
      }
    })
  })

  describe('Limit normalization', () => {
    it('should normalize limit below 1 to 1', async () => {
      mockLoginHistoryRepository.getByUserId.mockResolvedValue([])

      const query = new GetLoginHistoryQuery('user-123', 0)

      await handler.execute(query)

      expect(mockLoginHistoryRepository.getByUserId).toHaveBeenCalledWith('user-123', 1)
    })

    it('should normalize negative limit to 1', async () => {
      mockLoginHistoryRepository.getByUserId.mockResolvedValue([])

      const query = new GetLoginHistoryQuery('user-123', -5)

      await handler.execute(query)

      expect(mockLoginHistoryRepository.getByUserId).toHaveBeenCalledWith('user-123', 1)
    })

    it('should cap limit at MAX_LIMIT (100)', async () => {
      mockLoginHistoryRepository.getByUserId.mockResolvedValue([])

      const query = new GetLoginHistoryQuery('user-123', 500)

      await handler.execute(query)

      expect(mockLoginHistoryRepository.getByUserId).toHaveBeenCalledWith('user-123', 100)
    })

    it('should accept limit within valid range', async () => {
      mockLoginHistoryRepository.getByUserId.mockResolvedValue([])

      const query = new GetLoginHistoryQuery('user-123', 75)

      await handler.execute(query)

      expect(mockLoginHistoryRepository.getByUserId).toHaveBeenCalledWith('user-123', 75)
    })
  })

  describe('Repository errors', () => {
    it('should fail with PERSISTENCE_ERROR when repository throws', async () => {
      mockLoginHistoryRepository.getByUserId.mockRejectedValue(new Error('Database error'))

      const query = new GetLoginHistoryQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(false)
      if (!Result.isOk(result)) {
        expect(result.error.code).toBe(AppErrorCodes.PERSISTENCE_ERROR)
        expect(result.error.message).toBe('Failed to retrieve login history')
      }
    })
  })

  describe('Successful history retrieval', () => {
    it('should return empty array when no login history exists', async () => {
      mockLoginHistoryRepository.getByUserId.mockResolvedValue([])

      const query = new GetLoginHistoryQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toEqual([])
      }
    })

    it('should return mapped login history DTOs', async () => {
      const now = new Date()
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '192.168.1.1',
          userAgent: 'Chrome/100',
          success: true,
          failureReason: null,
          deviceFingerprint: 'fp-123',
          city: 'Lagos',
          country: 'Nigeria',
          createdAt: now,
        },
        {
          id: 'attempt-2',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '192.168.1.2',
          userAgent: 'Firefox/100',
          success: false,
          failureReason: 'invalid_password',
          deviceFingerprint: null,
          city: null,
          country: null,
          createdAt: new Date(now.getTime() - 3600000),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')

      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value).toHaveLength(2)

        // First attempt - successful
        expect(result.value[0]).toEqual({
          id: 'attempt-1',
          email: 'test@example.com',
          status: 'success',
          ipAddress: '192.168.1.1',
          userAgent: 'Chrome/100',
          failureReason: undefined,
          attemptedAt: now,
          location: {
            city: 'Lagos',
            country: 'Nigeria',
          },
        })

        // Second attempt - failed
        expect(result.value[1]).toEqual({
          id: 'attempt-2',
          email: 'test@example.com',
          status: 'failed',
          ipAddress: '192.168.1.2',
          userAgent: 'Firefox/100',
          failureReason: 'invalid_password',
          attemptedAt: mockAttempts[1].createdAt,
          location: undefined,
        })
      }
    })
  })

  describe('DTO mapping', () => {
    it('should map success to "success" status', async () => {
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '127.0.0.1',
          userAgent: null,
          success: true,
          failureReason: null,
          deviceFingerprint: null,
          city: null,
          country: null,
          createdAt: new Date(),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].status).toBe('success')
      }
    })

    it('should map failure to "failed" status', async () => {
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '127.0.0.1',
          userAgent: null,
          success: false,
          failureReason: 'rate_limited',
          deviceFingerprint: null,
          city: null,
          country: null,
          createdAt: new Date(),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].status).toBe('failed')
      }
    })

    it('should handle null userAgent', async () => {
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '127.0.0.1',
          userAgent: null,
          success: true,
          failureReason: null,
          deviceFingerprint: null,
          city: null,
          country: null,
          createdAt: new Date(),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].userAgent).toBeUndefined()
      }
    })

    it('should handle null failureReason', async () => {
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '127.0.0.1',
          userAgent: 'Chrome',
          success: true,
          failureReason: null,
          deviceFingerprint: null,
          city: null,
          country: null,
          createdAt: new Date(),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].failureReason).toBeUndefined()
      }
    })

    it('should include location when city is present', async () => {
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '127.0.0.1',
          userAgent: null,
          success: true,
          failureReason: null,
          deviceFingerprint: null,
          city: 'Abuja',
          country: null,
          createdAt: new Date(),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].location).toEqual({
          city: 'Abuja',
          country: undefined,
        })
      }
    })

    it('should include location when country is present', async () => {
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '127.0.0.1',
          userAgent: null,
          success: true,
          failureReason: null,
          deviceFingerprint: null,
          city: null,
          country: 'Nigeria',
          createdAt: new Date(),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].location).toEqual({
          city: undefined,
          country: 'Nigeria',
        })
      }
    })

    it('should not include location when both city and country are null', async () => {
      const mockAttempts: LoginAttemptEntity[] = [
        {
          id: 'attempt-1',
          userId: 'user-123',
          email: 'test@example.com',
          ipAddress: '127.0.0.1',
          userAgent: null,
          success: true,
          failureReason: null,
          deviceFingerprint: null,
          city: null,
          country: null,
          createdAt: new Date(),
        },
      ]

      mockLoginHistoryRepository.getByUserId.mockResolvedValue(mockAttempts)

      const query = new GetLoginHistoryQuery('user-123')
      const result = await handler.execute(query)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value[0].location).toBeUndefined()
      }
    })
  })
})
