/**
 * Google OAuth API Route Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  createMockRequest,
  createMockSupabaseClient,
  resetAllMocks,
  setupApiRouteMocks,
} from '../../__tests__/test-utils'

// Setup base mocks (server-only, cookies)
setupApiRouteMocks()

// Create a shared mock client for all tests
const sharedMockClient = createMockSupabaseClient()

// Mock Supabase client module
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => Promise.resolve(sharedMockClient),
  createAdminClient: () => Promise.resolve(sharedMockClient),
}))

// Now import the route after mocks are set up
import { GET } from '../route'

describe('GET /api/v2/auth/google', () => {
  beforeEach(() => {
    resetAllMocks()
  })

  it('generates OAuth URL and redirects', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOAuth.mockResolvedValue({
      data: {
        url: 'https://accounts.google.com/o/oauth2/v2/auth?client_id=...',
        provider: 'google',
      },
      error: null,
    })

    const req = createMockRequest(undefined, {
      method: 'GET',
      url: 'http://localhost:3000/api/v2/auth/google',
    })

    const response = await GET(req)

    // Should redirect to Google OAuth
    expect(response.status).toBe(307) // Redirect
    expect(response.headers.get('location')).toContain('accounts.google.com')

    // Verify Supabase was called
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
      })
    )
  })

  it('handles redirect_to parameter', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOAuth.mockResolvedValue({
      data: {
        url: 'https://accounts.google.com/o/oauth2/v2/auth',
        provider: 'google',
      },
      error: null,
    })

    const req = createMockRequest(undefined, {
      method: 'GET',
      url: 'http://localhost:3000/api/v2/auth/google?redirect_to=/sponsor',
    })

    await GET(req)

    // Verify callback URL includes redirect_to (encoded in callback URL)
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
        options: expect.objectContaining({
          // The callback URL includes redirect_to as a query param
          redirectTo: expect.stringContaining('redirect_to=%2Fsponsor'),
        }),
      })
    )
  })

  it('redirects to error page on OAuth failure', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOAuth.mockResolvedValue({
      data: {
        url: null,
        provider: 'google',
      },
      error: {
        message: 'OAuth failed',
        status: 400,
      },
    })

    const req = createMockRequest(undefined, {
      method: 'GET',
      url: 'http://localhost:3000/api/v2/auth/google',
    })

    const response = await GET(req)

    // Should redirect to login with error
    expect(response.status).toBe(307)
    const location = response.headers.get('location')
    expect(location).toContain('/auth/login')
    expect(location).toContain('error=oauth_failed')
  })

  it('handles unexpected errors', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOAuth.mockRejectedValue(new Error('Unexpected error'))

    const req = createMockRequest(undefined, {
      method: 'GET',
      url: 'http://localhost:3000/api/v2/auth/google',
    })

    const response = await GET(req)

    // Should redirect to login with error
    expect(response.status).toBe(307)
    const location = response.headers.get('location')
    expect(location).toContain('/auth/login')
    expect(location).toContain('error=oauth_unexpected_error')
  })

  it('uses default redirect path when not specified', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOAuth.mockResolvedValue({
      data: {
        url: 'https://accounts.google.com/o/oauth2/v2/auth',
        provider: 'google',
      },
      error: null,
    })

    const req = createMockRequest(undefined, {
      method: 'GET',
      url: 'http://localhost:3000/api/v2/auth/google',
    })

    await GET(req)

    // Verify default redirect path is used (encoded in callback URL)
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
        options: expect.objectContaining({
          // Default redirect_to=/student encoded in callback URL
          redirectTo: expect.stringContaining('redirect_to=%2Fstudent'),
        }),
      })
    )
  })
})



