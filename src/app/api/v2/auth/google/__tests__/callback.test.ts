/**
 * Google OAuth Callback API Route Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// Mock Supabase SSR
vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(),
}))

// Mock server-only
vi.mock('server-only', () => ({}))

// Set environment variables
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

// Import after mocks
import { GET } from '../callback/route'
// createOkResult reserved for future tests
import type { createOkResult as _createOkResult } from '../../test-utils'

describe('GET /api/v2/auth/google/callback', () => {
  let mockSupabase: {
    auth: {
      exchangeCodeForSession: ReturnType<typeof vi.fn>
    }
    from: ReturnType<typeof vi.fn>
    cookies: {
      getAll: ReturnType<typeof vi.fn>
      setAll: ReturnType<typeof vi.fn>
    }
  }

  let mockMaybeSingle: ReturnType<typeof vi.fn>
  let mockSingle: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.clearAllMocks()

    // Setup chainable mocks
    mockMaybeSingle = vi.fn()
    mockSingle = vi.fn()
    const mockEq = vi.fn().mockReturnValue({ single: mockSingle, maybeSingle: mockMaybeSingle })
    const mockSelect = vi.fn().mockReturnValue({ eq: mockEq })

    mockSupabase = {
      auth: {
        exchangeCodeForSession: vi.fn(),
      },
      from: vi.fn().mockReturnValue({
        select: mockSelect,
        insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: mockSingle }) }),
        update: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: mockSingle }) }),
      }),
      cookies: {
        getAll: vi.fn().mockReturnValue([]),
        setAll: vi.fn(),
      },
    }

    vi.mocked(createServerClient).mockReturnValue(mockSupabase as any)
  })

  it('exchanges code for session and redirects', async () => {
    // Mock successful exchangeCodeForSession
    mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          expires_at: Date.now() + 3600,
          expires_in: 3600,
          user: {
            id: 'user-123',
            email: 'test@example.com',
            user_metadata: {
              role: 'student',
            },
          },
        },
      },
      error: null,
    })

    // Mock profile lookup
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: 'profile-123',
        role: 'student',
        first_name: 'Test',
        last_name: 'User',
      },
      error: null,
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/google/callback?code=oauth-code', {
      method: 'GET',
    })

    const response = await GET(req)

    // Should redirect to dashboard
    expect(response.status).toBe(307)
    const location = response.headers.get('location')
    expect(location).toContain('/student')
  })

  it('redirects to correct dashboard based on role', async () => {
    // Mock successful exchangeCodeForSession
    mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'token',
          user: {
            id: 'user-123',
            email: 'sponsor@example.com',
          },
        },
      },
      error: null,
    })

    mockMaybeSingle.mockResolvedValue({
      data: {
        id: 'profile-123',
        role: 'sponsor',
      },
      error: null,
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/google/callback?code=code', {
      method: 'GET',
    })

    const response = await GET(req)

    const location = response.headers.get('location')
    expect(location).toContain('/sponsor')
  })

  it('handles invalid OAuth code', async () => {
    // Mock exchangeCodeForSession returning error
    mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({
      data: {
        session: null,
      },
      error: {
        message: 'Invalid code',
        status: 400,
      },
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/google/callback?code=invalid-code', {
      method: 'GET',
    })

    const response = await GET(req)

    // Should redirect to login with error
    expect(response.status).toBe(307)
    const location = response.headers.get('location')
    expect(location).toContain('/auth/login')
    expect(location).toContain('error=oauth_')
  })

  it('handles expired OAuth code', async () => {
    // Mock exchangeCodeForSession returning error
    mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({
      data: {
        session: null,
      },
      error: {
        message: 'Code expired',
        status: 400,
      },
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/google/callback?code=expired-code', {
      method: 'GET',
    })

    const response = await GET(req)

    expect(response.status).toBe(307)
    const location = response.headers.get('location')
    expect(location).toContain('/auth/login')
    expect(location).toContain('error=oauth_')
  })

  it('handles redirect_to parameter', async () => {
    // Mock successful exchangeCodeForSession
    mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'token',
          user: {
            id: 'user-123',
            email: 'test@example.com',
          },
        },
      },
      error: null,
    })

    // Mock profile lookup with no role (so it uses redirect_to)
    mockMaybeSingle.mockResolvedValue({
      data: null,
      error: null,
    })

    // Mock successful profile creation via insert
    mockSingle.mockResolvedValue({
      data: {
        id: 'profile-new-456',
        role: 'student',
      },
      error: null,
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/google/callback?code=code&redirect_to=/custom-path', {
      method: 'GET',
    })

    const response = await GET(req)

    const location = response.headers.get('location')
    expect(location).toContain('/custom-path')
  })

  it('creates new user if needed', async () => {
    // Mock successful exchangeCodeForSession
    mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'token',
          user: {
            id: 'new-user-123',
            email: 'newuser@example.com',
          },
        },
      },
      error: null,
    })

    // Profile doesn't exist (new user) - no role means fallback to redirectTo
    mockMaybeSingle.mockResolvedValue({
      data: null,
      error: {
        message: 'Not found',
        code: 'PGRST116',
      },
    })

    // Mock successful profile creation via insert
    mockSingle.mockResolvedValue({
      data: {
        id: 'profile-new-123',
        role: 'student',
      },
      error: null,
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/google/callback?code=code', {
      method: 'GET',
    })

    const response = await GET(req)

    // Should redirect to default dashboard (student)
    expect(response.status).toBe(307)
    const location = response.headers.get('location')
    expect(location).toContain('/student')
  })
})
