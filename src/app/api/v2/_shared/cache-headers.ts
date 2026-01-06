/**
 * Cache Headers Helper
 *
 * Utilities for adding HTTP cache headers to API responses.
 */

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Cache control options
 */
export interface CacheControlOptions {
  /** Max age in seconds (s-maxage for CDN) */
  maxAge?: number
  /** Stale while revalidate in seconds */
  staleWhileRevalidate?: number
  /** Whether response is public (can be cached by CDN) */
  public?: boolean
  /** Whether response is private (only browser cache) */
  private?: boolean
  /** Whether to add ETag header */
  etag?: string
}

/**
 * Add cache headers to a NextResponse
 */
export function withCacheHeaders(
  response: NextResponse,
  options: CacheControlOptions = {}
): NextResponse {
  const {
    maxAge = 30,
    staleWhileRevalidate = 60,
    public: isPublic = true,
    private: isPrivate = false,
    etag,
  } = options

  // Build Cache-Control header
  const directives: string[] = []

  if (isPrivate) {
    directives.push('private')
  } else if (isPublic) {
    directives.push('public')
  }

  directives.push(`s-maxage=${maxAge}`)
  directives.push(`stale-while-revalidate=${staleWhileRevalidate}`)

  response.headers.set('Cache-Control', directives.join(', '))

  // Add ETag if provided
  if (etag) {
    response.headers.set('ETag', `"${etag}"`)
  }

  // Add Vary header for proper cache key generation
  response.headers.set('Vary', 'Authorization, Cookie')

  return response
}

/**
 * Create a cached response helper
 */
export function cachedResponse(
  data: unknown,
  options: CacheControlOptions = {}
): NextResponse {
  const response = NextResponse.json(data)
  return withCacheHeaders(response, options)
}

/**
 * Check if request has If-None-Match header matching ETag
 */
export function checkETag(req: NextRequest, etag: string): boolean {
  const ifNoneMatch = req.headers.get('if-none-match')
  return ifNoneMatch === `"${etag}"` || ifNoneMatch === etag
}

/**
 * Return 304 Not Modified if ETag matches
 */
export function notModifiedResponse(etag: string): NextResponse {
  const response = new NextResponse(null, { status: 304 })
  response.headers.set('ETag', `"${etag}"`)
  return response
}

