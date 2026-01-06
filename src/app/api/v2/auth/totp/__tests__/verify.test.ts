/**
 * TOTP Verify API Route Tests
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
import { VerifyTotpCommand } from '@/application/auth/commands/verify-totp'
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
import { POST } from '../verify/route'

describe('POST /api/v2/auth/totp/verify', () => {
  beforeEach(async () => {
    // Clear call history but don't clear mock implementations
    sharedMockMediator.send.mockClear()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockClear()
    // Ensure getMediator returns our shared mediator
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)
  })

  describe('Setup Verification', () => {
    it('requires authentication for setup verification', async () => {
      // Override requireAuth to throw
      const { requireAuth } = await import('../../../_shared/auth')
      vi.mocked(requireAuth).mockRejectedValueOnce(new UnauthorizedError('Authentication required'))

      const req = createMockRequest({
        code: '123456',
        isSetupVerification: true,
      })

      const response = await POST(req)

      expect(response.status).toBe(401)
      const json = await response.json()
      expect(json.success).toBe(false)
    })

    it('verifies TOTP code during setup', async () => {
      const user = createMockUser()
      const { requireAuth } = await import('../../../_shared/auth')
      vi.mocked(requireAuth).mockResolvedValueOnce(user)

      const mockData = {
        success: true,
        message: 'Two-factor authentication enabled successfully',
      }

      sharedMockMediator.send.mockResolvedValueOnce(createOkResult(mockData))
      
      const { getMediator } = await import('@/application/mediator-instance')
      vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

      const req = createMockRequest({
        code: '123456',
        isSetupVerification: true,
      })

      const response = await POST(req)

      await expectApiResponse(response, {
        success: true,
        status: 200,
        data: mockData,
      })

      // Verify command was called correctly
      expect(sharedMockMediator.send).toHaveBeenCalled()
      const command = sharedMockMediator.send.mock.calls[0][0]
      expect(command).toBeInstanceOf(VerifyTotpCommand)
    })

    it('handles invalid TOTP code', async () => {
      const user = createMockUser()
      const { requireAuth } = await import('../../../_shared/auth')
      vi.mocked(requireAuth).mockResolvedValueOnce(user)

      const error = new ApplicationError(AppErrorCodes.APP_UNAUTHORIZED, 'Invalid TOTP code')
      sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))
      
      const { getMediator } = await import('@/application/mediator-instance')
      vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

      const req = createMockRequest({
        code: '000000',
        isSetupVerification: true,
      })

      const response = await POST(req)

      await expectApiResponse(response, {
        success: false,
        status: 401,
        code: 'APP_UNAUTHORIZED',
      })
    })
  })

  describe('Login Verification', () => {
    it('requires pendingSessionToken for login verification', async () => {
      const req = createMockRequest({
        code: '123456',
        isSetupVerification: false,
        // No pendingSessionToken
      })

      const response = await POST(req)

      await expectApiResponse(response, {
        success: false,
        status: 400,
        code: 'VALIDATION_ERROR',
      })
    })

    it('verifies TOTP code during login', async () => {
      const mockData = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
          role: 'student',
        },
        session: {
          accessToken: 'token',
          refreshToken: 'refresh',
          expiresAt: Date.now() + 3600,
        },
      }

      sharedMockMediator.send.mockResolvedValueOnce(createOkResult(mockData))
      
      const { getMediator } = await import('@/application/mediator-instance')
      vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

      const req = createMockRequest({
        code: '123456',
        pendingSessionToken: 'pending-token-123',
        isSetupVerification: false,
      })

      const response = await POST(req)

      await expectApiResponse(response, {
        success: true,
        status: 200,
        data: mockData,
      })

      // Verify command was called with pending session token
      expect(sharedMockMediator.send).toHaveBeenCalled()
      const command = sharedMockMediator.send.mock.calls[0][0]
      expect(command).toBeInstanceOf(VerifyTotpCommand)
    })

    it('handles expired pending session token', async () => {
      // SESSION_EXPIRED is a domain error code, use APP_UNAUTHORIZED for application layer
      const error = new ApplicationError(AppErrorCodes.APP_UNAUTHORIZED, 'Session token expired')
      sharedMockMediator.send.mockResolvedValueOnce(createErrResult(error))
      
      const { getMediator } = await import('@/application/mediator-instance')
      vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

      const req = createMockRequest({
        code: '123456',
        pendingSessionToken: 'expired-token',
        isSetupVerification: false,
      })

      const response = await POST(req)

      await expectApiResponse(response, {
        success: false,
        status: 401,
        code: 'APP_UNAUTHORIZED',
      })
    })
  })

  describe('Validation', () => {
    it('validates code format (6 digits)', async () => {
      const req = createMockRequest({
        code: '12345', // Only 5 digits
        isSetupVerification: false,
        pendingSessionToken: 'token',
      })

      const response = await POST(req)

      await expectApiResponse(response, {
        success: false,
        status: 400,
        code: 'APP_VALIDATION_ERROR',
      })
    })

    it('validates code contains only digits', async () => {
      const req = createMockRequest({
        code: '12345a', // Contains letter
        isSetupVerification: false,
        pendingSessionToken: 'token',
      })

      const response = await POST(req)

      await expectApiResponse(response, {
        success: false,
        status: 400,
        code: 'APP_VALIDATION_ERROR',
      })
    })
  })
})

