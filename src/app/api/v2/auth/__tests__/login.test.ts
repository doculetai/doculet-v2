/**
 * Login API Route Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from '../login/route'
import { createServerClient } from '@supabase/ssr'

// Mock Supabase SSR
vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(),
}))

describe('POST /api/v2/auth/login', () => {
  const mockSupabase = {
    auth: {
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
    from: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createServerClient).mockReturnValue(mockSupabase as any)
  })

  it('should login successfully with valid credentials', async () => {
    const requestBody = {
      email: 'user@example.com',
      password: 'password123',
    }

    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      data: {
        user: {
          id: 'auth-123',
          email: 'user@example.com',
          email_confirmed_at: new Date().toISOString(),
          user_metadata: {},
        },
        session: {
          access_token: 'token',
          refresh_token: 'refresh',
          expires_at: Date.now() + 3600 * 1000,
          expires_in: 3600,
        },
      },
      error: null,
    })

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {
          id: 'user-123',
          role: 'student',
          first_name: 'John',
          last_name: 'Doe',
          onboarding: { completed: false },
        },
        error: null,
      }),
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/login', {
      method: 'POST',
      body: JSON.stringify(requestBody),
      headers: { 'content-type': 'application/json' },
    })

    const response = await POST(req)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.success).toBe(true)
    expect(json.data.user).toBeDefined()
    expect(json.data.session).toBeDefined()
  })

  it('should return 401 for invalid credentials', async () => {
    const requestBody = {
      email: 'user@example.com',
      password: 'wrongpassword',
    }

    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/login', {
      method: 'POST',
      body: JSON.stringify(requestBody),
      headers: { 'content-type': 'application/json' },
    })

    const response = await POST(req)
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.success).toBe(false)
    expect(json.errorCode).toBe('INVALID_CREDENTIALS')
  })

  it('should return 403 for unverified email', async () => {
    const requestBody = {
      email: 'user@example.com',
      password: 'password123',
    }

    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      data: {
        user: {
          id: 'auth-123',
          email: 'user@example.com',
          email_confirmed_at: null,
          user_metadata: {},
        },
        session: {
          access_token: 'token',
          refresh_token: 'refresh',
          expires_at: Date.now() + 3600 * 1000,
          expires_in: 3600,
        },
      },
      error: null,
    })

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' },
      }),
    })

    mockSupabase.auth.signOut.mockResolvedValue({ error: null })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/login', {
      method: 'POST',
      body: JSON.stringify(requestBody),
      headers: { 'content-type': 'application/json' },
    })

    const response = await POST(req)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.success).toBe(true)
    expect(json.data.requiresVerification).toBe(true)
  })

  it('should require TOTP when enabled', async () => {
    const requestBody = {
      email: 'user@example.com',
      password: 'password123',
    }

    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      data: {
        user: {
          id: 'auth-123',
          email: 'user@example.com',
          email_confirmed_at: new Date().toISOString(),
          user_metadata: { totp_enabled: true },
        },
        session: {
          access_token: 'token',
          refresh_token: 'refresh',
          expires_at: Date.now() + 3600 * 1000,
          expires_in: 3600,
        },
      },
      error: null,
    })

    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {
          id: 'user-123',
          role: 'student',
        },
        error: null,
      }),
    })

    const req = new NextRequest('http://localhost:3000/api/v2/auth/login', {
      method: 'POST',
      body: JSON.stringify(requestBody),
      headers: { 'content-type': 'application/json' },
    })

    const response = await POST(req)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.success).toBe(true)
    expect(json.data.requiresTOTP).toBe(true)
  })
})

