/**
 * API Interface Layer
 *
 * Exports API types, query keys, client utilities, and hooks.
 * This is the main entry point for API-related functionality.
 */

// API Client
export {
  ApiClient,
  ApiError,
  apiClient,
  buildQueryString,
  joinPath,
  type RequestOptions,
} from './client'

// Types
export * from './types'

// Query Keys
export * from './query-keys'

// Hooks (existing hooks for backward compatibility)
export * from './hooks'
