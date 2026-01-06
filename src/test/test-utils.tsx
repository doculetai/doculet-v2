/**
 * Testing Utilities for Doculet
 *
 * Provides:
 * - Custom render function with providers
 * - React Query test utilities
 * - Mock factories for domain objects
 * - Result type helpers
 * - Repository mock factories
 */

import React, { type ReactElement, type ReactNode } from 'react'
import { render, type RenderOptions, type RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { vi } from 'vitest'

// Domain imports for mock factories
import { Result, DomainError } from '@/domain/shared/types'

// ============================================================================
// React Query Test Utilities
// ============================================================================

/**
 * Create a QueryClient configured for testing
 * - No retries (fail fast)
 * - No caching (isolated tests)
 * - No background refetching
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: 0,
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        refetchOnReconnect: false,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

/**
 * Create a wrapper component with QueryClientProvider
 * Useful for testing hooks that use React Query
 */
export function createTestQueryWrapper(): React.FC<{ children: ReactNode }> {
  const testQueryClient = createTestQueryClient()

  return function TestQueryWrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={testQueryClient}>
        {children}
      </QueryClientProvider>
    )
  }
}

// ============================================================================
// Custom Render Function
// ============================================================================

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  /**
   * Custom QueryClient instance (creates new one if not provided)
   */
  queryClient?: QueryClient
  /**
   * Initial route for testing (if using router)
   */
  route?: string
  /**
   * Additional providers to wrap the component
   */
  additionalProviders?: React.FC<{ children: ReactNode }>[]
}

interface CustomRenderResult extends RenderResult {
  /**
   * User event instance for simulating user interactions
   */
  user: ReturnType<typeof userEvent.setup>
  /**
   * QueryClient instance used in the render
   */
  queryClient: QueryClient
}

/**
 * Custom render function that wraps components with all necessary providers
 *
 * @example
 * ```tsx
 * const { user, getByRole } = renderWithProviders(<Button>Click me</Button>)
 * await user.click(getByRole('button'))
 * ```
 */
export function renderWithProviders(
  ui: ReactElement,
  options: CustomRenderOptions = {}
): CustomRenderResult {
  const {
    queryClient = createTestQueryClient(),
    additionalProviders = [],
    ...renderOptions
  } = options

  // Build provider tree
  function AllProviders({ children }: { children: ReactNode }) {
    let wrappedChildren = children

    // Wrap with additional providers (inner to outer)
    for (const Provider of additionalProviders.reverse()) {
      wrappedChildren = <Provider>{wrappedChildren}</Provider>
    }

    return (
      <QueryClientProvider client={queryClient}>
        {wrappedChildren}
      </QueryClientProvider>
    )
  }

  const user = userEvent.setup()
  const renderResult = render(ui, { wrapper: AllProviders, ...renderOptions })

  return {
    ...renderResult,
    user,
    queryClient,
  }
}

// Re-export testing-library utilities
export * from '@testing-library/react'
export { userEvent }

// ============================================================================
// Result Type Test Helpers
// ============================================================================

/**
 * Assert that a Result is Ok and extract the value
 * Throws if Result is Err
 */
export function expectOk<T, E extends DomainError>(result: Result<T, E>): T {
  if (!Result.isOk(result)) {
    throw new Error(`Expected Ok but got Err: ${result.error.message} (${result.error.code})`)
  }
  return result.value
}

/**
 * Assert that a Result is Err and extract the error
 * Throws if Result is Ok
 */
export function expectErr<T, E extends DomainError>(result: Result<T, E>): E {
  if (!Result.isErr(result)) {
    throw new Error(`Expected Err but got Ok: ${JSON.stringify(result.value)}`)
  }
  return result.error
}

/**
 * Assert that a Result is Err with a specific error code
 */
export function expectErrCode<T, E extends DomainError>(
  result: Result<T, E>,
  expectedCode: string
): E {
  const error = expectErr(result)
  if (error.code !== expectedCode) {
    throw new Error(`Expected error code ${expectedCode} but got ${error.code}`)
  }
  return error
}

/**
 * Helper to assert async Result is Ok
 */
export async function expectAsyncOk<T, E extends DomainError>(
  promise: Promise<Result<T, E>>
): Promise<T> {
  const result = await promise
  return expectOk(result)
}

/**
 * Helper to assert async Result is Err
 */
