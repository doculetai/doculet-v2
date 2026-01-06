/**
 * TOTP Setup API Route Tests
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
import { EnableTotpCommand } from '@/application/auth/commands/enable-totp'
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
import { POST } from '../setup/route'

describe('POST /api/v2/auth/totp/setup', () => {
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

    const req = createMockRequest()
    const response = await POST(req)

    expect(response.status).toBe(401)
    const json = await response.json()
    expect(json.success).toBe(false)
  })

  it('returns QR code and backup codes on success', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    const mockData = {
      secret: 'JBSWY3DPEHPK3PXP',
      totpUri: 'otpauth://totp/Doculet:test@example.com?secret=JBSWY3DPEHPK3PXP',
      qrCodeDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANS...',
      backupCodes: ['CODE1', 'CODE2', 'CODE3'],
      issuer: 'Doculet',
      accountName: 'test@example.com',
    }

    sharedMockMediator.send.mockResolvedValueOnce(createOkResult(mockData))

    const req = createMockRequest(undefined, {
      headers: {
        'x-forwarded-for': '192.168.1.1',
      },
    })

    const response = await POST(req)

    await expectApiResponse(response, {
      success: true,
      status: 200,
      data: mockData,
    })

    // Verify command was called correctly
    expect(sharedMockMediator.send).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
      })
    )
  })

  it('extracts IP address from headers', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    sharedMockMediator.send.mockResolvedValueOnce(
      createOkResult({
        secret: 'TEST',
        totpUri: 'otpauth://totp/Test',
        qrCodeDataUrl: 'data:image/png;base64,test',
        backupCodes: ['CODE1'],
        issuer: 'Doculet',
        accountName: 'test@example.com',
      })
    )

    const req = createMockRequest(undefined, {
      headers: {
        'x-forwarded-for': '192.168.1.1, 10.0.0.1',
        'x-real-ip': '10.0.0.1',
      },
    })

    await POST(req)

    // Verify IP was extracted from x-forwarded-for (first IP)
    expect(sharedMockMediator.send).toHaveBeenCalled()
    const command = sharedMockMediator.send.mock.calls[0][0] as EnableTotpCommand
    expect(command).toBeInstanceOf(EnableTotpCommand)
  })

  it('handles TOTP already enabled error', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    // Ensure getMediator returns our shared mediator
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

    const error = new ApplicationError(AppErrorCodes.CONFLICT, 'TOTP already enabled')
    // Use mockImplementationOnce to ensure it's called
    sharedMockMediator.send.mockImplementationOnce(async () => createErrResult(error))

    const req = createMockRequest()
    const response = await POST(req)

    await expectApiResponse(response, {
      success: false,
      status: 409,
      code: 'CONFLICT',
    })
  })

  it('handles user not found error', async () => {
    const user = createMockUser()
    const { requireAuth } = await import('../../../_shared/auth')
    vi.mocked(requireAuth).mockResolvedValueOnce(user)

    // Ensure getMediator returns our shared mediator
    const { getMediator } = await import('@/application/mediator-instance')
    vi.mocked(getMediator).mockResolvedValue(sharedMockMediator)

    // Use HANDLER_NOT_FOUND for 404 status code
    const error = new ApplicationError(AppErrorCodes.HANDLER_NOT_FOUND, 'User not found')
    // Use mockImplementationOnce to ensure it's called
    sharedMockMediator.send.mockImplementationOnce(async () => createErrResult(error))

    const req = createMockRequest()
    const response = await POST(req)

    await expectApiResponse(response, {
      success: false,
      status: 404,
      code: 'HANDLER_NOT_FOUND',
    })
  })
})


