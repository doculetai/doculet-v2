/**
 * Cached Query Handler Decorator
 *
 * Wraps query handlers with caching functionality while maintaining
 * DDD/CA boundaries. Caching is applied at the Application layer.
 */

import type { IQuery, IQueryHandler } from '../cqrs'
import type { ApplicationError } from '../errors/application-errors'
import { Result } from '@/domain/shared/types'
import { getQueryCache } from '@/infrastructure/cache'
import { CacheTTL } from '@/infrastructure/cache/cache-keys'

/**
 * Options for cached query handler
 */
export interface CachedQueryOptions {
  /** Cache key generator - receives query instance */
  key: (query: IQuery<unknown>) => string
  /** Cache TTL in seconds */
  ttlSeconds?: number
  /** Cache tags for invalidation */
  tags?: string[] | ((query: IQuery<unknown>) => string[])
  /** Force refresh (bypass cache) */
  forceRefresh?: boolean
}

/**
 * Create a cached wrapper for a query handler
 *
 * This maintains the IQueryHandler interface while adding caching.
 * The cache is checked before execution, and results are cached after execution.
 */
export function createCachedQueryHandler<
  TQuery extends IQuery<TResult>,
  TResult,
>(
  handler: IQueryHandler<TQuery, TResult>,
  options: CachedQueryOptions
): IQueryHandler<TQuery, TResult> {
  const cache = getQueryCache()

  return {
    handlesQuery: handler.handlesQuery,

    async execute(
      query: TQuery
    ): Promise<Result<TResult, ApplicationError>> {
      const cacheKey = options.key(query)
      const tags =
        typeof options.tags === 'function'
          ? options.tags(query)
          : options.tags ?? []

      const ttlSeconds = options.ttlSeconds ?? CacheTTL.shortTerm

      // Try to get from cache first (unless force refresh)
      if (!options.forceRefresh) {
        const cached = await cache.get<Result<TResult, ApplicationError>>(cacheKey)
        if (cached !== null) {
          return cached
        }
      }

      // Execute the original handler
      const result = await handler.execute(query)

      // Only cache successful results
      if (Result.isOk(result)) {
        // Use getOrSet to ensure tags are tracked properly
        await cache.getOrSet(
          cacheKey,
          async () => result,
          {
            ttlSeconds,
            forceRefresh: false, // We just computed it, don't recompute
            tags: tags.length > 0 ? tags : undefined,
          }
        )
      }

      return result
    },
  }
}

/**
 * Helper to create cache key for user-scoped queries
 */
export function userCacheKey(prefix: string, userId: string, suffix?: string): string {
  return suffix ? `${prefix}:${userId}:${suffix}` : `${prefix}:${userId}`
}

/**
 * Helper to create cache tags for user-scoped queries
 */
export function userCacheTags(userId: string, ...additionalTags: string[]): string[] {
  return [`user:${userId}`, ...additionalTags]
}

