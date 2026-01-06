/**
 * Vercel KV Client Wrapper
 *
 * Provides a typed interface for Vercel KV (Redis) operations.
 * Includes helper methods for common caching patterns.
 */

import { kv } from '@vercel/kv'
import { DomainError } from '@/domain/shared/types/result'

/**
 * Cache error
 */
export class CacheError extends DomainError {
  readonly code = 'CACHE_ERROR'

  constructor(message: string) {
    super(message)
    this.name = 'CacheError'
  }
}

/**
 * Vercel KV client interface
 */
export interface IKVClient {
  get<T>(key: string): Promise<T | null>
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>
  del(...keys: string[]): Promise<number>
  exists(key: string): Promise<boolean>
  expire(key: string, seconds: number): Promise<boolean>
  ttl(key: string): Promise<number>
  keys(pattern: string): Promise<string[]>
  incr(key: string): Promise<number>
  incrby(key: string, increment: number): Promise<number>
  decr(key: string): Promise<number>
  hget<T>(key: string, field: string): Promise<T | null>
  hset(key: string, field: string, value: unknown): Promise<number>
  hgetall<T extends Record<string, unknown>>(key: string): Promise<T | null>
  hdel(key: string, ...fields: string[]): Promise<number>
  zadd(key: string, score: number, member: string): Promise<number>
  zrem(key: string, ...members: string[]): Promise<number>
  zrange(key: string, start: number, stop: number): Promise<string[]>
  zrangebyscore(key: string, min: number, max: number): Promise<string[]>
  zremrangebyscore(key: string, min: number, max: number): Promise<number>
  zcard(key: string): Promise<number>
}

/**
 * Vercel KV client wrapper
 */
export class VercelKVClient implements IKVClient {
  private readonly isConfigured: boolean

  constructor() {
    this.isConfigured = Boolean(
      process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
    )

    if (!this.isConfigured) {
      console.warn('[VercelKVClient] KV is not configured. Cache operations will be no-ops.')
    }
  }

  /**
   * Get a value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.isConfigured) return null

    try {
      return await kv.get<T>(key)
    } catch (error) {
      console.error('[VercelKVClient] get error:', error)
      return null
    }
  }

  /**
   * Set a value in cache
   */
  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    if (!this.isConfigured) return

