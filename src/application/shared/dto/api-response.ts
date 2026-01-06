/**
 * API Response DTOs
 *
 * Standardized response wrappers for consistent API boundaries.
 */

import type { PaginatedDto } from '../mappers'

/**
 * API Error structure for error responses
 */
export interface ApiError {
  code: string
  message: string
  field?: string
  details?: Record<string, unknown>
}

/**
 * Response metadata for additional context
 */
export interface ResponseMeta {
  /** Request identifier for tracing */
  requestId?: string
  /** Response timestamp */
  timestamp: string
  /** API version */
  version?: string
  /** Rate limit information */
  rateLimit?: {
    limit: number
    remaining: number
    resetAt: string
  }
  /** Deprecation warning */
  deprecation?: {
    message: string
    sunsetDate: string
    alternativeEndpoint?: string
  }
}

/**
 * Standard API response wrapper
 *
 * @typeParam T - The data type being returned
 *
 * @example Success response:
 * ```typescript
 * const response: ApiResponse<UserDTO> = {
 *   success: true,
 *   data: { id: '123', email: 'user@example.com' },
 *   meta: { timestamp: '2024-01-01T00:00:00Z' }
 * }
 * ```
 *
 * @example Error response:
 * ```typescript
 * const response: ApiResponse = {
 *   success: false,
 *   error: {
 *     code: 'NOT_FOUND',
 *     message: 'User not found'
 *   },
 *   meta: { timestamp: '2024-01-01T00:00:00Z' }
 * }
 * ```
 */
export interface ApiResponse<T = unknown> {
  /** Whether the request was successful */
  success: boolean
  /** Response data (present on success) */
  data?: T
  /** Error information (present on failure) */
  error?: ApiError
  /** Optional message for additional context */
  message?: string
  /** Response metadata */
  meta?: ResponseMeta
}

/**
 * Paginated API response wrapper
 *
 * @typeParam T - The item type in the paginated list
 */
export interface PaginatedApiResponse<T> extends ApiResponse<PaginatedDto<T>> {
  data?: PaginatedDto<T>
}

/**
 * Create a success response
 */
export function createSuccessResponse<T>(
  data: T,
  options?: {
    message?: string
    meta?: Partial<ResponseMeta>
  }
): ApiResponse<T> {
  return {
    success: true,
    data,
    message: options?.message,
    meta: {
      timestamp: new Date().toISOString(),
      ...options?.meta,
    },
  }
}

/**
 * Create an error response
 */
export function createErrorResponse(
  error: ApiError,
  options?: {
    meta?: Partial<ResponseMeta>
  }
): ApiResponse<never> {
  return {
    success: false,
    error,
    meta: {
      timestamp: new Date().toISOString(),
      ...options?.meta,
    },
  }
}

/**
 * Create a paginated success response
 */
export function createPaginatedResponse<T>(
  data: PaginatedDto<T>,
  options?: {
    message?: string
    meta?: Partial<ResponseMeta>
  }
): PaginatedApiResponse<T> {
  return {
    success: true,
    data,
    message: options?.message,
    meta: {
      timestamp: new Date().toISOString(),
      ...options?.meta,
    },
  }
}

/**
 * Common error codes for API responses
 */
export const ApiErrorCodes = {
  // Client errors
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',

  // Server errors
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  TIMEOUT: 'TIMEOUT',
} as const

export type ApiErrorCode = (typeof ApiErrorCodes)[keyof typeof ApiErrorCodes]

/**
 * Helper to create common error responses
 */
export const ApiErrors = {
  badRequest: (message: string, field?: string): ApiError => ({
    code: ApiErrorCodes.BAD_REQUEST,
    message,
    field,
  }),

  unauthorized: (message = 'Authentication required'): ApiError => ({
    code: ApiErrorCodes.UNAUTHORIZED,
    message,
  }),

  forbidden: (message = 'Access denied'): ApiError => ({
    code: ApiErrorCodes.FORBIDDEN,
    message,
  }),

  notFound: (resource = 'Resource'): ApiError => ({
    code: ApiErrorCodes.NOT_FOUND,
    message: `${resource} not found`,
  }),

  conflict: (message: string, details?: Record<string, unknown>): ApiError => ({
    code: ApiErrorCodes.CONFLICT,
    message,
    details,
  }),

  validation: (message: string, field?: string, details?: Record<string, unknown>): ApiError => ({
    code: ApiErrorCodes.VALIDATION_ERROR,
    message,
    field,
    details,
  }),

  rateLimited: (retryAfter?: number): ApiError => ({
    code: ApiErrorCodes.RATE_LIMITED,
    message: 'Too many requests',
    details: retryAfter ? { retryAfter } : undefined,
  }),

  internal: (message = 'An unexpected error occurred'): ApiError => ({
    code: ApiErrorCodes.INTERNAL_ERROR,
    message,
  }),

  serviceUnavailable: (message = 'Service temporarily unavailable'): ApiError => ({
    code: ApiErrorCodes.SERVICE_UNAVAILABLE,
    message,
  }),
}
