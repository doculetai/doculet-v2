/**
 * Payment API Routes Tests
 *
 * Tests for the payment API endpoints.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST, GET } from '../route'
import { getMediator } from '@/application/mediator-instance'

// Mock the mediator
vi.mock('@/application/mediator-instance', () => ({
  getMediator: vi.fn(),
}))

// Mock auth with actual error classes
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

describe('Payment API Routes', () => {
  const mockMediator = {
    send: vi.fn(),
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    mockMediator.query.mockReset()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Mock object for testing; full IMediator interface not needed
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

  describe('POST /api/v2/payments', () => {
    it('should initialize payment successfully', async () => {
      const requestBody = {
        amountKobo: 50000,
        email: 'test@example.com',
        description: 'Test payment',
      }

      mockMediator.send.mockResolvedValue({
        isOk: () => true,
        value: {
          reference: 'pay_ref_123',
          authorizationUrl: 'https://checkout.paystack.com/xxxxx',
          accessCode: 'access_code_123',
        },
      })

      const req = new NextRequest('http://localhost:3000/api/v2/payments', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
      expect(json.data.reference).toBeDefined()
      expect(json.data.authorizationUrl).toBeDefined()
      expect(mockMediator.send).toHaveBeenCalled()
    })

    it('should return 400 for invalid request', async () => {
      const req = new NextRequest('http://localhost:3000/api/v2/payments', {
        method: 'POST',
        body: JSON.stringify({}),
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })
  })

  describe('GET /api/v2/payments', () => {
    it('should list user payments successfully', async () => {
      mockMediator.query.mockResolvedValue({
        isOk: () => true,
        value: {
          items: [],
          total: 0,
          page: 1,
          limit: 20,
          hasMore: false,
        },
      })

      const req = new NextRequest('http://localhost:3000/api/v2/payments', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.items).toBeDefined()
      expect(mockMediator.query).toHaveBeenCalled()
    })
  })
})

