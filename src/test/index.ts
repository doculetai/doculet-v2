/**
 * Test Utilities Index
 *
 * Re-exports all test utilities for convenient imports:
 *
 * @example
 * ```ts
 * import {
 *   renderWithProviders,
 *   expectOk,
 *   expectErr,
 *   UserFactory,
 *   createMockUserRepository,
 * } from '@/test'
 * ```
 */

// Test utilities and render functions
export {
  // React testing
  renderWithProviders,
  createTestQueryClient,
  createTestQueryWrapper,

  // Result helpers
  expectOk,
  expectErr,
  expectErrCode,
  expectAsyncOk,
  expectAsyncErr,

  // Mock factories
  generateTestId,
  generateTestEmail,
  UserFactory,
  DocumentFactory,
  VerificationFactory,

  // Repository mocks
  createMockRepository,
  createMockUserRepository,
  createMockDocumentRepository,
  createMockVerificationRepository,

  // Command/Query helpers
  setupCommandHandler,

  // Async helpers
  waitFor,
  flushPromises,

  // Snapshot helpers
  normalizeDates,
  normalizeIds,
  normalizeForSnapshot,

  // Re-exports from testing-library
  screen,
  within,
  fireEvent,
  waitFor as waitForDom,
  act,
  userEvent,
} from './test-utils'

// Setup utilities (for custom setup files)
export { createMockSupabaseClient, mockDate } from './setup'
