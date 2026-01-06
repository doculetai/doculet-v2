/**
 * AuthSession Aggregate Root Tests
 *
 * Comprehensive tests for the AuthSession aggregate ensuring:
 * - Factory methods work correctly (create, fromState)
 * - Validation logic rejects invalid inputs
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - DDD patterns are properly implemented
 */

import { describe, it, expect, vi } from 'vitest'
import { AuthSession, type AuthSessionState, type SessionStatus } from '../auth-session'
import { DeviceFingerprint } from '../../value-objects/device-fingerprint'
import { Result } from '@/domain/shared/types/result'
import { SessionCreatedEvent, SessionTerminatedEvent } from '../../events/auth-events'
import { InvalidSessionError, SessionExpiredError } from '../../errors/auth-errors'

describe('AuthSession', () => {
  const validUserId = '550e8400-e29b-41d4-a716-446655440000'
  const validIpAddress = '192.168.1.1'
  const validUserAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'

  describe('create factory method', () => {
    it('should create a valid session with required fields', () => {
      const result = AuthSession.create({
        userId: validUserId,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session = result.value
        expect(session.userId).toBe(validUserId)
        expect(session.status).toBe('active')
        expect(session.isActive).toBe(true)
        expect(session.isExpired).toBe(false)
        expect(session.isRevoked).toBe(false)
        expect(session.token).toBeDefined()
        expect(session.tokenValue).toHaveLength(64) // 64 hex chars
      }
    })

    it('should create a session with all optional fields', () => {
      const fingerprintResult = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
      })
      expect(Result.isOk(fingerprintResult)).toBe(true)

      const fingerprint = Result.isOk(fingerprintResult) ? fingerprintResult.value : undefined

      const result = AuthSession.create({
        userId: validUserId,
        deviceFingerprint: fingerprint,
        ipAddress: validIpAddress,
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session = result.value
        expect(session.deviceFingerprint).toBeDefined()
        expect(session.ipAddress).toBe(validIpAddress)
        expect(session.userAgent).toBe(validUserAgent)
      }
    })

    it('should set correct expiration time (24 hours from now)', () => {
      const beforeCreate = Date.now()
      const result = AuthSession.create({ userId: validUserId })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session = result.value
        const expectedExpiry = beforeCreate + 24 * 60 * 60 * 1000
        const actualExpiry = session.expiresAt.getTime()

        // Allow 1 second tolerance for test execution time
        expect(actualExpiry).toBeGreaterThanOrEqual(expectedExpiry - 1000)
        expect(actualExpiry).toBeLessThanOrEqual(expectedExpiry + 1000)
      }
    })

    it('should generate a unique session ID', () => {
      const result1 = AuthSession.create({ userId: validUserId })
      const result2 = AuthSession.create({ userId: validUserId })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.id.value).not.toBe(result2.value.id.value)
      }
    })

    it('should generate a unique session token', () => {
      const result1 = AuthSession.create({ userId: validUserId })
      const result2 = AuthSession.create({ userId: validUserId })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.tokenValue).not.toBe(result2.value.tokenValue)
      }
    })

    it('should add SessionCreatedEvent to domain events', () => {
      const result = AuthSession.create({
        userId: validUserId,
        ipAddress: validIpAddress,
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session = result.value
        const events = session.domainEvents

        expect(events).toHaveLength(1)
        expect(events[0]).toBeInstanceOf(SessionCreatedEvent)

        const event = events[0] as SessionCreatedEvent
        expect(event.eventType).toBe('auth.session_created')
        expect(event.sessionId).toBe(session.id.value)
        expect(event.aggregateId).toBe(session.id.value)
        expect(event.aggregateType).toBe('AuthSession')
        expect(event.ipAddress).toBe(validIpAddress)
        expect(event.userAgent).toBe(validUserAgent)
        expect(event.expiresAt).toEqual(session.expiresAt)
      }
    })

    it('should set version to 1 for new sessions', () => {
      const result = AuthSession.create({ userId: validUserId })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.version).toBe(1)
      }
    })

    describe('validation errors', () => {
      it('should fail when userId is empty string', () => {
        const result = AuthSession.create({ userId: '' })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(InvalidSessionError)
          expect(result.error.message).toBe('User ID is required')
          expect(result.error.field).toBe('userId')
        }
      })

      it('should fail when userId is whitespace only', () => {
        const result = AuthSession.create({ userId: '   ' })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(InvalidSessionError)
          expect(result.error.field).toBe('userId')
        }
      })

      it('should fail when userId is not a valid UUID', () => {
        const result = AuthSession.create({ userId: 'not-a-uuid' })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(InvalidSessionError)
          expect(result.error.message).toBe('User ID must be a valid UUID')
          expect(result.error.field).toBe('userId')
        }
      })

      it('should fail when userId is null-like', () => {
        const result = AuthSession.create({ userId: null as unknown as string })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(InvalidSessionError)
        }
      })

      it('should fail when userId is undefined-like', () => {
        const result = AuthSession.create({ userId: undefined as unknown as string })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(InvalidSessionError)
        }
      })
    })
  })

  describe('fromState factory method (reconstitution)', () => {
    const createValidState = (overrides: Partial<AuthSessionState> = {}): AuthSessionState => {
      const now = new Date()
      return {
        id: '660e8400-e29b-41d4-a716-446655440000',
        version: 1,
        userId: validUserId,
        token: 'a'.repeat(64),
        status: 'active' as SessionStatus,
        createdAt: now,
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        lastActivityAt: now,
        ...overrides,
      }
    }

    it('should reconstitute a session from valid state', () => {
      const state = createValidState()
      const result = AuthSession.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session = result.value
        expect(session.id.value).toBe(state.id)
        expect(session.userId).toBe(state.userId)
        expect(session.tokenValue).toBe(state.token)
        expect(session.status).toBe(state.status)
        expect(session.version).toBe(state.version)
      }
    })

    it('should reconstitute with device fingerprint', () => {
      const state = createValidState({
        deviceFingerprint: 'abc123fingerprint',
      })
      const result = AuthSession.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.deviceFingerprint).toBeDefined()
        expect(result.value.deviceFingerprint?.hash).toBe('abc123fingerprint')
      }
    })

    it('should reconstitute with revoked state', () => {
      const revokedAt = new Date()
      const state = createValidState({
        status: 'revoked',
        revokedAt,
        revokedReason: 'security',
      })
      const result = AuthSession.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session = result.value
        expect(session.status).toBe('revoked')
        expect(session.isRevoked).toBe(true)
        expect(session.revokedAt).toEqual(revokedAt)
        expect(session.revokedReason).toBe('security')
      }
    })

    it('should reconstitute with expired status', () => {
      const state = createValidState({
        status: 'expired',
      })
      const result = AuthSession.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('expired')
      }
    })

    it('should preserve original timestamps', () => {
      const createdAt = new Date('2024-01-01T00:00:00Z')
      const expiresAt = new Date('2024-01-02T00:00:00Z')
      const lastActivityAt = new Date('2024-01-01T12:00:00Z')

      const state = createValidState({
        createdAt,
        expiresAt,
        lastActivityAt,
      })
      const result = AuthSession.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const session = result.value
        expect(session.createdAt).toEqual(createdAt)
        expect(session.expiresAt).toEqual(expiresAt)
        expect(session.lastActivityAt).toEqual(lastActivityAt)
      }
    })

    it('should NOT add domain events when reconstituting', () => {
      const state = createValidState()
      const result = AuthSession.fromState(state)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.domainEvents).toHaveLength(0)
      }
    })
  })

  describe('touch method', () => {
    it('should update lastActivityAt and extend expiry for active session', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      const originalExpiry = session.expiresAt.getTime()

      // Wait a bit to ensure time difference
      vi.useFakeTimers()
      vi.advanceTimersByTime(1000)

      const touchResult = session.touch()

      expect(Result.isOk(touchResult)).toBe(true)
      expect(session.expiresAt.getTime()).toBeGreaterThan(originalExpiry)

      vi.useRealTimers()
    })

    it('should fail for expired session', () => {
      const now = new Date()
      const state: AuthSessionState = {
        id: '660e8400-e29b-41d4-a716-446655440000',
        version: 1,
        userId: validUserId,
        token: 'a'.repeat(64),
        status: 'active',
        createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
        expiresAt: new Date(now.getTime() - 1000), // Already expired
        lastActivityAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
      }

      const result = AuthSession.fromState(state)
      expect(Result.isOk(result)).toBe(true)
      if (!Result.isOk(result)) return

      const session = result.value
      const touchResult = session.touch()

      expect(Result.isErr(touchResult)).toBe(true)
      if (Result.isErr(touchResult)) {
        expect(touchResult.error).toBeInstanceOf(SessionExpiredError)
      }
    })

    it('should fail for revoked session', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.revoke('logout')

      const touchResult = session.touch()

      expect(Result.isErr(touchResult)).toBe(true)
      if (Result.isErr(touchResult)) {
        expect(touchResult.error).toBeInstanceOf(SessionExpiredError)
      }
    })
  })

  describe('revoke method', () => {
    it('should revoke an active session', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.clearDomainEvents() // Clear the create event

      const revokeResult = session.revoke('logout')

      expect(Result.isOk(revokeResult)).toBe(true)
      expect(session.status).toBe('revoked')
      expect(session.isRevoked).toBe(true)
      expect(session.isActive).toBe(false)
      expect(session.revokedAt).toBeDefined()
      expect(session.revokedReason).toBe('logout')
    })

    it('should add SessionTerminatedEvent when revoking', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.clearDomainEvents()

      session.revoke('security')

      const events = session.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(SessionTerminatedEvent)

      const event = events[0] as SessionTerminatedEvent
      expect(event.eventType).toBe('auth.session_terminated')
      expect(event.sessionId).toBe(session.id.value)
      expect(event.reason).toBe('security')
    })

    it('should be idempotent (revoking twice succeeds without error)', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.clearDomainEvents()

      const firstRevoke = session.revoke('logout')
      session.clearDomainEvents()
      const secondRevoke = session.revoke('logout')

      expect(Result.isOk(firstRevoke)).toBe(true)
      expect(Result.isOk(secondRevoke)).toBe(true)
      // Second revoke should not add another event
      expect(session.domainEvents).toHaveLength(0)
    })

    it('should support different revoke reasons', () => {
      const reasons: Array<'logout' | 'expired' | 'revoked' | 'security'> = [
        'logout',
        'expired',
        'revoked',
        'security',
      ]

      for (const reason of reasons) {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) continue

        const session = createResult.value
        session.revoke(reason)

        expect(session.revokedReason).toBe(reason)
      }
    })
  })

  describe('expire method', () => {
    it('should mark active session as expired', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.clearDomainEvents()

      session.expire()

      expect(session.status).toBe('expired')
    })

    it('should add SessionTerminatedEvent with expired reason', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.clearDomainEvents()

      session.expire()

      const events = session.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(SessionTerminatedEvent)

      const event = events[0] as SessionTerminatedEvent
      expect(event.reason).toBe('expired')
    })

    it('should not change status if already revoked', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.revoke('security')
      session.clearDomainEvents()

      session.expire()

      expect(session.status).toBe('revoked') // Should remain revoked
      expect(session.domainEvents).toHaveLength(0) // No new event
    })

    it('should not change status if already expired', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.expire()
      session.clearDomainEvents()

      session.expire() // Second call

      expect(session.status).toBe('expired')
      expect(session.domainEvents).toHaveLength(0) // No new event
    })
  })

  describe('validateToken method', () => {
    it('should return true for matching token on active session', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      const tokenValue = session.tokenValue

      expect(session.validateToken(tokenValue)).toBe(true)
    })

    it('should return false for non-matching token', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value

      expect(session.validateToken('wrong-token')).toBe(false)
    })

    it('should return false for revoked session even with correct token', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      const tokenValue = session.tokenValue
      session.revoke('logout')

      expect(session.validateToken(tokenValue)).toBe(false)
    })

    it('should return false for expired session even with correct token', () => {
      const now = new Date()
      const state: AuthSessionState = {
        id: '660e8400-e29b-41d4-a716-446655440000',
        version: 1,
        userId: validUserId,
        token: 'a'.repeat(64),
        status: 'active',
        createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
        expiresAt: new Date(now.getTime() - 1000), // Already expired
        lastActivityAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
      }

      const result = AuthSession.fromState(state)
      expect(Result.isOk(result)).toBe(true)
      if (!Result.isOk(result)) return

      const session = result.value

      expect(session.validateToken('a'.repeat(64))).toBe(false)
    })
  })

  describe('computed properties', () => {
    describe('isActive', () => {
      it('should return true for active and non-expired session', () => {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        expect(createResult.value.isActive).toBe(true)
      })

      it('should return false for revoked session', () => {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        const session = createResult.value
        session.revoke('logout')

        expect(session.isActive).toBe(false)
      })
    })

    describe('isExpired', () => {
      it('should return false for non-expired session', () => {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        expect(createResult.value.isExpired).toBe(false)
      })

      it('should return true for expired session', () => {
        const now = new Date()
        const state: AuthSessionState = {
          id: '660e8400-e29b-41d4-a716-446655440000',
          version: 1,
          userId: validUserId,
          token: 'a'.repeat(64),
          status: 'active',
          createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
          expiresAt: new Date(now.getTime() - 1000),
          lastActivityAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
        }

        const result = AuthSession.fromState(state)
        expect(Result.isOk(result)).toBe(true)
        if (!Result.isOk(result)) return

        expect(result.value.isExpired).toBe(true)
      })
    })

    describe('remainingTimeMs', () => {
      it('should return positive value for non-expired session', () => {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        const session = createResult.value
        expect(session.remainingTimeMs).toBeGreaterThan(0)
        expect(session.remainingTimeMs).toBeLessThanOrEqual(24 * 60 * 60 * 1000)
      })

      it('should return 0 for expired session', () => {
        const now = new Date()
        const state: AuthSessionState = {
          id: '660e8400-e29b-41d4-a716-446655440000',
          version: 1,
          userId: validUserId,
          token: 'a'.repeat(64),
          status: 'active',
          createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
          expiresAt: new Date(now.getTime() - 1000),
          lastActivityAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
        }

        const result = AuthSession.fromState(state)
        expect(Result.isOk(result)).toBe(true)
        if (!Result.isOk(result)) return

        expect(result.value.remainingTimeMs).toBe(0)
      })
    })
  })

  describe('toState method (serialization)', () => {
    it('should serialize all fields correctly', () => {
      const fingerprintResult = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
      })
      expect(Result.isOk(fingerprintResult)).toBe(true)

      const fingerprint = Result.isOk(fingerprintResult) ? fingerprintResult.value : undefined

      const createResult = AuthSession.create({
        userId: validUserId,
        deviceFingerprint: fingerprint,
        ipAddress: validIpAddress,
        userAgent: validUserAgent,
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      const state = session.toState()

      expect(state.id).toBe(session.id.value)
      expect(state.version).toBe(session.version)
      expect(state.userId).toBe(validUserId)
      expect(state.token).toBe(session.tokenValue)
      expect(state.deviceFingerprint).toBe(fingerprint?.hash)
      expect(state.ipAddress).toBe(validIpAddress)
      expect(state.userAgent).toBe(validUserAgent)
      expect(state.status).toBe('active')
      expect(state.createdAt).toEqual(session.createdAt)
      expect(state.expiresAt).toEqual(session.expiresAt)
      expect(state.lastActivityAt).toEqual(session.lastActivityAt)
      expect(state.revokedAt).toBeUndefined()
      expect(state.revokedReason).toBeUndefined()
    })

    it('should serialize revoked session with revocation details', () => {
      const createResult = AuthSession.create({ userId: validUserId })
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const session = createResult.value
      session.revoke('security')

      const state = session.toState()

      expect(state.status).toBe('revoked')
      expect(state.revokedAt).toBeDefined()
      expect(state.revokedReason).toBe('security')
    })
  })

  describe('DDD patterns', () => {
    describe('Aggregate Root behavior', () => {
      it('should have a unique identity', () => {
        const result1 = AuthSession.create({ userId: validUserId })
        const result2 = AuthSession.create({ userId: validUserId })

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          expect(result1.value.equals(result2.value)).toBe(false)
        }
      })

      it('should compare equality by ID only', () => {
        const state1: AuthSessionState = {
          id: '660e8400-e29b-41d4-a716-446655440000',
          version: 1,
          userId: validUserId,
          token: 'a'.repeat(64),
          status: 'active',
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          lastActivityAt: new Date(),
        }

        const state2: AuthSessionState = {
          ...state1,
          status: 'revoked', // Different status
        }

        const result1 = AuthSession.fromState(state1)
        const result2 = AuthSession.fromState(state2)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          // Same ID, so should be equal despite different status
          expect(result1.value.equals(result2.value)).toBe(true)
        }
      })

      it('should clear domain events when requested', () => {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        const session = createResult.value
        expect(session.domainEvents.length).toBeGreaterThan(0)

        session.clearDomainEvents()

        expect(session.domainEvents).toHaveLength(0)
      })

      it('should support version incrementing for optimistic concurrency', () => {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        const session = createResult.value
        const initialVersion = session.version

        session.incrementVersion()

        expect(session.version).toBe(initialVersion + 1)
      })
    })

    describe('Result pattern', () => {
      it('should return Result from factory methods', () => {
        const result = AuthSession.create({ userId: validUserId })

        expect(result).toHaveProperty('_tag')
        expect(['Ok', 'Err']).toContain(result._tag)
      })

      it('should return Result from command methods that can fail', () => {
        const createResult = AuthSession.create({ userId: validUserId })
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        const session = createResult.value
        const touchResult = session.touch()
        const revokeResult = session.revoke('logout')

        expect(touchResult).toHaveProperty('_tag')
        expect(revokeResult).toHaveProperty('_tag')
      })
    })
  })
})