export async function expectAsyncErr<T, E extends DomainError>(
  promise: Promise<Result<T, E>>
): Promise<E> {
  const result = await promise
  return expectErr(result)
}

// ============================================================================
// Mock Factories for Domain Objects
// ============================================================================

/**
 * Generate a valid test UUID
 */
export function generateTestId(prefix?: string): string {
  const uuid = crypto.randomUUID()
  return prefix ? `${prefix}-${uuid}` : uuid
}

/**
 * Generate a valid test email
 */
export function generateTestEmail(prefix?: string): string {
  const uniquePart = Math.random().toString(36).substring(7)
  return prefix ? `${prefix}-${uniquePart}@test.doculet.com` : `test-${uniquePart}@test.doculet.com`
}

/**
 * Factory for creating test User data
 */
export const UserFactory = {
  /**
   * Create minimal valid user props
   */
  createProps(overrides: Partial<{
    email: string
    role: 'student' | 'sponsor' | 'university' | 'admin'
    referralCode?: string
  }> = {}) {
    return {
      email: overrides.email ?? generateTestEmail(),
      role: overrides.role ?? 'student',
      referralCode: overrides.referralCode,
    }
  },

  /**
   * Create a user state for reconstitution tests
   */
  createState(overrides: Partial<{
    id: string
    email: string
    role: 'student' | 'sponsor' | 'university' | 'admin'
    status: 'pending' | 'onboarding' | 'active' | 'suspended' | 'deactivated' | 'deleted'
  }> = {}) {
    const now = new Date()
    return {
      id: overrides.id ?? generateTestId(),
      version: 1,
      createdAt: now,
      updatedAt: now,
      email: overrides.email ?? generateTestEmail(),
      role: overrides.role ?? 'student',
      status: overrides.status ?? 'pending',
      profile: {},
      preferences: {
        emailNotifications: true,
        smsNotifications: false,
        marketingEmails: true,
        twoFactorEnabled: false,
      },
      onboarding: {
        emailVerified: false,
        profileCompleted: false,
        phoneVerified: false,
        identityVerified: false,
        roleSpecificCompleted: false,
      },
    }
  },
}

/**
 * Factory for creating test Document data
 */
export const DocumentFactory = {
  /**
   * Create minimal valid document props
   */
  createProps(overrides: Partial<{
    userId: string
    documentType: string
    fileName: string
    fileSizeBytes: number
    mimeType: string
    storageKey: string
    fileHash: string
  }> = {}) {
    return {
      userId: overrides.userId ?? generateTestId(),
      documentType: overrides.documentType ?? 'bank_statement',
      fileName: overrides.fileName ?? 'test-document.pdf',
      fileSizeBytes: overrides.fileSizeBytes ?? 1024 * 100, // 100KB
      mimeType: overrides.mimeType ?? 'application/pdf',
      storageKey: overrides.storageKey ?? `documents/${generateTestId()}/test.pdf`,
      fileHash: overrides.fileHash ?? `sha256:${generateTestId()}`,
    }
  },
}

/**
 * Factory for creating test Verification data
 */
export const VerificationFactory = {
  /**
   * Create verification props
   */
  createProps(overrides: Partial<{
    documentId: string
    verificationType: string
    requestedBy: string
  }> = {}) {
    return {
      documentId: overrides.documentId ?? generateTestId(),
      verificationType: overrides.verificationType ?? 'ai',
      requestedBy: overrides.requestedBy ?? generateTestId(),
    }
  },
}

// ============================================================================
// Repository Mock Factory
// ============================================================================

/**
 * Creates a type-safe mock repository
 * All methods return vi.fn() that can be configured per test
 *
 * @example
 * ```ts
 * const mockRepo = createMockRepository<IUserRepository>([
 *   'findById',
 *   'findByEmail',
 *   'save',
 *   'update',
 *   'delete',
 * ])
 *
 * mockRepo.findByEmail.mockResolvedValue(Result.ok(user))
 * ```
 */
export function createMockRepository<T extends object>(
  methods: (keyof T)[]
): { [K in keyof T]: ReturnType<typeof vi.fn> } {
  const mock = {} as { [K in keyof T]: ReturnType<typeof vi.fn> }

  for (const method of methods) {
    mock[method] = vi.fn()
  }

  return mock
}

/**
 * Pre-configured mock for IUserRepository
 */
