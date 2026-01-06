/**
 * logout API Route Tests
 *
 * Tests for auth/logout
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

describe('logout API Routes', () => {
  const mockSupabase = {
    auth: {
      getSession: vi.fn(),
      signOut: vi.fn(),
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)
  })

  describe('POST /api/v2/auth/logout', () => {
    it('should logout successfully', async () => {
      mockSupabase.auth.getSession.mockResolvedValue({
        data: {
          session: {
            access_token: 'token',
            expires_at: Date.now() + 3600 * 1000,
          },
        },
        error: null,
      })

      mockSupabase.auth.signOut.mockResolvedValue({ error: null })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/logout`, {
        method: 'POST',
      })

      const response = await POST(req)

      expect(response.status).toBe(204)
      expect(mockSupabase.auth.signOut).toHaveBeenCalled()
    })

    it('should return 401 if no active session', async () => {
      mockSupabase.auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null,
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/logout`, {
        method: 'POST',
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(401)
      expect(json.success).toBe(false)
      expect(json.code).toBe('UNAUTHORIZED')
    })
  })
})
