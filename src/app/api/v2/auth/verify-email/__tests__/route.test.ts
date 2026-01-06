/**
 * verify-email API Route Tests
 *
 * Tests for auth/verify-email
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from '../route'
import { createClient } from '@/lib/supabase/server'

// Mock Supabase
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

// Mock server-only
vi.mock('server-only', () => ({}))

describe('verify-email API Routes', () => {
  let mockSelect: ReturnType<typeof vi.fn>
  let mockEq: ReturnType<typeof vi.fn>
  let mockSingle: ReturnType<typeof vi.fn>
  let mockFrom: ReturnType<typeof vi.fn>

  const mockSupabase = {
    auth: {
      verifyOtp: vi.fn(),
    },
    from: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Setup chainable mocks
    mockSingle = vi.fn()
    mockEq = vi.fn().mockReturnValue({ single: mockSingle })
    mockSelect = vi.fn().mockReturnValue({ eq: mockEq })
    mockFrom = vi.fn().mockReturnValue({
      select: mockSelect,
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
    })

    mockSupabase.from = mockFrom
    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)
  })

  describe('GET /api/v2/auth/verify-email', () => {
    it('should verify email successfully and redirect', async () => {
      mockSupabase.auth.verifyOtp.mockResolvedValue({
        data: {
          user: {
            id: 'auth-123',
            email: 'user@example.com',
          },
        },
        error: null,
      })

      mockSingle.mockResolvedValue({
        data: { id: 'user-123' },
        error: null,
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/verify-email?token=test-token&type=signup`, {
        method: 'GET',
      })

      const response = await GET(req)

      // This route redirects, so check for redirect status
      expect([302, 307, 308]).toContain(response.status)
    })

    it('should handle invalid token', async () => {
      mockSupabase.auth.verifyOtp.mockResolvedValue({
        data: { user: null },
        error: { message: 'invalid token' },
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/verify-email?token=invalid-token`, {
        method: 'GET',
      })

      const response = await GET(req)

      // Should redirect with error
      expect([302, 307, 308]).toContain(response.status)
    })
  })
})
