/**
 * Shared Test Utilities for API Route Tests
 *
 * Common utilities for testing all API routes in the v2 API.
 */

import { NextRequest } from 'next/server'
import { vi } from 'vitest'
import type { AuthenticatedUser } from '../_shared/auth'
import type { Result } from '@/domain/shared/types'

/**
 * Mock Next.js cookies() function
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
  const url = options?.url ?? 'http://localhost:3000/api/v2/test'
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
 */
export function mockRequireAuth(user?: AuthenticatedUser) {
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
    signOut: vi.fn().mockResolvedValue({ error: null }),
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
 * Setup all required mocks for API route tests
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

/**
 * Setup mediator mock
 */
export function setupMediatorMock(mockMediator?: ReturnType<typeof createMockMediator>) {
  const mediator = mockMediator ?? createMockMediator()
  
  vi.mock('@/application/mediator-instance', () => ({
    getMediator: vi.fn().mockResolvedValue(mediator),
  }))
  
  return mediator
}

/**
 * Setup auth mock
 */
export function setupAuthMock(user?: AuthenticatedUser) {
  const mockUser = user ?? createMockUser()
  
  vi.mock('../_shared/auth', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../_shared/auth')>()
    return {
      ...actual,
      requireAuth: vi.fn().mockResolvedValue(mockUser),
      requireRole: vi.fn().mockResolvedValue(mockUser),
      requireVerifiedEmail: vi.fn().mockResolvedValue(mockUser),
      optionalAuth: vi.fn().mockResolvedValue(mockUser),
    }
  })
  
  return mockUser
}

