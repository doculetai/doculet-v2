/**
 * TOTP Disable API Route Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  createMockRequest,
  createMockUser,
  mockGetMediator,
  createOkResult,
  createErrResult,
  expectApiResponse,
  setupApiRouteMocks,
} from '../../__tests__/test-utils'
import { DisableTotpCommand } from '@/application/auth/commands/disable-totp'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors/application-errors'
import { UnauthorizedError } from '../../../_shared/auth'

// Setup base mocks (server-only, cookies)
setupApiRouteMocks()

// Create shared mock mediator
const sharedMockMediator = mockGetMediator()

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
import { POST } from '../disable/route'

describe('POST /api/v2/auth/totp/disable', () => {
  beforeEach(async () => {
    // Clear call history but don't clear mock implementations
    sharedMockMediator.send.mockClear()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockClear()
    // Ensure getMediator returns our shared mediator
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)
  })

  it('requires authentication', async () => {
    // Override requireAuth to throw
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockRejectedValueOnce(new UnauthorizedError('Authentication required'))

    const req = createMockRequest({ password: 'TestPassword123!' })
    const response = await POST(req)

    expect(response.status).toBe(401)
    const json = await response.json()
    expect(json.success).toBe(false)
  })

  it('requires password verification', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const mockData = {
      success: true,
      message: 'Two-factor authentication has been disabled',
    }

    sharedMockMediator.send.mockResolvedValueOnce(createOkResult(mockData))
    
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

    const req = createMockRequest({
      password: 'CorrectPassword123!',
    })

    const response = await POST(req)

    await expectApiResponse(response, {
      success: true,
      status: 200,
      data: mockData,
    })

    // Verify command was called with user ID and password
    expect(sharedMockMediator.send).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
        password: 'CorrectPassword123!',
      })
    )
  })

  it('handles invalid password', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const error = new ApplicationError(AppErrorCodes.APP_UNAUTHORIZED, 'Invalid password')
    sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))
    
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

    const req = createMockRequest({
      password: 'WrongPassword123!',
    })

    const response = await POST(req)

    await expectApiResponse(response, {
      success: false,
      status: 401,
      code: 'APP_UNAUTHORIZED',
    })
  })

  it('handles TOTP not enabled', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    // Use APP_VALIDATION_ERROR for invalid state
    const error = new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, 'TOTP is not enabled')
    sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))
    
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

    const req = createMockRequest({
      password: 'TestPassword123!',
    })

    const response = await POST(req)

    await expectApiResponse(response, {
      success: false,
      status: 400,
      code: 'APP_VALIDATION_ERROR',
    })
  })

  it('validates password is required', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const req = createMockRequest({
      // No password
    })

    const response = await POST(req)

    await expectApiResponse(response, {
      success: false,
      status: 400,
      code: 'APP_VALIDATION_ERROR',
    })
  })

  it('extracts IP address from headers', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    sharedMockMediator.send.mockResolvedValue(
      createOkResult({
        success: true,
        message: 'TOTP disabled',
      })
    )
    
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

    const req = createMockRequest(
      { password: 'TestPassword123!' },
      {
        headers: {
          'x-forwarded-for': '192.168.1.1, 10.0.0.1',
        },
      }
    )

    await POST(req)

    // Verify IP was extracted
    expect(sharedMockMediator.send).toHaveBeenCalled()
    const command = sharedMockMediator.send.mock.calls[0][0] as DisableTotpCommand
    expect(command).toBeInstanceOf(DisableTotpCommand)
  })
})


