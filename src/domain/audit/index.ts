/**
 * Audit Bounded Context - Domain Layer
 *
 * Immutable audit logging for compliance and security.
 * All system actions are tracked and cannot be modified or deleted.
 */

// Aggregates
export { AuditLog } from './aggregates'

// Value Objects
export {
  AuditLogId,
  AuditAction,
  AUDIT_ACTIONS,
  type AuditActionType,
  AuditSeverity,
  AUDIT_SEVERITIES,
  type AuditSeverityType,
  ResourceType,
  RESOURCE_TYPES,
  type ResourceTypeValue,
  ActorInfo,
  ResourceChange,
  type ChangeData,
} from './value-objects'

// Events
export {
  AuditLogCreatedEvent,
  CriticalAuditEventDetectedEvent,
  type AuditEvent,
} from './events'

// Repository
export {
  type IAuditLogRepository,
  type AuditLogFilterOptions,
  type AuditLogSortOptions,
  type PaginatedAuditLogs,
  type AuditLogStats,
  AuditLogNotFoundError,
  AuditLogPersistenceError,
} from './repositories'

// Errors (additional errors beyond repository)
export * from './errors'

// Services
export {
  type IEventToAuditTranslator,
  type EventContext,
  type EventAuditMapping,
  type TranslationResult,
} from './services'
