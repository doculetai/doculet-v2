/**
 * Vitest Test Setup
 *
 * Global test setup that runs before each test file.
 * Configures:
 * - Testing Library matchers
 * - Global mocks (fetch, crypto, etc.)
 * - React Query test utilities
 * - Supabase client mocks
 * - Environment cleanup
 */

import { expect, vi, beforeAll, afterAll, afterEach } from 'vitest'
import * as matchers from '@testing-library/jest-dom/matchers'
import { cleanup } from '@testing-library/react'
import { NextRequest, NextResponse } from 'next/server'

// Extend Vitest's expect with Testing Library matchers
expect.extend(matchers)

// Make Next.js server components available globally for API route tests
vi.stubGlobal('NextRequest', NextRequest)
vi.stubGlobal('NextResponse', NextResponse)

// ============================================================================
// Global Mocks
// ============================================================================

/**
 * Mock crypto.randomUUID for consistent test IDs
 * The actual implementation uses Web Crypto API
 */
let uuidCounter = 0

beforeAll(() => {
  // Reset UUID counter for predictable IDs in tests
  uuidCounter = 0

  // Mock crypto.randomUUID with incrementing IDs that match UUID v4 pattern
  vi.stubGlobal('crypto', {
    ...globalThis.crypto,
    randomUUID: () => {
      uuidCounter++
      // Generate UUID v4 compliant format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
      // where y is one of [8, 9, a, b]
      const paddedCounter = String(uuidCounter).padStart(12, '0')
      return `a1b2c3d4-e5f6-4a7b-8c9d-${paddedCounter}`
    },
    getRandomValues: <T extends ArrayBufferView | null>(array: T): T => {
      if (array) {
        const view = new Uint8Array(
          array.buffer,
          array.byteOffset,
          array.byteLength
        )
        for (let i = 0; i < view.length; i++) {
          view[i] = Math.floor(Math.random() * 256)
        }
      }
      return array
    },
    subtle: globalThis.crypto?.subtle,
  })

  // Mock fetch globally
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
        text: () => Promise.resolve(''),
        blob: () => Promise.resolve(new Blob()),
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        headers: new Headers(),
      })
    )
  )

  // Mock console methods to reduce noise in tests (optional)
  // Uncomment to suppress console output during tests
  // vi.spyOn(console, 'log').mockImplementation(() => {})
  // vi.spyOn(console, 'warn').mockImplementation(() => {})
  // vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterAll(() => {
  vi.unstubAllGlobals()
})

afterEach(() => {
  // Clean up React Testing Library after each test
  cleanup()

  // Reset all mocks
  vi.clearAllMocks()

  // Reset UUID counter for next test file
  uuidCounter = 0
})

// ============================================================================
// Environment Variables for Tests
// ============================================================================

// Set test environment variables
vi.stubEnv('NODE_ENV', 'test')
vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost:54321')
vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key')
vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key')

// ============================================================================
// Supabase Client Mock
// ============================================================================

/**
 * Creates a mock Supabase client for testing
 * Use this in tests that need to mock Supabase operations
 */
export function createMockSupabaseClient() {
  const mockQueryBuilder = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    like: vi.fn().mockReturnThis(),
    ilike: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    contains: vi.fn().mockReturnThis(),
    containedBy: vi.fn().mockReturnThis(),
    range: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockReturnThis(),
    throwOnError: vi.fn().mockReturnThis(),
    then: vi.fn().mockResolvedValue({ data: null, error: null }),
  }

  const mockStorageClient = {
    from: vi.fn().mockReturnValue({
      upload: vi.fn().mockResolvedValue({ data: { path: 'test-path' }, error: null }),
      download: vi.fn().mockResolvedValue({ data: new Blob(), error: null }),
      getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: 'http://test.url' } }),
      remove: vi.fn().mockResolvedValue({ data: [], error: null }),
      list: vi.fn().mockResolvedValue({ data: [], error: null }),
      createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'http://signed.url' }, error: null }),
    }),
  }

  const mockAuthClient = {
    getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    signInWithPassword: vi.fn().mockResolvedValue({ data: { user: null, session: null }, error: null }),
    signInWithOAuth: vi.fn().mockResolvedValue({ data: { url: '', provider: '' }, error: null }),
    signInWithOtp: vi.fn().mockResolvedValue({ data: { user: null, session: null }, error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { user: null, session: null }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
    updateUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    }),
  }

  return {
    from: vi.fn().mockReturnValue(mockQueryBuilder),
    storage: mockStorageClient,
    auth: mockAuthClient,
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    // Helper to reset all mocks
    __reset: () => {
      vi.clearAllMocks()
    },
    // Helper to access internal mock builders
    __queryBuilder: mockQueryBuilder,
    __storage: mockStorageClient,
    __auth: mockAuthClient,
  }
}

