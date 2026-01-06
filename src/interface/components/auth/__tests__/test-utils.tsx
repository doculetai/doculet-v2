/**
 * Test Utilities for Auth Components
 *
 * Shared test utilities and providers for auth component tests.
 */

import { render, type RenderOptions } from '@testing-library/react'
import { type ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { vi } from 'vitest'

/**
 * Create a test query client with default options
 */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0, // Disable garbage collection for tests
      },
      mutations: {
        retry: false,
      },
    },
  })
}

/**
 * Render component with providers
 *
 * Wraps components with necessary providers (React Query, etc.)
 * for testing.
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  const queryClient = createTestQueryClient()

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    )
  }

  return render(ui, { wrapper: Wrapper, ...options })
}

/**
 * Mock fetch response
 *
 * Mocks the global fetch function to return a successful response.
 */
export function mockFetchResponse(data: unknown, ok = true, status = 200) {
  global.fetch = vi.fn().mockResolvedValue({
    ok,
    status,
    json: vi.fn().mockResolvedValue(data),
    headers: new Headers(),
    redirected: false,
    statusText: ok ? 'OK' : 'Error',
    type: 'default',
    url: '',
  } as Response)
}

/**
 * Mock fetch error
 *
 * Mocks the global fetch function to throw an error.
 */
export function mockFetchError(error: string) {
  global.fetch = vi.fn().mockRejectedValue(new Error(error))
}

/**
 * Mock fetch with custom response
 *
 * Allows more control over the mocked response.
 */
export function mockFetchCustom(
  response: Partial<Response> | ((url: string, init?: RequestInit) => Response)
) {
  if (typeof response === 'function') {
    global.fetch = vi.fn().mockImplementation(response)
  } else {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({}),
      headers: new Headers(),
      ...response,
    } as Response)
  }
}

/**
 * Reset all mocks
 *
 * Clears all fetch mocks and resets the mock implementation.
 */
export function resetMocks() {
  vi.clearAllMocks()
  if (global.fetch) {
    vi.mocked(global.fetch).mockClear()
  }
}