    try {
      if (ttlSeconds && ttlSeconds > 0) {
        await kv.set(key, value, { ex: ttlSeconds })
      } else {
        await kv.set(key, value)
      }
    } catch (error) {
      console.error('[VercelKVClient] set error:', error)
    }
  }

  /**
   * Delete keys from cache
   */
  async del(...keys: string[]): Promise<number> {
    if (!this.isConfigured || keys.length === 0) return 0

    try {
      return await kv.del(...keys)
    } catch (error) {
      console.error('[VercelKVClient] del error:', error)
      return 0
    }
  }

  /**
   * Check if a key exists
   */
  async exists(key: string): Promise<boolean> {
    if (!this.isConfigured) return false

    try {
      const count = await kv.exists(key)
      return count > 0
    } catch (error) {
      console.error('[VercelKVClient] exists error:', error)
      return false
    }
  }

  /**
   * Set expiration on a key
   */
  async expire(key: string, seconds: number): Promise<boolean> {
    if (!this.isConfigured) return false

    try {
      const result = await kv.expire(key, seconds)
      return result === 1
    } catch (error) {
      console.error('[VercelKVClient] expire error:', error)
      return false
    }
  }

  /**
   * Get TTL of a key
   */
  async ttl(key: string): Promise<number> {
    if (!this.isConfigured) return -2

    try {
      return await kv.ttl(key)
    } catch (error) {
      console.error('[VercelKVClient] ttl error:', error)
      return -2
    }
  }

  /**
   * Find keys matching a pattern
   */
  async keys(pattern: string): Promise<string[]> {
    if (!this.isConfigured) return []

    try {
      return await kv.keys(pattern)
    } catch (error) {
      console.error('[VercelKVClient] keys error:', error)
      return []
    }
  }

  /**
   * Increment a counter
   */
  async incr(key: string): Promise<number> {
    if (!this.isConfigured) return 0

    try {
      return await kv.incr(key)
    } catch (error) {
      console.error('[VercelKVClient] incr error:', error)
      return 0
    }
  }

  /**
   * Increment by a specific amount
   */
  async incrby(key: string, increment: number): Promise<number> {
    if (!this.isConfigured) return 0

    try {
      return await kv.incrby(key, increment)
    } catch (error) {
      console.error('[VercelKVClient] incrby error:', error)
      return 0
    }
  }

  /**
   * Decrement a counter
   */
  async decr(key: string): Promise<number> {
    if (!this.isConfigured) return 0

    try {
      return await kv.decr(key)
    } catch (error) {
      console.error('[VercelKVClient] decr error:', error)
      return 0
    }
  }

  /**
   * Get a hash field
   */
  async hget<T>(key: string, field: string): Promise<T | null> {
    if (!this.isConfigured) return null

    try {
      return await kv.hget<T>(key, field)
    } catch (error) {
      console.error('[VercelKVClient] hget error:', error)
      return null
    }
  }

  /**
   * Set a hash field
   */
  async hset(key: string, field: string, value: unknown): Promise<number> {
    if (!this.isConfigured) return 0

    try {
      return await kv.hset(key, { [field]: value })
    } catch (error) {
      console.error('[VercelKVClient] hset error:', error)
      return 0
    }
  }

  /**
   * Get all hash fields
   */
  async hgetall<T extends Record<string, unknown>>(key: string): Promise<T | null> {
    if (!this.isConfigured) return null

    try {
      return await kv.hgetall<T>(key)
    } catch (error) {
      console.error('[VercelKVClient] hgetall error:', error)
      return null
    }
  }

  /**
   * Delete hash fields
   */
  async hdel(key: string, ...fields: string[]): Promise<number> {
    if (!this.isConfigured || fields.length === 0) return 0

    try {
      return await kv.hdel(key, ...fields)
    } catch (error) {
      console.error('[VercelKVClient] hdel error:', error)
      return 0
    }
  }

  /**
   * Add member to sorted set
   */
  async zadd(key: string, score: number, member: string): Promise<number> {
    if (!this.isConfigured) return 0

    try {
      return (await kv.zadd(key, { score, member })) ?? 0
    } catch (error) {
      console.error('[VercelKVClient] zadd error:', error)
      return 0
    }
  }

  /**
   * Remove members from sorted set
   */
  async zrem(key: string, ...members: string[]): Promise<number> {
    if (!this.isConfigured || members.length === 0) return 0

    try {
      return await kv.zrem(key, ...members)
    } catch (error) {
      console.error('[VercelKVClient] zrem error:', error)
      return 0
    }
  }

  /**
   * Get range from sorted set by index
   */
  async zrange(key: string, start: number, stop: number): Promise<string[]> {
    if (!this.isConfigured) return []

    try {
      return await kv.zrange(key, start, stop)
    } catch (error) {
      console.error('[VercelKVClient] zrange error:', error)
      return []
    }
  }

  /**
   * Get range from sorted set by score
   */
  async zrangebyscore(key: string, min: number, max: number): Promise<string[]> {
    if (!this.isConfigured) return []

    try {
      return await kv.zrange(key, min, max, { byScore: true })
    } catch (error) {
      console.error('[VercelKVClient] zrangebyscore error:', error)
      return []
    }
  }

  /**
   * Remove members from sorted set by score range
   */
  async zremrangebyscore(key: string, min: number, max: number): Promise<number> {
    if (!this.isConfigured) return 0

    try {
      return await kv.zremrangebyscore(key, min, max)
    } catch (error) {
      console.error('[VercelKVClient] zremrangebyscore error:', error)
      return 0
    }
  }

  /**
   * Get cardinality of sorted set
   */
  async zcard(key: string): Promise<number> {
    if (!this.isConfigured) return 0

    try {
      return await kv.zcard(key)
    } catch (error) {
      console.error('[VercelKVClient] zcard error:', error)
      return 0
    }
  }
}

/**
 * Singleton KV client instance
 */
let kvClient: VercelKVClient | null = null

/**
 * Get or create KV client instance
 */
export function getKVClient(): IKVClient {
  if (!kvClient) {
    kvClient = new VercelKVClient()
  }
  return kvClient
}

/**
 * Create a new KV client instance (for testing)
 */
export function createKVClient(): IKVClient {
  return new VercelKVClient()
}
