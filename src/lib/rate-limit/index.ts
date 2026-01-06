/**
 * Rate Limiting
 *
 * Provides rate limiting functionality using in-memory store.
 * In production, use @upstash/ratelimit with Redis.
 */

// ============================================================================
// Types
// ============================================================================

export interface RateLimitConfig {
  /** Time window in seconds */
  windowSeconds: number
  /** Maximum requests per window */
  maxRequests: number
}

export interface RateLimitResult {
  success: boolean
  remaining: number
  reset: number
  retryAfter?: number
}

// ============================================================================
// In-Memory Rate Limiter (for development)
// ============================================================================

interface RateLimitEntry {
  count: number
  resetAt: number
}

class InMemoryRateLimiter {
  private store: Map<string, RateLimitEntry> = new Map()
  private config: RateLimitConfig

  constructor(config: RateLimitConfig) {
    this.config = config

    // Cleanup expired entries every minute
    setInterval(() => this.cleanup(), 60000)
  }

  async limit(key: string): Promise<RateLimitResult> {
    const now = Date.now()
    const windowMs = this.config.windowSeconds * 1000
    const entry = this.store.get(key)

    // Check if entry exists and is still valid
    if (entry && entry.resetAt > now) {
      if (entry.count >= this.config.maxRequests) {
        return {
          success: false,
          remaining: 0,
          reset: entry.resetAt,
          retryAfter: Math.ceil((entry.resetAt - now) / 1000),
        }
      }

      entry.count++
      return {
        success: true,
        remaining: this.config.maxRequests - entry.count,
        reset: entry.resetAt,
      }
    }

    // Create new entry
    const newEntry: RateLimitEntry = {
      count: 1,
      resetAt: now + windowMs,
    }
    this.store.set(key, newEntry)

    return {
      success: true,
      remaining: this.config.maxRequests - 1,
      reset: newEntry.resetAt,
    }
  }

  private cleanup(): void {
    const now = Date.now()
    for (const [key, entry] of this.store.entries()) {
      if (entry.resetAt <= now) {
        this.store.delete(key)
      }
    }
  }
}

// ============================================================================
// Rate Limiter Factory
// ============================================================================

const limiters: Map<string, InMemoryRateLimiter> = new Map()

export function createRateLimiter(name: string, config: RateLimitConfig): InMemoryRateLimiter {
  let limiter = limiters.get(name)
  if (!limiter) {
    limiter = new InMemoryRateLimiter(config)
    limiters.set(name, limiter)
  }
  return limiter
}

// ============================================================================
// Pre-configured Rate Limiters
// ============================================================================

/**
 * Default API rate limiter
 * 100 requests per minute
 */
export const apiRateLimiter = createRateLimiter('api', {
  windowSeconds: 60,
  maxRequests: 100,
})

/**
 * Auth rate limiter (stricter)
 * 10 requests per minute
 */
export const authRateLimiter = createRateLimiter('auth', {
  windowSeconds: 60,
  maxRequests: 10,
})

/**
 * Upload rate limiter
 * 10 uploads per minute
 */
export const uploadRateLimiter = createRateLimiter('upload', {
  windowSeconds: 60,
  maxRequests: 10,
})

/**
 * Verification rate limiter
 * 5 verifications per minute
 */
export const verificationRateLimiter = createRateLimiter('verification', {
  windowSeconds: 60,
  maxRequests: 5,
})

/**
 * Webhook rate limiter (generous for external services)
 * 1000 requests per minute
 */
export const webhookRateLimiter = createRateLimiter('webhook', {
  windowSeconds: 60,
  maxRequests: 1000,
})

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get rate limiter for a specific path pattern
 */
export function getRateLimiterForPath(pathname: string): InMemoryRateLimiter {
  if (pathname.includes('/auth/') || pathname.includes('/login') || pathname.includes('/register')) {
    return authRateLimiter
  }

  if (pathname.includes('/upload') || pathname.includes('/documents')) {
    return uploadRateLimiter
  }

  if (pathname.includes('/verify') || pathname.includes('/verifications')) {
    return verificationRateLimiter
  }

  if (pathname.includes('/webhooks/')) {
    return webhookRateLimiter
  }

  return apiRateLimiter
}

/**
 * Generate rate limit key from request
 */
export function getRateLimitKey(ip: string, pathname: string, userId?: string): string {
  // Use user ID if authenticated, otherwise use IP
  const identifier = userId ?? ip
  const pathPrefix = pathname.split('/').slice(0, 4).join('/') // e.g., /api/v2/documents
  return `${identifier}:${pathPrefix}`
}
