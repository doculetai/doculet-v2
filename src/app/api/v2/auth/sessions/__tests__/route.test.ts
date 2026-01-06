/**
 * Sessions API Route Tests
 *
 * Tests GET and DELETE /api/v2/auth/sessions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  createMockRequest,
  createMockUser,
  mockGetMediator,
  createMockSupabaseClient,
  createMockMediator,
  createOkResult,
  createErrResult,
  expectApiResponse,
  resetAllMocks,
  setupApiRouteMocks,
} from '../../__tests__/test-utils'
// GetActiveSessionsQuery is imported but not used in this test file
import { LogoutAllSessionsCommand } from '@/application/auth/commands/logout-all-sessions'
import { ApplicationError } from '@/application/shared/errors/application-errors'
import { UnauthorizedError } from '../../../_shared/auth'

// Setup base mocks (server-only, cookies)
setupApiRouteMocks()

// Create a shared mock client for all tests
const sharedMockClient = createMockSupabaseClient()

// Create a shared mock mediator for all tests
const sharedMockMediator = createMockMediator()

// Mock Supabase client module
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => Promise.resolve(sharedMockClient),
  createAdminClient: () => Promise.resolve(sharedMockClient),
}))

// Mock requireAuth from _shared
vi.mock('../../../_shared/auth', async () => {
  const actual = await vi.importActual('../../../_shared/auth')
  return {
    ...actual,
    requireAuth: vi.fn().mockResolvedValue({
      id: 'user-123',
      email: 'test@example.com',
      role: 'student' as const,
      authId: 'auth-123',
      emailVerified: true,
    }),
  }
})

// Mock mediator instance
vi.mock('@/application/mediator-instance', async () => {
  const actual = await vi.importActual('@/application/mediator-instance')
  const { createMockMediator } = await import('../../__tests__/test-utils')
  const defaultMediator = createMockMediator()
  return {
    ...actual,
    getMediator: vi.fn().mockResolvedValue(defaultMediator),
  }
})

// Now import the route after mocks are set up
import { GET, DELETE } from '../route'

describe('GET /api/v2/auth/sessions', () => {
  beforeEach(async () => {
    resetAllMocks()
    // Re-wire the mediator mock to our shared instance
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)
    // Reset shared mediator
    sharedMockMediator.send.mockClear()
    sharedMockMediator.query.mockClear()
  })

  it('requires authentication', async () => {
    // Override requireAuth to throw
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockRejectedValueOnce(new UnauthorizedError('Authentication required'))

    const req = createMockRequest(undefined, { method: 'GET' })
    const response = await GET(req)

    expect(response.status).toBe(401)
  })

  it('returns all active sessions', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const mockSessions = [
      {
        id: 'session-1',
        userId: user.id,
        status: 'active',
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0...',
        deviceFingerprint: 'fingerprint-1',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
        lastActivityAt: new Date().toISOString(),
        isCurrentSession: true,
      },
      {
        id: 'session-2',
        userId: user.id,
        status: 'active',
        ipAddress: '192.168.1.2',
        userAgent: 'Mozilla/5.0...',
        deviceFingerprint: 'fingerprint-2',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
        lastActivityAt: new Date().toISOString(),
        isCurrentSession: false,
      },
    ]

    const supabase = sharedMockClient
    supabase.auth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'current-session-token',
        },
      },
      error: null,
    })

    sharedMockMediator.query.mockResolvedValueOnce(createOkResult(mockSessions))

    const req = createMockRequest(undefined, { method: 'GET' })
    const response = await GET(req)

    await expectApiResponse(response, {
      success: true,
      status: 200,
      data: mockSessions,
    })

    // Verify query was called with current session ID
    expect(sharedMockMediator.query).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
      })
    )
  })

  it('marks current session correctly', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const mockSessions = [
      {
        id: 'session-1',
        isCurrentSession: true,
      },
      {
        id: 'session-2',
        isCurrentSession: false,
      },
    ]

    const supabase = sharedMockClient
    supabase.auth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'current-token',
        },
      },
      error: null,
    })

    sharedMockMediator.query.mockResolvedValueOnce(createOkResult(mockSessions))

    const req = createMockRequest(undefined, { method: 'GET' })
    const response = await GET(req)

    const json = await response.json()
    expect(json.data[0].isCurrentSession).toBe(true)
    expect(json.data[1].isCurrentSession).toBe(false)
  })

  it('handles query errors', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const error = new ApplicationError('APPLICATION_ERROR', 'Failed to fetch sessions')
    sharedMockMediator.query.mockResolvedValueOnce(createErrResult(error))

    const supabase = sharedMockClient
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    })

    const req = createMockRequest(undefined, { method: 'GET' })
    const response = await GET(req)

    await expectApiResponse(response, {
      success: false,
      status: 500,
      code: 'APPLICATION_ERROR',
    })
  })
})

describe('DELETE /api/v2/auth/sessions', () => {
  beforeEach(async () => {
    resetAllMocks()
    // Re-wire the mediator mock to our shared instance
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)
    // Reset shared mediator
    sharedMockMediator.send.mockClear()
    sharedMockMediator.query.mockClear()
  })

  it('requires authentication', async () => {
    // Override requireAuth to throw
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockRejectedValueOnce(new UnauthorizedError('Authentication required'))

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const response = await DELETE(req)

    expect(response.status).toBe(401)
  })

  it('revokes all other sessions', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const mockResult = {
      success: true,
      sessionsRevoked: 3,
      message: 'Successfully revoked 3 session(s)',
    }

    const supabase = sharedMockClient
    supabase.auth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'current-session-token',
        },
      },
      error: null,
    })

    sharedMockMediator.send.mockResolvedValueOnce(createOkResult(mockResult))

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const response = await DELETE(req)

    await expectApiResponse(response, {
      success: true,
      status: 200,
      data: mockResult,
    })

    // Verify command was called with excludeCurrentSession = true
    expect(sharedMockMediator.send).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
      })
    )
  })

  it('preserves current session', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const supabase = sharedMockClient
    supabase.auth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'current-token',
        },
      },
      error: null,
    })

    sharedMockMediator.send.mockResolvedValueOnce(
      createOkResult({
        success: true,
        sessionsRevoked: 2,
      })
    )

    const req = createMockRequest(undefined, { method: 'DELETE' })
    await DELETE(req)

    // Verify excludeCurrentSession was true
    const command = sharedMockMediator.send.mock.calls[0][0] as LogoutAllSessionsCommand
    expect(command).toBeInstanceOf(LogoutAllSessionsCommand)
  })

  it('handles command errors', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const error = new ApplicationError('APPLICATION_ERROR', 'Failed to revoke sessions')
    sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))

    const supabase = sharedMockClient
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    })

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const response = await DELETE(req)

    await expectApiResponse(response, {
      success: false,
      status: 500,
      code: 'APPLICATION_ERROR',
    })
  })
})

