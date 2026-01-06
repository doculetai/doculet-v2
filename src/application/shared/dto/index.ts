/**
 * Shared DTOs
 *
 * Common data transfer objects used across bounded contexts.
 */

export {
  type ApiResponse,
  type PaginatedApiResponse,
  type ApiError,
  type ResponseMeta,
  type ApiErrorCode,
  ApiErrorCodes,
  ApiErrors,
  createSuccessResponse,
  createErrorResponse,
  createPaginatedResponse,
} from './api-response'
