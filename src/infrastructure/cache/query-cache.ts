/**
 * Query Cache
 *
 * High-level caching service for query results.
 * Provides get-or-set pattern and cache invalidation.
 */

import { type IKVClient, getKVClient } from './vercel-kv'
import { CacheTTL } from './cache-keys'

/**
 * Cache options for queries
 */
export interface QueryCacheOptions {
  readonly ttlSeconds?: number
  readonly forceRefresh?: boolean
  readonly tags?: string[]
}

/**
 * Query cache interface
 */
export interface IQueryCache {
  get<T>(key: string): Promise<T | null>
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>
  getOrSet<T>(key: string, factory: () => Promise<T>, options?: QueryCacheOptions): Promise<T>
  invalidate(key: string): Promise<void>
  invalidatePattern(pattern: string): Promise<number>
  invalidateByTags(tags: string[]): Promise<number>
}

/**
 * Query cache implementation
 */
export class QueryCache implements IQueryCache {
  private readonly kv: IKVClient
  private readonly tagPrefix = 'cache-tag:'

  constructor(kv?: IKVClient) {
    this.kv = kv ?? getKVClient()
  }

  /**
   * Get a cached value
   */
  async get<T>(key: string): Promise<T | null> {
    return this.kv.get<T>(key)
  }

  /**
   * Set a cached value
   */
  async set<T>(key: string, value: T, ttlSeconds: number = CacheTTL.mediumTerm): Promise<void> {
    await this.kv.set(key, value, ttlSeconds)
  }

  /**
   * Get from cache or compute and set
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    options?: QueryCacheOptions
  ): Promise<T> {
    const ttl = options?.ttlSeconds ?? CacheTTL.mediumTerm

    // Skip cache if force refresh
    if (!options?.forceRefresh) {
      const cached = await this.get<T>(key)
      if (cached !== null) {
        return cached
      }
    }

    // Compute value
    const value = await factory()

    // Cache the result
    await this.set(key, value, ttl)

    // Track tags for invalidation
    if (options?.tags && options.tags.length > 0) {
      await this.addKeyToTags(key, options.tags, ttl)
    }

    return value
  }

  /**
   * Invalidate a single key
   */
  async invalidate(key: string): Promise<void> {
    await this.kv.del(key)
  }

  /**
   * Invalidate keys matching a pattern
   */
  async invalidatePattern(pattern: string): Promise<number> {
    const keys = await this.kv.keys(pattern)
    if (keys.length === 0) return 0

    return await this.kv.del(...keys)
  }

  /**
   * Invalidate all keys associated with tags
   */
  async invalidateByTags(tags: string[]): Promise<number> {
    let count = 0

    for (const tag of tags) {
      const tagKey = `${this.tagPrefix}${tag}`
      const keys = await this.kv.zrange(tagKey, 0, -1)

      if (keys.length > 0) {
        count += await this.kv.del(...keys)
        await this.kv.del(tagKey)
      }
    }

    return count
  }

  /**
   * Add a key to tag sets for tracking
   */
  private async addKeyToTags(key: string, tags: string[], ttl: number): Promise<void> {
    const now = Date.now()

    for (const tag of tags) {
      const tagKey = `${this.tagPrefix}${tag}`
      await this.kv.zadd(tagKey, now, key)
      await this.kv.expire(tagKey, ttl + 60) // Tag lives slightly longer than cached data
    }
  }
}

/**
 * Singleton query cache instance
 */
let queryCache: QueryCache | null = null

/**
 * Get or create query cache instance
 */
export function getQueryCache(): QueryCache {
  if (!queryCache) {
    queryCache = new QueryCache()
  }
  return queryCache
}

/**
 * Create a new query cache instance
 */
export function createQueryCache(kv?: IKVClient): QueryCache {
  return new QueryCache(kv)
}

/**
 * Cache decorator options
 */
export interface CacheDecoratorOptions {
  key: string | ((...args: unknown[]) => string)
  ttlSeconds?: number
  tags?: string[] | ((...args: unknown[]) => string[])
}

/**
 * Create a caching wrapper function
 */
export function withCache<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  options: CacheDecoratorOptions
): (...args: TArgs) => Promise<TResult> {
  const cache = getQueryCache()

  return async (...args: TArgs): Promise<TResult> => {
    const key = typeof options.key === 'function' ? options.key(...args) : options.key
    const tags = typeof options.tags === 'function' ? options.tags(...args) : options.tags

    return cache.getOrSet(
      key,
      () => fn(...args),
      {
        ttlSeconds: options.ttlSeconds,
        tags,
      }
    )
  }
}
