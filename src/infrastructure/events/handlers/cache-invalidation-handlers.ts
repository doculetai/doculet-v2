/**
 * Cache Invalidation Event Handlers
 *
 * Listens to domain events and invalidates relevant cache entries.
 * Maintains cache consistency without tight coupling to domain events.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import { eventBus } from '../event-bus'
import { getCacheInvalidation } from '@/infrastructure/cache'

// ============================================================================
// Event Type to Cache Tag Mapping
// ============================================================================

/**
 * Extract user ID from domain event
 */
function extractUserId(event: DomainEvent): string | null {
  // Most events have userId property
  if ('userId' in event && typeof event.userId === 'string') {
    return event.userId
  }
  // Some events use aggregateId as userId (e.g., User events)
  if (event.aggregateType === 'User') {
    return event.aggregateId
  }
  return null
}

/**
 * Determine cache tags to invalidate based on event type
 */
function getCacheTagsForEvent(event: DomainEvent): string[] {
  const userId = extractUserId(event)
  const tags: string[] = []

  if (!userId) {
    return tags
  }

  // User-scoped tags
  tags.push(`user:${userId}`)

  // Event-specific tags
  switch (event.eventType) {
    // Document events
    case 'document.uploaded':
    case 'document.analyzed':
    case 'document.verified':
    case 'document.rejected':
    case 'document.status_changed':
    case 'document.archived':
    case 'document.version_created':
      tags.push('documents')
      break

    // Verification events
    case 'verification.started':
    case 'verification.completed':
    case 'verification.rejected':
    case 'verification.expired':
      tags.push('verifications')
      break

    // Wallet/Payment events
    case 'wallet.created':
    case 'wallet.funded':
    case 'wallet.debited':
    case 'wallet.reserved':
    case 'wallet.reservation_completed':
    case 'wallet.reservation_cancelled':
    case 'transaction.created':
    case 'transaction.completed':
    case 'transaction.failed':
      tags.push('wallet')
      break

    // Sponsorship events
    case 'sponsorship.created':
    case 'sponsorship.accepted':
    case 'sponsorship.rejected':
    case 'sponsorship.terminated':
    case 'sponsorship.credits_updated':
      tags.push('sponsorships')
      break

    // User events
    case 'user.registered':
    case 'user.profile_updated':
    case 'user.settings_updated':
    case 'user.activated':
    case 'user.deactivated':
      tags.push('profile')
      break

    // Identity verification events
    case 'identity.verification_started':
    case 'identity.verification_completed':
    case 'identity.verification_failed':
      tags.push('identity')
      break
  }

  return tags
}

// ============================================================================
// Cache Invalidation Handler
// ============================================================================

/**
 * Handle domain event for cache invalidation
 */
async function handleCacheInvalidation(event: DomainEvent): Promise<void> {
  const tags = getCacheTagsForEvent(event)

  if (tags.length === 0) {
    // No cache tags to invalidate for this event
    return
  }

  try {
    const cacheInvalidation = getCacheInvalidation()
    const invalidatedCount = await cacheInvalidation.invalidateByTags(tags)

    if (process.env.NODE_ENV === 'development' && invalidatedCount > 0) {
      console.warn(
        `[CacheInvalidation] Invalidated ${invalidatedCount} cache entries for event: ${event.eventType}`,
        { tags, aggregateId: event.aggregateId }
      )
    }
  } catch (error) {
    // Log but don't fail - cache invalidation is best-effort
    console.error('[CacheInvalidation] Failed to invalidate cache:', error, {
      eventType: event.eventType,
      aggregateId: event.aggregateId,
    })
  }
}

// ============================================================================
// Event Handler Registration
// ============================================================================

/**
 * Register cache invalidation handlers for all domain events
 */
export function registerCacheInvalidationHandlers(): void {
  // Subscribe to all domain events with high priority (run first)
  eventBus.subscribe('*', handleCacheInvalidation, 100)

  if (process.env.NODE_ENV === 'development') {
    console.warn('[CacheInvalidation] Cache invalidation handlers registered')
  }
}

