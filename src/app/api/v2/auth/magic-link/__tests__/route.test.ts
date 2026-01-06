/**
 * Magic Link API Route Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  createMockRequest,
  createMockSupabaseClient,
  expectApiResponse,
  resetAllMocks,
  setupApiRouteMocks,
} from '../../__tests__/test-utils'

// Setup base mocks (server-only, cookies)
setupApiRouteMocks()

// Create a shared mock client for all tests
const sharedMockClient = createMockSupabaseClient()

// Mock Supabase client module - use shared client
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => Promise.resolve(sharedMockClient),
  createAdminClient: () => Promise.resolve(sharedMockClient),
}))

// Now import the route after mocks are set up
import { POST } from '../route'

describe('POST /api/v2/auth/magic-link', () => {
  beforeEach(() => {
    resetAllMocks()
  })

  it('sends magic link email', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOtp.mockResolvedValue({
      data: {},
      error: null,
    })

    const req = createMockRequest({
      email: 'test@example.com',
    })

    const response = await POST(req)

    await expectApiResponse(response, {
      success: true,
      status: 200,
      data: {
        message: expect.stringContaining('magic link has been sent'),
        expiresInMinutes: 15,
      },
    })

    // Verify Supabase was called
    expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'test@example.com',
      })
    )
  })

  it('returns generic success to prevent email enumeration', async () => {
    const supabase = sharedMockClient
    // Even if email doesn't exist, return success
    supabase.auth.signInWithOtp.mockResolvedValue({
      data: {},
      error: {
        message: 'User not found',
        status: 400,
      },
    })

    const req = createMockRequest({
      email: 'nonexistent@example.com',
    })

    const response = await POST(req)

    // Should still return success
    await expectApiResponse(response, {
      success: true,
      status: 200,
    })
  })

  it('handles rate limiting', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOtp.mockResolvedValue({
      data: {},
      error: {
        message: 'rate limit exceeded',
        status: 429,
      },
    })

    const req = createMockRequest({
      email: 'test@example.com',
    })

    const response = await POST(req)

    // Rate limit should return error
    await expectApiResponse(response, {
      success: false,
      status: 429,
      code: 'TOO_MANY_ATTEMPTS',
    })
  })

  it('validates email format', async () => {
    const req = createMockRequest({
      email: 'invalid-email',
    })

    const response = await POST(req)

    await expectApiResponse(response, {
      success: false,
      status: 400,
      code: 'APP_VALIDATION_ERROR',
    })
  })

  it('normalizes email to lowercase', async () => {
    const supabase = sharedMockClient
    supabase.auth.signInWithOtp.mockResolvedValue({
      data: {},
      error: null,
    })

    const req = createMockRequest({
      email: 'Test@Example.COM',
    })

    await POST(req)

    // Verify email was normalized
    expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'test@example.com',
      })
    )
  })
})

