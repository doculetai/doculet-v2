/**
 * Rate Limiter
 *
 * Sliding window rate limiting using Vercel KV (Redis).
 * Protects endpoints from abuse and brute force attacks.
 */

import { getKVClient, type IKVClient } from '../cache/vercel-kv'
import { RateLimitConfigs } from '../cache/cache-keys'

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  readonly windowMs: number // Time window in milliseconds
  readonly maxRequests: number // Maximum requests per window
  readonly keyPrefix: string // Redis key prefix
}

/**
 * Rate limit result
 */
export interface RateLimitResult {
  readonly allowed: boolean
  readonly remaining: number
  readonly retryAfterSeconds: number
  readonly resetAt: Date
}

/**
 * Rate limiter interface
 */
export interface IRateLimiter {
  check(identifier: string, config: RateLimitConfig): Promise<RateLimitResult>
  reset(identifier: string, config: RateLimitConfig): Promise<void>
  getStatus(identifier: string, config: RateLimitConfig): Promise<RateLimitResult>
}

/**
 * Rate limiter implementation using sliding window algorithm
 */
export class RateLimiter implements IRateLimiter {
  private readonly kv: IKVClient

  constructor(kv?: IKVClient) {
    this.kv = kv ?? getKVClient()
  }

  /**
   * Check if a request should be allowed
   */
  async check(identifier: string, config: RateLimitConfig): Promise<RateLimitResult> {
    const key = `${config.keyPrefix}:${identifier}`
    const now = Date.now()
    const windowStart = now - config.windowMs

    try {
      // Remove entries outside the current window
      await this.kv.zremrangebyscore(key, 0, windowStart)

      // Get current count
      const count = await this.kv.zcard(key)

      // Calculate reset time (end of current window)
      const oldestEntries = await this.kv.zrange(key, 0, 0)
      let resetAt: Date

      if (oldestEntries.length > 0 && oldestEntries[0]) {
        // Parse the timestamp from the oldest entry
        const parts = oldestEntries[0].split('-')
        const oldestTimestamp = parseInt(parts[0] ?? '0', 10)
        resetAt = new Date(oldestTimestamp + config.windowMs)
      } else {
        resetAt = new Date(now + config.windowMs)
      }

      // Check if limit exceeded
      if (count >= config.maxRequests) {
        const retryAfterSeconds = Math.ceil((resetAt.getTime() - now) / 1000)

        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(retryAfterSeconds, 1),
          resetAt,
        }
      }

      // Add new entry
      const member = `${now}-${Math.random().toString(36).substring(2, 8)}`
      await this.kv.zadd(key, now, member)

      // Set expiry on the key
      await this.kv.expire(key, Math.ceil(config.windowMs / 1000))

      return {
        allowed: true,
        remaining: config.maxRequests - count - 1,
        retryAfterSeconds: 0,
        resetAt,
      }
    } catch (error) {
      console.error('[RateLimiter] check error:', error)
      // On error, allow the request but log it
      return {
        allowed: true,
        remaining: config.maxRequests,
        retryAfterSeconds: 0,
        resetAt: new Date(now + config.windowMs),
      }
    }
  }

  /**
   * Reset rate limit for an identifier
   */
  async reset(identifier: string, config: RateLimitConfig): Promise<void> {
    const key = `${config.keyPrefix}:${identifier}`
    await this.kv.del(key)
  }

  /**
   * Get current rate limit status without incrementing
   */
  async getStatus(identifier: string, config: RateLimitConfig): Promise<RateLimitResult> {
    const key = `${config.keyPrefix}:${identifier}`
    const now = Date.now()
    const windowStart = now - config.windowMs

    try {
      // Remove entries outside the current window
      await this.kv.zremrangebyscore(key, 0, windowStart)

      // Get current count
      const count = await this.kv.zcard(key)

      // Calculate reset time
      const oldestEntries = await this.kv.zrange(key, 0, 0)
      let resetAt: Date

      if (oldestEntries.length > 0 && oldestEntries[0]) {
        const parts = oldestEntries[0].split('-')
        const oldestTimestamp = parseInt(parts[0] ?? '0', 10)
        resetAt = new Date(oldestTimestamp + config.windowMs)
      } else {
        resetAt = new Date(now + config.windowMs)
      }

      const remaining = Math.max(0, config.maxRequests - count)

      return {
        allowed: remaining > 0,
        remaining,
        retryAfterSeconds: remaining > 0 ? 0 : Math.ceil((resetAt.getTime() - now) / 1000),
        resetAt,
      }
    } catch (error) {
      console.error('[RateLimiter] getStatus error:', error)
      return {
        allowed: true,
        remaining: config.maxRequests,
        retryAfterSeconds: 0,
        resetAt: new Date(now + config.windowMs),
      }
    }
  }
}

/**
 * Singleton rate limiter instance
 */
let rateLimiter: RateLimiter | null = null

/**
 * Get or create rate limiter instance
 */
export function getRateLimiter(): RateLimiter {
  if (!rateLimiter) {
    rateLimiter = new RateLimiter()
  }
  return rateLimiter
}

/**
 * Create a new rate limiter instance
 */
export function createRateLimiter(kv?: IKVClient): RateLimiter {
  return new RateLimiter(kv)
}

/**
 * Preset rate limit configurations
 */
export const RATE_LIMITS = RateLimitConfigs

/**
 * Check login rate limit
 */
export async function checkLoginRateLimit(identifier: string): Promise<RateLimitResult> {
  return getRateLimiter().check(identifier, RATE_LIMITS.login)
}

/**
 * Check registration rate limit
 */
export async function checkRegistrationRateLimit(identifier: string): Promise<RateLimitResult> {
  return getRateLimiter().check(identifier, RATE_LIMITS.register)
}

/**
 * Check password reset rate limit
 */
export async function checkPasswordResetRateLimit(identifier: string): Promise<RateLimitResult> {
  return getRateLimiter().check(identifier, RATE_LIMITS.passwordReset)
}

/**
 * Check API rate limit
 */
export async function checkApiRateLimit(identifier: string): Promise<RateLimitResult> {
  return getRateLimiter().check(identifier, RATE_LIMITS.api)
}

/**
 * Check OTP rate limit
 */
export async function checkOtpRateLimit(identifier: string): Promise<RateLimitResult> {
  return getRateLimiter().check(identifier, RATE_LIMITS.otp)
}

/**
 * Check magic link rate limit
 */
export async function checkMagicLinkRateLimit(identifier: string): Promise<RateLimitResult> {
  return getRateLimiter().check(identifier, RATE_LIMITS.magicLink)
}
