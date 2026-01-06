/**
 * Dead Letter Queue
 *
 * Stores events that failed processing after all retry attempts.
 * Provides manual resolution and monitoring capabilities.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'

// ============================================================================
// Types
// ============================================================================

export interface DeadLetterQueueEvent {
  id: string
  outboxId: string
  eventId: string
  eventType: string
  aggregateId: string
  aggregateType: string
  version: number
  payload: Record<string, unknown>
  correlationId?: string
  causationId?: string
  failureReason: string
  failureDetails?: Record<string, unknown>
  attempts: number
  lastError: string
  lastAttemptedAt: Date
  resolved: boolean
  resolvedAt?: Date
  resolvedBy?: string
  resolutionNotes?: string
  occurredAt: Date
  createdAt: Date
  updatedAt: Date
}

export interface DeadLetterQueueEventInsert {
  outboxId: string
  eventId: string
  eventType: string
  aggregateId: string
  aggregateType: string
  version: number
  payload: Record<string, unknown>
  correlationId?: string
  causationId?: string
  failureReason: string
  failureDetails?: Record<string, unknown>
  attempts: number
  lastError: string
  lastAttemptedAt: Date
  occurredAt: Date
}

// ============================================================================
// Dead Letter Queue Service
// ============================================================================

export class DeadLetterQueue {
  private readonly client: SupabaseClient
  private readonly tableName = 'event_dead_letter_queue'

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Add event to dead letter queue
   */
  async addEvent(event: DeadLetterQueueEventInsert): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client.from(this.tableName).insert({
        outbox_id: event.outboxId,
        event_id: event.eventId,
        event_type: event.eventType,
        aggregate_id: event.aggregateId,
        aggregate_type: event.aggregateType,
        version: event.version,
        payload: event.payload,
        correlation_id: event.correlationId,
        causation_id: event.causationId,
        failure_reason: event.failureReason,
        failure_details: event.failureDetails,
        attempts: event.attempts,
        last_error: event.lastError,
        last_attempted_at: event.lastAttemptedAt.toISOString(),
        occurred_at: event.occurredAt.toISOString(),
      })

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to add event to DLQ: ${error.message}`, error)
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to add event to DLQ',
          error
        )
      )
    }
  }

  /**
   * Get unresolved events
   */
  async getUnresolvedEvents(limit: number = 100): Promise<Result<DeadLetterQueueEvent[], DatabaseError>> {
    try {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('resolved', false)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to get unresolved events: ${error.message}`, error)
        )
      }

      const events = (data || []).map((row) => this.mapToDLQEvent(row))
      return Result.ok(events)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to get unresolved events',
          error
        )
      )
    }
  }

  /**
   * Mark event as resolved
   */
  async markAsResolved(
    eventId: string,
    resolvedBy: string,
    notes?: string
  ): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(this.tableName)
        .update({
          resolved: true,
          resolved_at: new Date().toISOString(),
          resolved_by: resolvedBy,
          resolution_notes: notes,
          updated_at: new Date().toISOString(),
        })
        .eq('event_id', eventId)

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to mark event as resolved: ${error.message}`, error)
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to mark event as resolved',
          error
        )
      )
    }
  }

  /**
   * Get event by ID
   */
  async getEventById(eventId: string): Promise<Result<DeadLetterQueueEvent | null, DatabaseError>> {
    try {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('event_id', eventId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return Result.ok(null)
        }
        return Result.fail(
          new DatabaseError(`Failed to get event: ${error.message}`, error)
        )
      }

      return Result.ok(data ? this.mapToDLQEvent(data) : null)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to get event',
          error
        )
      )
    }
  }

  /**
   * Map database row to DeadLetterQueueEvent
   */
  private mapToDLQEvent(row: Record<string, unknown>): DeadLetterQueueEvent {
    return {
      id: row.id as string,
      outboxId: row.outbox_id as string,
      eventId: row.event_id as string,
      eventType: row.event_type as string,
      aggregateId: row.aggregate_id as string,
      aggregateType: row.aggregate_type as string,
      version: (row.version as number) ?? 0,
      payload: (row.payload as Record<string, unknown>) ?? {},
      correlationId: row.correlation_id as string | undefined,
      causationId: row.causation_id as string | undefined,
      failureReason: row.failure_reason as string,
      failureDetails: row.failure_details as Record<string, unknown> | undefined,
      attempts: (row.attempts as number) ?? 0,
      lastError: row.last_error as string,
      lastAttemptedAt: new Date(row.last_attempted_at as string),
      resolved: (row.resolved as boolean) ?? false,
      resolvedAt: row.resolved_at ? new Date(row.resolved_at as string) : undefined,
      resolvedBy: row.resolved_by as string | undefined,
      resolutionNotes: row.resolution_notes as string | undefined,
      occurredAt: new Date(row.occurred_at as string),
      createdAt: new Date(row.created_at as string),
      updatedAt: new Date(row.updated_at as string),
    }
  }
}

