/**
 * Wallet API Route Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from '../route'
import { getMediator } from '@/application/mediator-instance'
import { createOkResult } from '../../__tests__/test-utils'

// Mock the mediator
vi.mock('@/application/mediator-instance', () => ({
  getMediator: vi.fn(),
}))

// Mock auth
vi.mock('@/app/api/v2/_shared/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/app/api/v2/_shared/auth')>()
  return {
    ...actual,
    requireAuth: vi.fn(async () => ({
      id: 'user-123',
      email: 'test@example.com',
      role: 'student',
      authId: 'auth-123',
      emailVerified: true,
    })),
  }
})

describe('Wallet API Routes', () => {
  const mockMediator = {
    send: vi.fn(),
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    mockMediator.query.mockReset()
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

  describe('GET /api/v2/wallet', () => {
    it('should get wallet successfully', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult({
          id: 'wallet-123',
          userId: 'user-123',
          balance: 10000,
          freeVerificationsRemaining: 5,
        })
      )

      const req = new NextRequest('http://localhost:3000/api/v2/wallet', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.balance).toBeDefined()
    })
  })

  describe('POST /api/v2/wallet', () => {
    it('should create wallet successfully', async () => {
      mockMediator.send.mockResolvedValue(createOkResult('wallet-123'))

      const req = new NextRequest('http://localhost:3000/api/v2/wallet', {
        method: 'POST',
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
      expect(json.data.walletId).toBe('wallet-123')
    })
  })
})

