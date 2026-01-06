/**
 * Centralized API Client
 *
 * Provides typed API calls with error handling.
 * All feature modules should use this client for API calls.
 */

import {
  FrontendError,
  NetworkError,
  TimeoutError,
  httpStatusToError,
} from '@/interface/shared/errors'

// ============================================================================
// Types
// ============================================================================

/**
 * API response wrapper
 */
interface ApiResponseWrapper<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
}

/**
 * Request options
 */
export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Request timeout in milliseconds */
  timeout?: number
  /** Whether to include credentials */
  withCredentials?: boolean
}

// ============================================================================
// API Error Class
// ============================================================================

/**
 * API-specific error class
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public body: string,
    public code?: string
  ) {
    super(`API Error: ${status}`)
    this.name = 'ApiError'
  }

  /**
   * Convert to frontend error
   */
  toFrontendError(): FrontendError {
    return httpStatusToError(this.status, this.body)
  }
}

// ============================================================================
// API Client Class
// ============================================================================

/**
 * Centralized API client for making typed HTTP requests
 */
export class ApiClient {
  private baseUrl: string
  private defaultTimeout: number

  constructor(baseUrl = '/api', defaultTimeout = 30000) {
    this.baseUrl = baseUrl
    this.defaultTimeout = defaultTimeout
  }

  /**
   * Make a GET request
   */
  async get<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'GET',
    })
  }

  /**
   * Make a POST request
   */
  async post<T>(endpoint: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: JSON.stringify(data),
    })
  }

  /**
   * Make a PUT request
   */
  async put<T>(endpoint: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: JSON.stringify(data),
    })
  }

  /**
   * Make a PATCH request
   */
  async patch<T>(endpoint: string, data: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: JSON.stringify(data),
    })
  }

  /**
   * Make a DELETE request
   */
  async delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'DELETE',
    })
  }

  /**
   * Upload a file using FormData
   */
  async upload<T>(endpoint: string, formData: FormData, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      // Don't set Content-Type for FormData - browser will set it with boundary
      body: formData,
    })
  }

  /**
   * Core request method
   */
  private async request<T>(
    endpoint: string,
    options: RequestOptions & { method: string; body?: BodyInit | null }
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    const timeout = options.timeout ?? this.defaultTimeout

    // Create abort controller for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        credentials: options.withCredentials ? 'include' : 'same-origin',
      })

      clearTimeout(timeoutId)

      // Parse response
      const data = await this.parseResponse<T>(response)

      // Handle error responses
      if (!response.ok) {
        throw new ApiError(
          response.status,
          typeof data === 'object' && data !== null && 'error' in data
            ? ((data as ApiResponseWrapper<T>).error?.message ?? 'Request failed')
            : 'Request failed',
          typeof data === 'object' && data !== null && 'error' in data
            ? (data as ApiResponseWrapper<T>).error?.code
            : undefined
        )
      }

      // Handle API response wrapper
      if (this.isApiResponseWrapper<T>(data)) {
        if (!data.success) {
          throw new ApiError(
            response.status,
            data.error?.message ?? 'Request failed',
            data.error?.code
          )
        }
        return data.data as T
      }

      return data
    } catch (error) {
      clearTimeout(timeoutId)

      // Handle abort/timeout
      if (error instanceof Error && error.name === 'AbortError') {
        throw new TimeoutError(`Request to ${endpoint} timed out after ${timeout}ms`)
      }

      // Handle network errors
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new NetworkError(`Network request to ${endpoint} failed`)
      }

      // Re-throw ApiError
      if (error instanceof ApiError) {
        throw error
      }

      // Wrap unknown errors
      throw new FrontendError(
        'UNKNOWN_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred'
      )
    }
  }

  /**
   * Parse response body
   */
  private async parseResponse<T>(response: Response): Promise<T | ApiResponseWrapper<T>> {
    const contentType = response.headers.get('content-type')

    if (contentType?.includes('application/json')) {
      return response.json()
    }

    // For non-JSON responses, return text as-is
    const text = await response.text()
    return text as unknown as T
  }

  /**
   * Type guard for API response wrapper
   */
  private isApiResponseWrapper<T>(data: unknown): data is ApiResponseWrapper<T> {
    return (
      typeof data === 'object' &&
      data !== null &&
      'success' in data &&
      typeof (data as ApiResponseWrapper<T>).success === 'boolean'
    )
  }
}

// ============================================================================
// Default Instance
// ============================================================================

/**
 * Default API client instance
 */
export const apiClient = new ApiClient()

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Build query string from params object
 */
export function buildQueryString(params: Record<string, unknown>): string {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value))
    }
  })

  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

/**
 * Join URL path segments
 */
export function joinPath(...segments: string[]): string {
  return segments
    .map((segment, index) => {
      if (index === 0) {
        return segment.replace(/\/+$/, '')
      }
      return segment.replace(/^\/+|\/+$/g, '')
    })
    .filter(Boolean)
    .join('/')
}
