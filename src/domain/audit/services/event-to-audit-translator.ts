/**
 * Event to Audit Translator Domain Service
 *
 * Interface for translating domain events to audit log entries.
 * Implementation will be in infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { GenericDomainError } from '@/domain/shared/errors'
import { type DomainEvent } from '@/domain/shared/entities/aggregate-root'
import { AuditLog } from '../aggregates/audit-log'
import { ActorInfo } from '../value-objects/actor-info'

/**
 * Context for event translation
 * Contains additional information not present in the domain event
 */
export interface EventContext {
  correlationId?: string
  ipAddress?: string
  userAgent?: string
  sessionId?: string
  impersonatedBy?: string
}

/**
 * Mapping configuration for a specific event type
 */
export interface EventAuditMapping {
  eventType: string
  actionType: string
  resourceType: string
  extractResourceId: (event: DomainEvent) => string
  extractResourceName?: (event: DomainEvent) => string | null
  extractMetadata?: (event: DomainEvent) => Record<string, unknown>
  getSeverityOverride?: (event: DomainEvent) => string | null
}

/**
 * Result of translating an event
 */
export interface TranslationResult {
  auditLog: AuditLog
  shouldAlert: boolean
  alertReason?: string
}

export interface IEventToAuditTranslator {
  /**
   * Check if an event should be audited
   */
  shouldAudit(event: DomainEvent): boolean

  /**
   * Translate a domain event to an audit log entry
   */
  translate(
    event: DomainEvent,
    actor: ActorInfo,
    context?: EventContext
  ): Promise<Result<TranslationResult, GenericDomainError>>

  /**
   * Translate multiple events (for batch processing)
   */
  translateBatch(
    events: Array<{ event: DomainEvent; actor: ActorInfo; context?: EventContext }>
  ): Promise<Result<TranslationResult[], GenericDomainError>>

  /**
   * Register a custom event mapping
   */
  registerMapping(mapping: EventAuditMapping): void

  /**
   * Get all registered event types that are auditable
   */
  getAuditableEventTypes(): string[]

  /**
   * Check if a specific event type is auditable
   */
  isEventTypeAuditable(eventType: string): boolean
}