export function createMockUserRepository() {
  return createMockRepository<{
    findById: unknown
    findByEmail: unknown
    findByAuthId: unknown
    findMany: unknown
    findByRole: unknown
    existsByEmail: unknown
    exists: unknown
    save: unknown
    update: unknown
    delete: unknown
    hardDelete: unknown
    countByRole: unknown
    countByStatus: unknown
    getStats: unknown
    findPendingDeletion: unknown
  }>([
    'findById',
    'findByEmail',
    'findByAuthId',
    'findMany',
    'findByRole',
    'existsByEmail',
    'exists',
    'save',
    'update',
    'delete',
    'hardDelete',
    'countByRole',
    'countByStatus',
    'getStats',
    'findPendingDeletion',
  ])
}

/**
 * Pre-configured mock for IDocumentRepository
 */
export function createMockDocumentRepository() {
  return createMockRepository<{
    findById: unknown
    findByUserId: unknown
    findByHash: unknown
    findMany: unknown
    save: unknown
    update: unknown
    delete: unknown
    exists: unknown
    countByStatus: unknown
    countByType: unknown
    getStats: unknown
  }>([
    'findById',
    'findByUserId',
    'findByHash',
    'findMany',
    'save',
    'update',
    'delete',
    'exists',
    'countByStatus',
    'countByType',
    'getStats',
  ])
}

/**
 * Pre-configured mock for IVerificationRepository
 */
export function createMockVerificationRepository() {
  return createMockRepository<{
    findById: unknown
    findByDocumentId: unknown
    findMany: unknown
    save: unknown
    update: unknown
    delete: unknown
    exists: unknown
    countByStatus: unknown
    getStats: unknown
  }>([
    'findById',
    'findByDocumentId',
    'findMany',
    'save',
    'update',
    'delete',
    'exists',
    'countByStatus',
    'getStats',
  ])
}

// ============================================================================
// Command/Query Test Helpers
// ============================================================================

/**
 * Helper to test command handlers
 *
 * @example
 * ```ts
 * const { handler, repository } = setupCommandHandler(
 *   CreateUserHandler,
 *   createMockUserRepository()
 * )
 *
 * repository.existsByEmail.mockResolvedValue(false)
 * const result = await handler.execute(command)
 * ```
 */
export function setupCommandHandler<
  THandler extends new (repo: TRepo) => { execute: (cmd: unknown) => Promise<Result<unknown, DomainError>> },
  TRepo extends object
>(
  HandlerClass: THandler,
  mockRepository: TRepo
): {
  handler: InstanceType<THandler>
  repository: TRepo
} {
  const handler = new HandlerClass(mockRepository) as InstanceType<THandler>
  return { handler, repository: mockRepository }
}

// ============================================================================
// Async Test Helpers
// ============================================================================

/**
 * Wait for a condition to be true
 */
export async function waitFor(
  condition: () => boolean | Promise<boolean>,
  options: { timeout?: number; interval?: number } = {}
): Promise<void> {
  const { timeout = 5000, interval = 50 } = options
  const startTime = Date.now()

  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, interval))
  }

  throw new Error(`waitFor timed out after ${timeout}ms`)
}

/**
 * Flush all pending promises
 */
export async function flushPromises(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

// ============================================================================
// Snapshot Helpers
// ============================================================================

/**
 * Normalize dates in an object for snapshot testing
 * Replaces Date objects with a consistent placeholder
 */
export function normalizeDates<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj
  }

  if (obj instanceof Date) {
    return '[DATE]' as unknown as T
  }

  if (Array.isArray(obj)) {
    return obj.map(normalizeDates) as unknown as T
  }

  if (typeof obj === 'object') {
    const normalized: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj)) {
      normalized[key] = normalizeDates(value)
    }
    return normalized as T
  }

  return obj
}

/**
 * Normalize UUIDs in an object for snapshot testing
 */
export function normalizeIds<T>(obj: T): T {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

  if (obj === null || obj === undefined) {
    return obj
  }

  if (typeof obj === 'string' && uuidRegex.test(obj)) {
    return '[UUID]' as unknown as T
  }

  if (Array.isArray(obj)) {
    return obj.map(normalizeIds) as unknown as T
  }

  if (typeof obj === 'object') {
    const normalized: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj)) {
      normalized[key] = normalizeIds(value)
    }
    return normalized as T
  }

  return obj
}

/**
 * Normalize both dates and IDs for snapshot testing
 */
export function normalizeForSnapshot<T>(obj: T): T {
  return normalizeIds(normalizeDates(obj))
}
