/**
 * Cache Invalidation
 *
 * Strategies and utilities for cache invalidation.
 * Provides event-driven invalidation patterns.
 */

import { type IKVClient, getKVClient } from './vercel-kv'
import { CacheKeys } from './cache-keys'

/**
 * Invalidation reason for logging
 */
export type InvalidationReason =
  | 'user_update'
  | 'session_revoke'
  | 'password_change'
  | 'preference_change'
  | 'document_change'
  | 'manual'
  | 'expiry'

/**
 * Invalidation result
 */
export interface InvalidationResult {
  readonly keysInvalidated: number
  readonly reason: InvalidationReason
  readonly timestamp: Date
}

/**
 * Cache invalidation service interface
 */
export interface ICacheInvalidation {
  invalidateUserCache(userId: string, reason: InvalidationReason): Promise<InvalidationResult>
  invalidateSessionCache(sessionId: string): Promise<InvalidationResult>
  invalidateAllUserSessions(userId: string): Promise<InvalidationResult>
  invalidateRateLimits(identifier: string): Promise<InvalidationResult>
  invalidateByPattern(pattern: string, reason: InvalidationReason): Promise<InvalidationResult>
  invalidateByTags(tags: string[]): Promise<number>
  scheduleInvalidation(key: string, delaySeconds: number): Promise<void>
}

/**
 * Cache invalidation service implementation
 */
export class CacheInvalidation implements ICacheInvalidation {
  private readonly kv: IKVClient

  constructor(kv?: IKVClient) {
    this.kv = kv ?? getKVClient()
  }

  /**
   * Invalidate all cache entries for a user
   */
  async invalidateUserCache(
    userId: string,
    reason: InvalidationReason
  ): Promise<InvalidationResult> {
    const keysToInvalidate = [
      CacheKeys.userPreferences(userId),
      CacheKeys.userSettings(userId),
      CacheKeys.userProfile(userId),
      CacheKeys.userDocuments(userId),
      CacheKeys.userSessions(userId),
      CacheKeys.notificationPrefs(userId),
      CacheKeys.pushSubscription(userId),
    ]

    const deleted = await this.kv.del(...keysToInvalidate)

    // Also invalidate pattern-based keys
    const patternKeys = await this.kv.keys(`*:${userId}`)
    if (patternKeys.length > 0) {
      await this.kv.del(...patternKeys)
    }

    return {
      keysInvalidated: deleted + patternKeys.length,
      reason,
      timestamp: new Date(),
    }
  }

  /**
   * Invalidate a specific session
   */
  async invalidateSessionCache(sessionId: string): Promise<InvalidationResult> {
    const key = CacheKeys.session(sessionId)
    const deleted = await this.kv.del(key)

    return {
      keysInvalidated: deleted,
      reason: 'session_revoke',
      timestamp: new Date(),
    }
  }

  /**
   * Invalidate all sessions for a user
   */
  async invalidateAllUserSessions(userId: string): Promise<InvalidationResult> {
    // Get session list for user
    const sessionsKey = CacheKeys.userSessions(userId)
    const sessionIds = await this.kv.zrange(sessionsKey, 0, -1)

    let deleted = 0

    if (sessionIds.length > 0) {
      const sessionKeys = sessionIds.map((id) => CacheKeys.session(id))
      deleted = await this.kv.del(...sessionKeys, sessionsKey)
    } else {
      deleted = await this.kv.del(sessionsKey)
    }

    return {
      keysInvalidated: deleted,
      reason: 'session_revoke',
      timestamp: new Date(),
    }
  }

  /**
   * Invalidate rate limit entries for an identifier
   */
  async invalidateRateLimits(identifier: string): Promise<InvalidationResult> {
    const keysToInvalidate = [
      CacheKeys.rateLimitLogin(identifier),
      CacheKeys.rateLimitRegister(identifier),
      CacheKeys.rateLimitPasswordReset(identifier),
      CacheKeys.rateLimitApi(identifier),
      CacheKeys.rateLimitOtp(identifier),
      CacheKeys.loginAttempts(identifier),
    ]

    const deleted = await this.kv.del(...keysToInvalidate)

    return {
      keysInvalidated: deleted,
      reason: 'manual',
      timestamp: new Date(),
    }
  }

