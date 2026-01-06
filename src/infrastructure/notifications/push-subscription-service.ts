/**
 * Push Subscription Service
 *
 * Manages Web Push subscriptions for users.
 * Stores subscriptions in database and handles subscription lifecycle.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'
import type { PushSubscription } from './types'

const PUSH_SUBSCRIPTIONS_TABLE = 'push_subscriptions'

/**
 * Push subscription data for creation
 */
export interface CreatePushSubscriptionData {
  readonly userId: string
  readonly endpoint: string
  readonly keys: {
    readonly p256dh: string
    readonly auth: string
  }
  readonly userAgent?: string
}

/**
 * Push subscription service interface
 */
export interface IPushSubscriptionService {
  subscribe(data: CreatePushSubscriptionData): Promise<Result<PushSubscription, DatabaseError>>
  unsubscribe(userId: string, endpoint: string): Promise<Result<void, DatabaseError>>
  unsubscribeAll(userId: string): Promise<Result<number, DatabaseError>>
  getSubscriptions(userId: string): Promise<PushSubscription[]>
  exists(userId: string, endpoint: string): Promise<boolean>
  cleanupInvalid(endpoints: string[]): Promise<Result<number, DatabaseError>>
}

/**
 * Push subscription service implementation
 */
export class PushSubscriptionService implements IPushSubscriptionService {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Subscribe a user to push notifications
   */
  async subscribe(data: CreatePushSubscriptionData): Promise<Result<PushSubscription, DatabaseError>> {
    try {
      // Check if subscription already exists
      const existing = await this.exists(data.userId, data.endpoint)
      if (existing) {
        // Update existing subscription
        const { data: updated, error } = await this.client
          .from(PUSH_SUBSCRIPTIONS_TABLE)
          .update({
            keys: data.keys,
            user_agent: data.userAgent,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', data.userId)
          .eq('endpoint', data.endpoint)
          .select()
          .single()

        if (error) {
          return Result.fail(new DatabaseError(`Failed to update subscription: ${error.message}`, error))
        }

        return Result.ok(this.mapToSubscription(updated))
      }

      // Create new subscription
      const { data: created, error } = await this.client
        .from(PUSH_SUBSCRIPTIONS_TABLE)
        .insert({
          user_id: data.userId,
          endpoint: data.endpoint,
          keys: data.keys,
          user_agent: data.userAgent,
        })
        .select()
        .single()

      if (error) {
        return Result.fail(new DatabaseError(`Failed to create subscription: ${error.message}`, error))
      }

      return Result.ok(this.mapToSubscription(created))
    } catch (error) {
      console.error('[PushSubscriptionService] subscribe error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to create subscription',
          error
        )
      )
    }
  }

  /**
   * Unsubscribe a specific endpoint
   */
  async unsubscribe(userId: string, endpoint: string): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(PUSH_SUBSCRIPTIONS_TABLE)
        .delete()
        .eq('user_id', userId)
        .eq('endpoint', endpoint)

      if (error) {
        return Result.fail(new DatabaseError(`Failed to unsubscribe: ${error.message}`, error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[PushSubscriptionService] unsubscribe error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to unsubscribe',
          error
        )
      )
    }
  }

  /**
   * Unsubscribe all endpoints for a user
   */
  async unsubscribeAll(userId: string): Promise<Result<number, DatabaseError>> {
    try {
      const { data, error } = await this.client
        .from(PUSH_SUBSCRIPTIONS_TABLE)
        .delete()
        .eq('user_id', userId)
        .select('id')

      if (error) {
        return Result.fail(new DatabaseError(`Failed to unsubscribe all: ${error.message}`, error))
      }

      return Result.ok(data?.length ?? 0)
    } catch (error) {
      console.error('[PushSubscriptionService] unsubscribeAll error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to unsubscribe all',
          error
        )
      )
    }
  }

  /**
   * Get all subscriptions for a user
   */
  async getSubscriptions(userId: string): Promise<PushSubscription[]> {
    try {
      const { data, error } = await this.client
        .from(PUSH_SUBSCRIPTIONS_TABLE)
        .select('*')
        .eq('user_id', userId)

      if (error) {
        console.error('[PushSubscriptionService] getSubscriptions error:', error)
        return []
      }

      return (data ?? []).map(this.mapToSubscription)
    } catch (error) {
      console.error('[PushSubscriptionService] getSubscriptions error:', error)
      return []
    }
  }

  /**
   * Check if a subscription exists
   */
  async exists(userId: string, endpoint: string): Promise<boolean> {
    try {
      const { count, error } = await this.client
        .from(PUSH_SUBSCRIPTIONS_TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('endpoint', endpoint)

      if (error) {
        console.error('[PushSubscriptionService] exists error:', error)
        return false
      }

      return (count ?? 0) > 0
    } catch (error) {
      console.error('[PushSubscriptionService] exists error:', error)
      return false
    }
  }

  /**
   * Clean up invalid subscriptions (e.g., after 410 responses)
   */
  async cleanupInvalid(endpoints: string[]): Promise<Result<number, DatabaseError>> {
    if (endpoints.length === 0) {
      return Result.ok(0)
    }

    try {
      const { data, error } = await this.client
        .from(PUSH_SUBSCRIPTIONS_TABLE)
        .delete()
        .in('endpoint', endpoints)
        .select('id')

      if (error) {
        return Result.fail(new DatabaseError(`Failed to cleanup subscriptions: ${error.message}`, error))
      }

      return Result.ok(data?.length ?? 0)
    } catch (error) {
      console.error('[PushSubscriptionService] cleanupInvalid error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to cleanup subscriptions',
          error
        )
      )
    }
  }

  /**
   * Map database row to PushSubscription
   */
  private mapToSubscription(row: Record<string, unknown>): PushSubscription {
    const keys = row.keys as { p256dh: string; auth: string }
    return {
      userId: row.user_id as string,
      endpoint: row.endpoint as string,
      keys: {
        p256dh: keys.p256dh,
        auth: keys.auth,
      },
      userAgent: row.user_agent as string | undefined,
      createdAt: new Date(row.created_at as string),
    }
  }
}

/**
 * Create a push subscription service instance
 */
export function createPushSubscriptionService(client: SupabaseClient): PushSubscriptionService {
  return new PushSubscriptionService(client)
}
