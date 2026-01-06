/**
 * API Response Types
 *
 * Standardized response format for all API endpoints.
 * Ensures consistent error handling across the application.
 */

import type { ErrorCode } from '@/domain/shared/errors'
import type { PaginatedResult } from '@/domain/shared/types'

/**
 * Successful API response
 */
export interface ApiSuccess<T> {
  success: true
  data: T
  message?: string
  meta?: ResponseMeta
}

/**
 * Error API response
 */
export interface ApiError {
  success: false
  error: {
    code: ErrorCode
    message: string
    details?: Record<string, unknown>
    field?: string
  }
}

/**
 * Union type for API responses
 */
export type ApiResponse<T> = ApiSuccess<T> | ApiError

/**
 * Response metadata
 */
export interface ResponseMeta {
  timestamp: string
  requestId?: string
  duration?: number
}

/**
 * Paginated API response
 */
export interface ApiPaginatedResponse<T> extends ApiSuccess<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

/**
 * Helper functions for creating API responses
 */
export const ApiResponse = {
  /**
   * Create a success response
   */
  success<T>(data: T, message?: string, meta?: ResponseMeta): ApiSuccess<T> {
    return {
      success: true,
      data,
      ...(message && { message }),
      ...(meta && { meta }),
    }
  },

  /**
   * Create an error response
   */
  error(
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>,
    field?: string
  ): ApiError {
    return {
      success: false,
      error: {
        code,
        message,
        ...(details && { details }),
        ...(field && { field }),
      },
    }
  },

  /**
   * Create a paginated response
   */
  paginated<T>(result: PaginatedResult<T>, message?: string): ApiPaginatedResponse<T> {
    return {
      success: true,
      data: result.data,
      pagination: result.pagination,
      ...(message && { message }),
    }
  },

  /**
   * Type guard for success response
   */
  isSuccess<T>(response: ApiResponse<T>): response is ApiSuccess<T> {
    return response.success === true
  },

  /**
   * Type guard for error response
   */
  isError<T>(response: ApiResponse<T>): response is ApiError {
    return response.success === false
  },

  /**
   * Convert NextResponse to JSON response helper
   */
  json<T>(response: ApiResponse<T>, status = 200): Response {
    return new Response(JSON.stringify(response), {
      status: response.success ? status : getStatusFromError(response.error.code),
      headers: {
        'Content-Type': 'application/json',
      },
    })
  },
}

/**
 * Map error codes to HTTP status codes
 */
function getStatusFromError(code: ErrorCode): number {
  const statusMap: Record<string, number> = {
    VALIDATION_ERROR: 400,
    INVALID_INPUT: 400,
    MISSING_REQUIRED_FIELD: 400,
    INVALID_FORMAT: 400,
    INVALID_EMAIL: 400,
    INVALID_PHONE: 400,
    INVALID_AMOUNT: 400,

    UNAUTHORIZED: 401,
    INVALID_CREDENTIALS: 401,
    SESSION_EXPIRED: 401,

    FORBIDDEN: 403,

    NOT_FOUND: 404,

    ALREADY_EXISTS: 409,
    CONFLICT: 409,

    LIMIT_EXCEEDED: 429,

    INTERNAL_ERROR: 500,
    DATABASE_ERROR: 500,
    EXTERNAL_SERVICE_ERROR: 502,
    BANKING_API_ERROR: 502,
    IDENTITY_API_ERROR: 502,
    PAYMENT_API_ERROR: 502,
    EMAIL_SERVICE_ERROR: 502,
    NETWORK_ERROR: 503,
    TIMEOUT: 504,
  }

  return statusMap[code] ?? 500
}

/**
 * Request context passed to API handlers
 */
export interface RequestContext {
  userId?: string
  role?: string
  requestId: string
  timestamp: Date
}

/**
 * API route handler type
 */
export type ApiHandler<_TBody = unknown, TResponse = unknown> = (
  request: Request,
  context: RequestContext
) => Promise<ApiResponse<TResponse>>
