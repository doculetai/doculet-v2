/**
 * Cache Infrastructure
 *
 * Exports all cache-related services and utilities.
 */

// Keys and configuration
export {
  CacheKeys,
  CacheTTL,
  RateLimitConfigs,
  type CacheKeyType,
  type CacheTTLType,
  type RateLimitConfigType,
} from './cache-keys'

// Vercel KV client
export {
  type IKVClient,
  VercelKVClient,
  CacheError,
  getKVClient,
  createKVClient,
} from './vercel-kv'

// Query cache
export {
  type IQueryCache,
  type QueryCacheOptions,
  type CacheDecoratorOptions,
  QueryCache,
  getQueryCache,
  createQueryCache,
  withCache,
} from './query-cache'

// Cache invalidation
export {
  type ICacheInvalidation,
  type InvalidationReason,
  type InvalidationResult,
  CacheInvalidation,
  getCacheInvalidation,
  createCacheInvalidation,
  InvalidationStrategies,
} from './cache-invalidation'
