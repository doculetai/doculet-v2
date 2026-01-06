/**
 * Session Management API Route Tests
 *
 * Tests DELETE /api/v2/auth/sessions/[id]
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  createMockRequest,
  createMockUser,
  createMockMediator,
  createOkResult,
  createErrResult,
  expectApiResponse,
  resetAllMocks,
  setupApiRouteMocks,
} from '../../__tests__/test-utils'
// LogoutCommand is imported but not used in this test file
import { ApplicationError } from '@/application/shared/errors/application-errors'
import { UnauthorizedError } from '../../../_shared/auth'

// Setup mocks before importing route
setupApiRouteMocks()

// Create a shared mock mediator for all tests
const sharedMockMediator = createMockMediator()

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
import { DELETE } from '../[id]/route'

describe('DELETE /api/v2/auth/sessions/[id]', () => {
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
    const context = {
      params: Promise.resolve({ id: 'session-123' }),
    }

    const response = await DELETE(req, context)

    expect(response.status).toBe(401)
  })

  it('revokes specific session', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const mockResult = {
      success: true,
      sessionId: 'session-123',
      message: 'Successfully logged out',
    }

    sharedMockMediator.send.mockResolvedValueOnce(createOkResult(mockResult))

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const context = {
      params: Promise.resolve({ id: 'session-123' }),
    }

    const response = await DELETE(req, context)

    await expectApiResponse(response, {
      success: true,
      status: 200,
      data: mockResult,
    })

    // Verify command was called with session ID and user ID
    expect(sharedMockMediator.send).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: 'session-123',
        userId: user.id,
      })
    )
  })

  it('handles missing session ID', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const context = {
      params: Promise.resolve({ id: '' }),
    }

    const response = await DELETE(req, context)

    await expectApiResponse(response, {
      success: false,
      status: 400,
      code: 'VALIDATION_ERROR',
    })
  })

  it('handles session not owned by user', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const error = new ApplicationError('APP_UNAUTHORIZED', 'Session not found or access denied')
    sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const context = {
      params: Promise.resolve({ id: 'other-user-session' }),
    }

    const response = await DELETE(req, context)

    await expectApiResponse(response, {
      success: false,
      status: 401,
      code: 'APP_UNAUTHORIZED',
    })
  })

  it('handles invalid session ID', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const error = new ApplicationError('HANDLER_NOT_FOUND', 'Session not found')
    sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const context = {
      params: Promise.resolve({ id: 'invalid-session-id' }),
    }

    const response = await DELETE(req, context)

    await expectApiResponse(response, {
      success: false,
      status: 404,
      code: 'HANDLER_NOT_FOUND',
    })
  })

  it('handles command errors', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const error = new ApplicationError('APPLICATION_ERROR', 'Failed to revoke session')
    sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))

    const req = createMockRequest(undefined, { method: 'DELETE' })
    const context = {
      params: Promise.resolve({ id: 'session-123' }),
    }

    const response = await DELETE(req, context)

    await expectApiResponse(response, {
      success: false,
      status: 500,
      code: 'APPLICATION_ERROR',
    })
  })
})

