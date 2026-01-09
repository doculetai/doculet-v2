/**
 * Shared Test Helpers
 *
 * Common utilities used across all test types (unit, integration, E2E).
 */

import { Result } from '@/domain/shared/types'
import type { DomainError } from '@/domain/shared/types'

/**
 * Wait for a promise to resolve or reject
 */
export async function waitForPromise<T>(
  promise: Promise<T>,
  timeout: number = 5000
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Promise timed out after ${timeout}ms`)), timeout)
    ),
  ])
}

/**
 * Retry a function until it succeeds or max attempts reached
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: { maxAttempts?: number; delay?: number } = {}
): Promise<T> {
  const { maxAttempts = 3, delay = 1000 } = options
  let lastError: Error | null = null

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, delay))
      }
    }
  }

  throw lastError ?? new Error('Retry failed')
}

/**
 * Create a delay
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Assert Result is Ok and return value
 */
export function assertOk<T, E extends DomainError>(result: Result<T, E>): T {
  if (!Result.isOk(result)) {
    throw new Error(
      `Expected Ok but got Err: ${result.error.message} (${result.error.code})`
    )
  }
  return result.value
}

/**
 * Assert Result is Err and return error
 */
export function assertErr<T, E extends DomainError>(result: Result<T, E>): E {
  if (!Result.isOk(result)) {
    return result.error
  }
  throw new Error(`Expected Err but got Ok: ${JSON.stringify(result.value)}`)
}

/**
 * Create a mock date that can be advanced
 */
export function createMockDate(initialDate: Date | string | number = new Date()) {
  const date = new Date(initialDate)
  let currentTime = date.getTime()

  return {
    /**
     * Get current mock time
     */
    now: () => new Date(currentTime),

    /**
     * Advance time by milliseconds
     */
    advance: (ms: number) => {
      currentTime += ms
    },

    /**
     * Set time to specific date
     */
    set: (newDate: Date | string | number) => {
      currentTime = new Date(newDate).getTime()
    },

    /**
     * Reset to initial date
     */
    reset: () => {
      currentTime = date.getTime()
    },
  }
}

/**
 * Generate test data with sequential IDs
 */
export function createIdGenerator(prefix: string = 'test') {
  let counter = 0
  return () => `${prefix}-${++counter}`
}

/**
 * Create a test file buffer
 */
export function createTestFileBuffer(
  size: number = 1024,
  _mimeType: string = 'application/pdf'
): Buffer {
  const buffer = Buffer.alloc(size)
  buffer.fill(0)
  return buffer
}

/**
 * Create a test file blob
 */
export function createTestFileBlob(
  size: number = 1024,
  mimeType: string = 'application/pdf'
): Blob {
  const buffer = createTestFileBuffer(size, mimeType)
  return new Blob([buffer], { type: mimeType })
}

/**
 * Create a test FormData with file
 */
export function createTestFormData(
  fileName: string = 'test.pdf',
  fileSize: number = 1024,
  mimeType: string = 'application/pdf'
): FormData {
  const formData = new FormData()
  const blob = createTestFileBlob(fileSize, mimeType)
  formData.append('file', blob, fileName)
  return formData
}

/**
 * Deep clone an object (for test isolation)
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime()) as unknown as T
  }

  if (obj instanceof Array) {
    return obj.map(deepClone) as unknown as T
  }

  if (typeof obj === 'object') {
    const cloned = {} as Record<string, unknown>
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cloned[key] = deepClone(obj[key as keyof T])
      }
    }
    return cloned as T
  }

  return obj
}

/**
 * Create a mock function that tracks calls
 */
export function createTrackedMock<T extends (...args: unknown[]) => unknown>(
  fn?: T
): T & { calls: unknown[][]; reset: () => void } {
  const calls: unknown[][] = []
  const mockFn = ((...args: unknown[]) => {
    calls.push([...args])
    return fn ? fn(...args) : undefined
  }) as T & { calls: unknown[][]; reset: () => void }

  mockFn.calls = calls
  mockFn.reset = () => {
    calls.length = 0
  }

  return mockFn
}

/**
 * Assert two dates are approximately equal (within tolerance)
 */
export function expectDateApprox(
  actual: Date | string | number,
  expected: Date | string | number,
  toleranceMs: number = 1000
): void {
  const actualTime = new Date(actual).getTime()
  const expectedTime = new Date(expected).getTime()
  const diff = Math.abs(actualTime - expectedTime)

  if (diff > toleranceMs) {
    throw new Error(
      `Dates are not approximately equal. Expected: ${new Date(expected).toISOString()}, Actual: ${new Date(actual).toISOString()}, Diff: ${diff}ms`
    )
  }
}

/**
 * Create a test environment variable setter
 */
export function createTestEnv(_env: Record<string, string>) {
  const originalEnv = { ...process.env }

  return {
    /**
     * Set environment variables
     */
    set: (key: string, value: string) => {
      process.env[key] = value
    },

    /**
     * Get environment variable
     */
    get: (key: string) => process.env[key],

    /**
     * Restore original environment
     */
    restore: () => {
      process.env = { ...originalEnv }
    },
  }
}

