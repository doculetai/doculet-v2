/**
 * Documents API Route Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from '../route'
import { getMediator } from '@/application/mediator-instance'
import { createOkResult } from '../../../__tests__/test-utils'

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

describe('Documents API Routes', () => {
  const mockMediator = {
    send: vi.fn(),
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    mockMediator.query.mockReset()
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

  describe('GET /api/v2/documents', () => {
    it('should list documents successfully', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult({
          items: [
            {
              id: 'doc-1',
              fileName: 'test.pdf',
              status: 'verified',
            },
          ],
          total: 1,
          hasMore: false,
        })
      )

      const req = new NextRequest('http://localhost:3000/api/v2/documents?page=1&limit=20', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.items).toBeDefined()
      expect(json.data.total).toBe(1)
    })

    it('should filter documents by status', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult({
          items: [],
          total: 0,
          hasMore: false,
        })
      )

      const req = new NextRequest('http://localhost:3000/api/v2/documents?status=verified', {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
    })
  })

  describe('POST /api/v2/documents', () => {
    it('should upload document successfully', async () => {
      const requestBody = {
        type: 'bank_statement',
        fileName: 'statement.pdf',
        fileSize: 1024,
        mimeType: 'application/pdf',
        fileUrl: 'https://storage.example.com/file.pdf',
        fileHash: 'hash123',
      }

      mockMediator.send.mockResolvedValue(createOkResult('doc-123'))

      const req = new NextRequest('http://localhost:3000/api/v2/documents', {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
      expect(json.data.id).toBe('doc-123')
    })

    it('should return 400 for invalid request body', async () => {
      const req = new NextRequest('http://localhost:3000/api/v2/documents', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })
  })
})