  /**
   * Invalidate by key pattern
   */
  async invalidateByPattern(
    pattern: string,
    reason: InvalidationReason
  ): Promise<InvalidationResult> {
    const keys = await this.kv.keys(pattern)
    let deleted = 0

    if (keys.length > 0) {
      deleted = await this.kv.del(...keys)
    }

    return {
      keysInvalidated: deleted,
      reason,
      timestamp: new Date(),
    }
  }

  /**
   * Invalidate cache entries by tags
   * Tags are typically in the format "tag:value" or "tag:*"
   */
  async invalidateByTags(tags: string[]): Promise<number> {
    if (tags.length === 0) return 0

    let totalDeleted = 0

    for (const tag of tags) {
      // Convert tag to pattern (e.g., "user:123" -> "user:123:*")
      const pattern = tag.includes('*') ? tag : `${tag}*`
      const result = await this.invalidateByPattern(pattern, 'manual')
      totalDeleted += result.keysInvalidated
    }

    return totalDeleted
  }

  /**
   * Schedule a key for delayed invalidation
   * Uses a sorted set to track pending invalidations
   */
  async scheduleInvalidation(key: string, delaySeconds: number): Promise<void> {
    const scheduledTime = Date.now() + delaySeconds * 1000
    await this.kv.zadd('scheduled-invalidations', scheduledTime, key)
  }

  /**
   * Process scheduled invalidations
   * Should be called periodically (e.g., by a cron job)
   */
  async processScheduledInvalidations(): Promise<number> {
    const now = Date.now()
    const keys = await this.kv.zrangebyscore('scheduled-invalidations', 0, now)

    if (keys.length === 0) return 0

    // Delete the cached keys
    const deleted = await this.kv.del(...keys)

    // Remove from scheduled set
    await this.kv.zremrangebyscore('scheduled-invalidations', 0, now)

    return deleted
  }
}

/**
 * Singleton cache invalidation instance
 */
let cacheInvalidation: CacheInvalidation | null = null

/**
 * Get or create cache invalidation instance
 */
export function getCacheInvalidation(): CacheInvalidation {
  if (!cacheInvalidation) {
    cacheInvalidation = new CacheInvalidation()
  }
  return cacheInvalidation
}

/**
 * Create a new cache invalidation instance
 */
export function createCacheInvalidation(kv?: IKVClient): CacheInvalidation {
  return new CacheInvalidation(kv)
}

/**
 * Invalidation strategies for different events
 */
export const InvalidationStrategies = {
  /**
   * When user updates their profile
   */
  onUserProfileUpdate: async (userId: string): Promise<void> => {
    const invalidation = getCacheInvalidation()
    await invalidation.invalidateUserCache(userId, 'user_update')
  },

  /**
   * When user changes password
   */
  onPasswordChange: async (userId: string): Promise<void> => {
    const invalidation = getCacheInvalidation()
    await invalidation.invalidateAllUserSessions(userId)
    await invalidation.invalidateUserCache(userId, 'password_change')
  },

  /**
   * When user updates notification preferences
   */
  onPreferencesUpdate: async (userId: string): Promise<void> => {
    const kv = getKVClient()
    await kv.del(
      CacheKeys.userPreferences(userId),
      CacheKeys.userSettings(userId),
      CacheKeys.notificationPrefs(userId)
    )
  },

  /**
   * When a session is revoked
   */
  onSessionRevoke: async (userId: string, sessionId: string): Promise<void> => {
    const kv = getKVClient()
    await kv.del(CacheKeys.session(sessionId))
    await kv.zrem(CacheKeys.userSessions(userId), sessionId)
  },

  /**
   * When user logs out from all devices
   */
  onLogoutAllDevices: async (userId: string): Promise<void> => {
    const invalidation = getCacheInvalidation()
    await invalidation.invalidateAllUserSessions(userId)
  },
}
