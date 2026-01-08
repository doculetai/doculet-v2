/**
 * Domain Event Types
 *
 * Re-exports domain event types from aggregate-root for convenience.
 */

export type { DomainEvent } from '../entities/aggregate-root'
// Re-export BaseDomainEvent directly to avoid potential re-export issues
export { BaseDomainEvent } from '../entities/aggregate-root'

/**
 * Props for creating domain events
 */
export interface DomainEventProps {
  aggregateId: string
  aggregateType: string
  correlationId?: string
  causationId?: string
  version?: number
}
