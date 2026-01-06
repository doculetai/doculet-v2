/**
 * Verifications API Route Tests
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

describe('Verifications API Routes', () => {
  const mockMediator = {
    send: vi.fn(),
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    mockMediator.query.mockReset()
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

  describe('GET /api/v2/verifications', () => {
    it('should list verifications successfully', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult([
          {
            id: 'ver-1',
            documentId: 'doc-1',
            status: 'passed',
          },
        ])
      )

      const req = new NextRequest('http://localhost:3000/api/v2/verifications?documentId=doc-1', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.items).toBeDefined()
    })

    it('should return empty list when no documentId provided', async () => {
      const req = new NextRequest('http://localhost:3000/api/v2/verifications', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.items).toEqual([])
    })
  })

  describe('POST /api/v2/verifications', () => {
    it('should start verification successfully', async () => {
      const requestBody = {
        documentId: 'doc-123',
        tier: 'ai_only',
      }

      mockMediator.send.mockResolvedValue(createOkResult('ver-123'))

      const req = new NextRequest('http://localhost:3000/api/v2/verifications', {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
      expect(json.data.id).toBe('ver-123')
    })

    it('should return 400 for invalid request body', async () => {
      const req = new NextRequest('http://localhost:3000/api/v2/verifications', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })
  })
})