// ============================================================================
// React Query Test Utilities
// ============================================================================

/**
 * Creates a mock QueryClient for testing
 * Configured with sensible defaults for tests
 */
export { createTestQueryClient, createTestQueryWrapper } from './test-utils'

// ============================================================================
// Date Mocking Utilities
// ============================================================================

/**
 * Mock the current date for time-sensitive tests
 */
export function mockDate(date: Date | string | number) {
  const mockNow = new Date(date).getTime()
  vi.useFakeTimers()
  vi.setSystemTime(mockNow)
  return {
    restore: () => vi.useRealTimers(),
    advance: (ms: number) => vi.advanceTimersByTime(ms),
  }
}

// ============================================================================
// Custom Matchers
// ============================================================================

// Extend expect with custom matchers for Result types
expect.extend({
  /**
   * Assert that a Result is Ok
   */
  toBeOk(received: { _tag: string; value?: unknown }) {
    const pass = received._tag === 'Ok'
    return {
      pass,
      message: () =>
        pass
          ? `expected Result not to be Ok, but got Ok(${JSON.stringify(received.value)})`
          : `expected Result to be Ok, but got Err`,
    }
  },

  /**
   * Assert that a Result is Err
   */
  toBeErr(received: { _tag: string; error?: unknown }) {
    const pass = received._tag === 'Err'
    return {
      pass,
      message: () =>
        pass
          ? `expected Result not to be Err`
          : `expected Result to be Err, but got Ok`,
    }
  },

  /**
   * Assert that a Result is Ok with a specific value
   */
  toBeOkWith(received: { _tag: string; value?: unknown }, expected: unknown) {
    const isOk = received._tag === 'Ok'
    const valueMatches = isOk && JSON.stringify(received.value) === JSON.stringify(expected)
    return {
      pass: valueMatches,
      message: () =>
        valueMatches
          ? `expected Result not to be Ok with ${JSON.stringify(expected)}`
          : `expected Result to be Ok with ${JSON.stringify(expected)}, but got ${
              isOk ? `Ok(${JSON.stringify(received.value)})` : 'Err'
            }`,
    }
  },

  /**
   * Assert that a Result is Err with a specific error code
   */
  toBeErrWithCode(received: { _tag: string; error?: { code?: string } }, expectedCode: string) {
    const isErr = received._tag === 'Err'
    const codeMatches = isErr && received.error?.code === expectedCode
    return {
      pass: codeMatches,
      message: () =>
        codeMatches
          ? `expected Result not to be Err with code ${expectedCode}`
          : `expected Result to be Err with code ${expectedCode}, but got ${
              isErr ? received.error?.code : 'Ok'
            }`,
    }
  },
})

// ============================================================================
// TypeScript Declaration Augmentation
// ============================================================================

// Extend Vitest's expect interface with custom matchers
declare module 'vitest' {
  interface Assertion<T> {
    toBeOk(): T
    toBeErr(): T
    toBeOkWith(expected: unknown): T
    toBeErrWithCode(code: string): T
  }

  interface AsymmetricMatchersContaining {
    toBeOk(): unknown
    toBeErr(): unknown
    toBeOkWith(expected: unknown): unknown
    toBeErrWithCode(code: string): unknown
  }
}
