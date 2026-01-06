/**
 * Event Outbox
 *
 * Implements the Outbox Pattern for transactional event publishing.
 * Events are stored in the database within the same transaction as the aggregate,
 * then processed asynchronously by a background job.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'

// ============================================================================
// Types
// ============================================================================

export interface OutboxEvent {
  id: string
  eventId: string
  eventType: string
  aggregateId: string
  aggregateType: string
  version: number
  payload: Record<string, unknown>
  correlationId?: string
  causationId?: string
  status: 'pending' | 'processing' | 'processed' | 'failed'
  attempts: number
  maxAttempts: number
  nextRetryAt?: Date
  lastError?: string
  processedAt?: Date
  occurredAt: Date
  createdAt: Date
  updatedAt: Date
}

export interface OutboxEventInsert {
  eventId: string
  eventType: string
  aggregateId: string
  aggregateType: string
  version: number
  payload: Record<string, unknown>
  correlationId?: string
  causationId?: string
  occurredAt: Date
}

// ============================================================================
// Event Outbox Service
// ============================================================================

export class EventOutbox {
  private readonly client: SupabaseClient
  private readonly tableName = 'event_outbox'

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Add events to the outbox within a transaction
   * This should be called as part of the same transaction that saves the aggregate
   */
  async addEvents(events: DomainEvent[]): Promise<Result<void, DatabaseError>> {
    if (events.length === 0) {
      return Result.ok(undefined)
    }

    try {
      const outboxEvents: OutboxEventInsert[] = events.map((event) => ({
        eventId: event.eventId,
        eventType: event.eventType,
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
        version: event.version ?? 0,
        payload: this.serializeEvent(event),
        correlationId: event.correlationId,
        causationId: event.causationId,
        occurredAt: event.occurredAt,
      }))

      const { error } = await this.client
        .from(this.tableName)
        .insert(outboxEvents)

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to add events to outbox: ${error.message}`, error)
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to add events to outbox',
          error
        )
      )
    }
  }

  /**
   * Get pending events for processing
   */
  async getPendingEvents(limit: number = 100): Promise<Result<OutboxEvent[], DatabaseError>> {
    try {
      const now = new Date().toISOString()

      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('status', 'pending')
        .or(`next_retry_at.is.null,next_retry_at.lte.${now}`)
        .order('created_at', { ascending: true })
        .limit(limit)

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to get pending events: ${error.message}`, error)
        )
      }

      const events = (data || []).map((row) => this.mapToOutboxEvent(row))
      return Result.ok(events)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to get pending events',
          error
        )
      )
    }
  }

  /**
   * Mark event as processing
   */
  async markAsProcessing(eventId: string): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(this.tableName)
        .update({
          status: 'processing',
          updated_at: new Date().toISOString(),
        })
        .eq('event_id', eventId)
        .eq('status', 'pending')

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to mark event as processing: ${error.message}`, error)
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to mark event as processing',
          error
        )
      )
    }
  }

  /**
   * Mark event as processed
   */
  async markAsProcessed(eventId: string): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(this.tableName)
        .update({
          status: 'processed',
          processed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('event_id', eventId)

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to mark event as processed: ${error.message}`, error)
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to mark event as processed',
          error
        )
      )
    }
  }

  /**
   * Mark event as failed and schedule retry or move to DLQ
   */
  async markAsFailed(
    eventId: string,
    error: Error,
    shouldRetry: boolean = true
  ): Promise<Result<void, DatabaseError>> {
    try {
      // Get current event to check attempts
      const { data: event, error: fetchError } = await this.client
        .from(this.tableName)
        .select('attempts, max_attempts')
        .eq('event_id', eventId)
        .single()

      if (fetchError || !event) {
        return Result.fail(
          new DatabaseError(`Failed to get event for failure marking: ${fetchError?.message || 'Event not found'}`)
        )
      }

      const newAttempts = event.attempts + 1
      const shouldMoveToDLQ = !shouldRetry || newAttempts >= event.max_attempts

      if (shouldMoveToDLQ) {
        // Move to dead letter queue
        const { error: dlqError } = await this.client.rpc('move_event_to_dlq', {
          p_event_id: eventId,
          p_failure_reason: 'handler_error',
          p_last_error: error.message,
          p_attempts: newAttempts,
        })

        if (dlqError) {
          // If RPC doesn't exist, manually insert to DLQ
          const { error: insertError } = await this.client
            .from('event_dead_letter_queue')
            .insert({
              outbox_id: eventId, // Using eventId as reference
              event_id: eventId,
              event_type: '', // Will be filled from outbox
              aggregate_id: '',
              aggregate_type: '',
              version: 0,
              payload: {},
              failure_reason: 'handler_error',
              last_error: error.message,
              attempts: newAttempts,
              last_attempted_at: new Date().toISOString(),
              occurred_at: new Date().toISOString(),
            })

          if (insertError) {
            return Result.fail(
              new DatabaseError(`Failed to move event to DLQ: ${insertError.message}`, insertError)
            )
          }
        }

        // Mark as failed in outbox
        await this.client
          .from(this.tableName)
          .update({
            status: 'failed',
            attempts: newAttempts,
            last_error: error.message,
            updated_at: new Date().toISOString(),
          })
          .eq('event_id', eventId)
      } else {
        // Schedule retry with exponential backoff
        const backoffMs = Math.min(1000 * Math.pow(2, newAttempts - 1), 300000) // Max 5 minutes
        const nextRetryAt = new Date(Date.now() + backoffMs)

        const { error: updateError } = await this.client
          .from(this.tableName)
          .update({
            status: 'pending',
            attempts: newAttempts,
            last_error: error.message,
            next_retry_at: nextRetryAt.toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('event_id', eventId)

        if (updateError) {
          return Result.fail(
            new DatabaseError(`Failed to schedule retry: ${updateError.message}`, updateError)
          )
        }
      }

      return Result.ok(undefined)
    } catch (err) {
      return Result.fail(
        new DatabaseError(
          err instanceof Error ? err.message : 'Failed to mark event as failed',
          err
        )
      )
    }
  }

  /**
   * Deserialize event from outbox
   * 
   * Note: This is a simplified deserialization. In production, you may need
   * event-specific deserialization based on event type to properly reconstruct
   * domain event instances.
   */
  deserializeEvent(outboxEvent: OutboxEvent): DomainEvent {
    // Reconstruct the event with base properties and payload
    const event = {
      eventId: outboxEvent.eventId,
      eventType: outboxEvent.eventType,
      aggregateId: outboxEvent.aggregateId,
      aggregateType: outboxEvent.aggregateType,
      version: outboxEvent.version,
      correlationId: outboxEvent.correlationId,
      causationId: outboxEvent.causationId,
      occurredAt: outboxEvent.occurredAt,
      ...outboxEvent.payload,
    } as DomainEvent

    return event
  }

  /**
   * Serialize event to outbox format
   */
  private serializeEvent(event: DomainEvent): Record<string, unknown> {
    // Remove base DomainEvent fields to get payload-specific data
    const {
      eventId: _eventId,
      eventType: _eventType,
      aggregateId: _aggregateId,
      aggregateType: _aggregateType,
      version: _version,
      correlationId: _correlationId,
      causationId: _causationId,
      occurredAt: _occurredAt,
      ...payload
    } = event

    return payload
  }

  /**
   * Map database row to OutboxEvent
   */
  private mapToOutboxEvent(row: Record<string, unknown>): OutboxEvent {
    return {
      id: row.id as string,
      eventId: row.event_id as string,
      eventType: row.event_type as string,
      aggregateId: row.aggregate_id as string,
      aggregateType: row.aggregate_type as string,
      version: (row.version as number) ?? 0,
      payload: (row.payload as Record<string, unknown>) ?? {},
      correlationId: row.correlation_id as string | undefined,
      causationId: row.causation_id as string | undefined,
      status: row.status as 'pending' | 'processing' | 'processed' | 'failed',
      attempts: (row.attempts as number) ?? 0,
      maxAttempts: (row.max_attempts as number) ?? 3,
      nextRetryAt: row.next_retry_at ? new Date(row.next_retry_at as string) : undefined,
      lastError: row.last_error as string | undefined,
      processedAt: row.processed_at ? new Date(row.processed_at as string) : undefined,
      occurredAt: new Date(row.occurred_at as string),
      createdAt: new Date(row.created_at as string),
      updatedAt: new Date(row.updated_at as string),
    }
  }
}

