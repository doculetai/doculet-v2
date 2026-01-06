/**
 * Users API Route Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from '../route'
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
    requireRole: vi.fn(async () => ({
      id: 'admin-123',
      email: 'admin@example.com',
      role: 'admin',
      authId: 'auth-123',
      emailVerified: true,
    })),
  }
})

describe('Users API Routes', () => {
  const mockMediator = {
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.query.mockReset()
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

  describe('GET /api/v2/users', () => {
    it('should list users successfully (admin only)', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult({
          items: [
            {
              id: 'user-1',
              email: 'user1@example.com',
              role: 'student',
            },
          ],
          total: 1,
          hasMore: false,
        })
      )

      const req = new NextRequest('http://localhost:3000/api/v2/users?page=1&limit=20', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.items).toBeDefined()
    })

    it('should filter users by role', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult({
          items: [],
          total: 0,
          hasMore: false,
        })
      )

      const req = new NextRequest('http://localhost:3000/api/v2/users?role=student', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
    })
  })
})

