/**
 * BVN Verification API Route Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from '../verify-bvn/route'
import { getMediator } from '@/application/mediator-instance'

vi.mock('@/application/mediator-instance', () => ({
  getMediator: vi.fn(),
}))

vi.mock('@/app/api/v2/_shared/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/app/api/v2/_shared/auth')>()
  return {
    ...actual,
    requireAuth: vi.fn(async () => ({
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'test@example.com',
      role: 'student',
      authId: 'auth-123',
      emailVerified: true,
    })),
  }
})

describe('POST /api/v2/identity/verify-bvn', () => {
  const mockMediator = {
    send: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Mock object for testing; full IMediator interface not needed
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

  it('should verify BVN successfully', async () => {
    const requestBody = {
      bvn: '12345678901',
      providedName: 'John Doe',
    }

    mockMediator.send.mockResolvedValue({
      isOk: () => true,
      value: 'verification-id-123',
    })

    const req = new NextRequest('http://localhost:3000/api/v2/identity/verify-bvn', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })

    const response = await POST(req)
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.success).toBe(true)
    expect(json.data.verificationId).toBeDefined()
    expect(mockMediator.send).toHaveBeenCalled()
  })

  it('should return 400 for invalid BVN', async () => {
    const req = new NextRequest('http://localhost:3000/api/v2/identity/verify-bvn', {
      method: 'POST',
      body: JSON.stringify({
        bvn: '123', // Invalid length
        providedName: 'John Doe',
      }),
    })

    const response = await POST(req)

    expect(response.status).toBe(400)
  })
})

