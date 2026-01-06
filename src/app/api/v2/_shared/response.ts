/**
 * API Response Utilities
 *
 * Standardized response helpers that map application errors to HTTP responses.
 * Ensures consistent API response format across all endpoints.
 */

import { NextResponse } from 'next/server'
import {
  ApplicationError,
  AppErrorCodes,
  AppValidationError,
  ConflictError,
  ExternalServiceError,
  RateLimitError,
} from '@/application/shared/errors/application-errors'
import { UnauthorizedError, ForbiddenError } from './auth'

/**
 * Standard API response format
 */
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  code?: string
  message?: string
  details?: Record<string, unknown>
}

/**
 * Create a success response
 *
 * @param data - Response data
 * @param status - HTTP status code (default: 200)
 * @returns NextResponse with success format
 *
 * @example
 * ```typescript
 * return successResponse({ id: '123', name: 'Document' })
 * return successResponse({ id: '123' }, 201) // Created
 * ```
 */
export function successResponse<T>(data: T, status: number = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  )
}

/**
 * Create a success response with message
 */
export function successWithMessage<T>(
  data: T,
  message: string,
  status: number = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      message,
    },
    { status }
  )
}

/**
 * Create an error response
 */
export function errorResponse(
  error: string,
  code: string,
  status: number,
  details?: Record<string, unknown>
): NextResponse<ApiResponse> {
  return NextResponse.json(
    {
      success: false,
      error,
      code,
      details,
    },
    { status }
  )
}

/**
 * Map application error codes to HTTP status codes
 */
function getStatusCodeForError(error: ApplicationError): number {
  switch (error.code) {
    case AppErrorCodes.APP_VALIDATION_ERROR:
      return 400
    case AppErrorCodes.APP_UNAUTHORIZED:
      return 401
    case AppErrorCodes.TOKEN_EXPIRED:
    case AppErrorCodes.TOKEN_INVALID:
      return 401
    case AppErrorCodes.HANDLER_NOT_FOUND:
    case AppErrorCodes.NOT_FOUND:
      return 404
    case AppErrorCodes.CONFLICT:
      return 409
    case AppErrorCodes.RATE_LIMITED:
      return 429
    case AppErrorCodes.EXTERNAL_SERVICE_ERROR:
    case AppErrorCodes.SERVICE_UNAVAILABLE:
      return 502
    case AppErrorCodes.SERVICE_TIMEOUT:
      return 504
    default:
      return 500
  }
}

/**
 * Handle any error and convert to appropriate HTTP response
 *
 * @param error - The error to handle
 * @returns NextResponse with appropriate status and error format
 *
 * @example
 * ```typescript
 * try {
 *   const result = await someOperation()
 *   if (Result.isErr(result)) {
 *     return handleError(result.error)
 *   }
 *   return successResponse(result.value)
 * } catch (error) {
 *   return handleError(error)
 * }
 * ```
 */
export function handleError(error: unknown): NextResponse<ApiResponse> {
  // Auth errors
  if (error instanceof UnauthorizedError) {
    return errorResponse(error.message, error.code, error.statusCode)
  }

  if (error instanceof ForbiddenError) {
    return errorResponse(error.message, error.code, error.statusCode, {
      requiredRole: error.requiredRole,
    })
  }

  // Validation errors with details
  if (error instanceof AppValidationError) {
    return errorResponse(error.message, error.code, 400, {
      field: error.field,
      details: error.details,
    })
  }

  // Conflict errors
  if (error instanceof ConflictError) {
    return errorResponse(error.message, error.code, 409, {
      conflictType: error.conflictType,
    })
  }

  // External service errors
  if (error instanceof ExternalServiceError) {
    return errorResponse(error.message, error.code, 502, {
      service: error.serviceName,
      statusCode: error.statusCode,
    })
  }

  // Rate limit errors
  if (error instanceof RateLimitError) {
    const response = errorResponse(error.message, error.code, 429, {
      retryAfter: error.retryAfter,
    })
    if (error.retryAfter) {
      response.headers.set('Retry-After', String(error.retryAfter))
    }
    return response
  }

  // Generic application errors
  if (error instanceof ApplicationError) {
    return errorResponse(error.message, error.code, getStatusCodeForError(error))
  }

  // Unknown errors - log and return generic message
  console.error('Unhandled API error:', error)
  return errorResponse(
    'An unexpected error occurred',
    'INTERNAL_ERROR',
    500
  )
}

/**
 * Create a 404 Not Found response
 */
export function notFoundResponse(resource: string = 'Resource'): NextResponse<ApiResponse> {
  return errorResponse(`${resource} not found`, 'NOT_FOUND', 404)
}

/**
 * Create a 400 Bad Request response
 */
export function badRequestResponse(
  message: string,
  details?: Record<string, unknown>
): NextResponse<ApiResponse> {
  return errorResponse(message, 'BAD_REQUEST', 400, details)
}

/**
 * Create a 201 Created response
 */
export function createdResponse<T>(data: T): NextResponse<ApiResponse<T>> {
  return successResponse(data, 201)
}

/**
 * Create a 204 No Content response
 */
export function noContentResponse(): NextResponse {
  return new NextResponse(null, { status: 204 })
}

/**
 * Paginated response helper
 */
export interface PaginatedData<T> {
  items: T[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export function paginatedResponse<T>(data: PaginatedData<T>): NextResponse<ApiResponse<PaginatedData<T>>> {
  return successResponse(data)
}
