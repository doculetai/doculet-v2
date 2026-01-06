/**
 * Test Utilities for API Route Tests
 *
 * Shared utilities for testing Next.js API routes in the auth module.
 */

import { NextRequest } from 'next/server'
import { vi } from 'vitest'
import type { AuthenticatedUser } from '../../_shared/auth'
import type { Result } from '@/domain/shared/types'

/**
 * Mock Next.js cookies() function
 * This must be called before any route imports that use createClient
 */
export function mockNextCookies() {
  const mockCookies = {
    getAll: vi.fn().mockReturnValue([]),
    get: vi.fn().mockReturnValue(undefined),
    set: vi.fn(),
    delete: vi.fn(),
    has: vi.fn().mockReturnValue(false),
  }

  vi.mock('next/headers', async () => {
    const actual = await vi.importActual('next/headers')
    return {
      ...actual,
      cookies: vi.fn().mockResolvedValue(mockCookies),
    }
  })

  return mockCookies
}

/**
 * Create a mock NextRequest for testing
 */
export function createMockRequest(
  body?: unknown,
  options?: {
    method?: string
    headers?: Record<string, string>
    url?: string
    searchParams?: Record<string, string>
  }
): NextRequest {
  const method = options?.method ?? 'POST'
  const url = options?.url ?? 'http://localhost:3000/api/v2/auth/test'
  const searchParams = options?.searchParams ?? {}

  // Build URL with search params
  const urlObj = new URL(url)
  Object.entries(searchParams).forEach(([key, value]) => {
    urlObj.searchParams.set(key, value)
  })

  const headers = new Headers()
  Object.entries(options?.headers ?? {}).forEach(([key, value]) => {
    headers.set(key, value)
  })

  // Create a mock request
  const request = new NextRequest(urlObj, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  return request
}

/**
 * Create a mock authenticated user
 */
export function createMockUser(overrides?: Partial<AuthenticatedUser>): AuthenticatedUser {
  return {
    id: 'user-123',
    email: 'test@example.com',
    role: 'student',
    authId: 'auth-123',
    emailVerified: true,
    ...overrides,
  }
}

/**
 * Mock requireAuth to return a user
 * Note: vi.mock() is hoisted, so we can't use variables in the factory
 * Tests should set up the mock directly or use vi.mocked() to override
 */
export function mockRequireAuth(user?: AuthenticatedUser) {
  // Just return the user - the mock should be set up in test files
  return user ?? createMockUser()
}

/**
 * Mock Supabase client
 */
export function createMockSupabaseClient() {
  const mockSession = {
    access_token: 'mock-access-token',
    refresh_token: 'mock-refresh-token',
    expires_at: Date.now() + 3600 * 1000,
    expires_in: 3600,
    user: {
      id: 'auth-user-123',
      email: 'test@example.com',
      email_confirmed_at: new Date().toISOString(),
      user_metadata: {},
    },
  }

  const mockAuth = {
    getSession: vi.fn().mockResolvedValue({
      data: { session: mockSession },
      error: null,
    }),
    getUser: vi.fn().mockResolvedValue({
      data: { user: mockSession.user },
      error: null,
    }),
    signInWithPassword: vi.fn().mockResolvedValue({
      data: { user: mockSession.user, session: mockSession },
      error: null,
    }),
    signInWithOAuth: vi.fn().mockResolvedValue({
      data: { url: 'https://accounts.google.com/oauth', provider: 'google' },
      error: null,
    }),
    signInWithOtp: vi.fn().mockResolvedValue({
      data: {},
      error: null,
    }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    exchangeCodeForSession: vi.fn().mockResolvedValue({
      data: { session: mockSession },
      error: null,
    }),
  }

  const mockFrom = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
    then: vi.fn().mockResolvedValue({ data: [], error: null }),
  })

  return {
    auth: mockAuth,
    from: mockFrom,
    __reset: () => {
      vi.clearAllMocks()
    },
  }
}

/**
 * Mock mediator
 */
export function createMockMediator() {
  const mockSend = vi.fn()
  const mockQuery = vi.fn()

  return {
    send: mockSend,
    query: mockQuery,
    __reset: () => {
      mockSend.mockClear()
      mockQuery.mockClear()
    },
  }
}

/**
 * Get or create a mock mediator for use in tests
 * Note: This does NOT set up the module mock - that must be done separately
 * Use this to get a mediator instance for configuring mocks in tests
 */
export function mockGetMediator(mediator?: ReturnType<typeof createMockMediator>) {
  return mediator ?? createMockMediator()
}

/**
 * Get or create a mock Supabase client for use in tests
 * Note: This does NOT set up the module mock - that must be done separately
 * Use this to get a client instance for configuring mocks in tests
 */
export function mockCreateClient(supabaseClient?: ReturnType<typeof createMockSupabaseClient>) {
  return supabaseClient ?? createMockSupabaseClient()
}

/**
 * Assert API response format
 */
export async function expectApiResponse<T>(
  response: Response,
  expected: {
    success: boolean
    status?: number
    data?: T
    error?: string
    code?: string
  }
) {
  expect(response.status).toBe(expected.status ?? (expected.success ? 200 : 400))
  
  const json = await response.json()
  expect(json.success).toBe(expected.success)

  if (expected.success && expected.data) {
    expect(json.data).toMatchObject(expected.data)
  }

  if (!expected.success) {
    if (expected.error) {
      expect(json.error).toContain(expected.error)
    }
    if (expected.code) {
      expect(json.code).toBe(expected.code)
    }
  }

  return json
}

/**
 * Create a Result.Ok for testing
 */
export function createOkResult<T>(value: T): Result<T, never> {
  return { _tag: 'Ok', value } as Result<T, never>
}

/**
 * Create a Result.Err for testing
 */
export function createErrResult<E>(error: E): Result<never, E> {
  return { _tag: 'Err', error } as Result<never, E>
}

/**
 * Reset all mocks
 */
export function resetAllMocks() {
  vi.clearAllMocks()
  vi.restoreAllMocks()
}

/**
 * Setup all required mocks for API route tests
 * Call this at the top of test files before importing routes
 * Note: vi.mock() is hoisted, so factory functions can't use variables
 * This function just calls the mocks - the actual mock definitions should be in test files
 */
export function setupApiRouteMocks() {
  // Mock server-only to prevent import errors in tests
  vi.mock('server-only', () => ({}))
  
  // Mock next/headers cookies
  vi.mock('next/headers', () => ({
    cookies: () => Promise.resolve({
      getAll: () => [],
      get: () => undefined,
      set: () => {},
      delete: () => {},
      has: () => false,
    }),
  }))
}

