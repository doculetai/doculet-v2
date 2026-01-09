/**
 * share API Route Tests
 *
 * Tests for documents/[id]/share
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from '../route'
import { POST } from '../route'

import { DELETE } from '../route'
import { getMediator } from '@/application/mediator-instance'
import { createOkResult } from '../../../../__tests__/test-utils'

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
    requireRole: vi.fn(async () => ({
      id: 'user-123',
      email: 'test@example.com',
      role: 'admin',
      authId: 'auth-123',
      emailVerified: true,
    })),
  }
})

describe('share API Routes', () => {
  const mockMediator = {
    send: vi.fn(),
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    mockMediator.query.mockReset()
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

  describe('GET /api/v2/documents/[id]/share', () => {
    it('should handle GET request successfully', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult({
          items: [],
          total: 0,
          hasMore: false,
        })
      )

      const req = new NextRequest(`http://localhost:3000/api/v2/documents/[id]/share`, {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
    })
  })

  describe('POST /api/v2/documents/[id]/share', () => {
    it('should handle POST request successfully', async () => {
      const requestBody = {
        // Add required fields based on route schema
      }

      mockMediator.send.mockResolvedValue(createOkResult('id-123'))

      const req = new NextRequest(`http://localhost:3000/api/v2/documents/[id]/share`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
    })

    it('should return 400 for invalid request body', async () => {
      const req = new NextRequest(`http://localhost:3000/api/v2/documents/[id]/share`, {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })
  })



  describe('DELETE /api/v2/documents/[id]/share', () => {
    it('should handle DELETE request successfully', async () => {
      mockMediator.send.mockResolvedValue(createOkResult(undefined))

      const req = new NextRequest(`http://localhost:3000/api/v2/documents/[id]/share`, {
        method: 'DELETE',
      })

      const response = await DELETE(req)

      expect([200, 204]).toContain(response.status)
    })
  })
})
