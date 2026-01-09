/**
 * [id] API Route Tests
 *
 * Tests for partner/api-keys/[id]
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'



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

describe('[id] API Routes', () => {
  const mockMediator = {
    send: vi.fn(),
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    mockMediator.query.mockReset()
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })







  describe('DELETE /api/v2/partner/api-keys/[id]', () => {
    it('should handle DELETE request successfully', async () => {
      mockMediator.send.mockResolvedValue(createOkResult(undefined))

      const req = new NextRequest(`http://localhost:3000/api/v2/partner/api-keys/[id]`, {
        method: 'DELETE',
      })

      const response = await DELETE(req)

      expect([200, 204]).toContain(response.status)
    })
  })
})
