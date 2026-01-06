/**
 * password-reset API Route Tests
 *
 * Tests for auth/password-reset
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from '../route'
import { createClient } from '@/lib/supabase/server'

// Mock Supabase
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

// Mock server-only
vi.mock('server-only', () => ({}))

describe('password-reset API Routes', () => {
  const mockSupabase = {
    auth: {
      resetPasswordForEmail: vi.fn(),
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)
  })

  describe('POST /api/v2/auth/password-reset', () => {
    it('should handle POST request successfully', async () => {
      const requestBody = {
        email: 'user@example.com',
      }

      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
        error: null,
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/password-reset`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.message).toBeDefined()
    })

    it('should return 400 for invalid request body', async () => {
      const req = new NextRequest(`http://localhost:3000/api/v2/auth/password-reset`, {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })

    it('should handle rate limiting', async () => {
      const requestBody = {
        email: 'user@example.com',
      }

      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
        error: { message: 'rate limit exceeded' },
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/password-reset`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(429)
      expect(json.success).toBe(false)
      expect(json.code).toBe('TOO_MANY_ATTEMPTS')
    })
  })
})
