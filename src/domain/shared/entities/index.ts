/**
 * Shared Entities
 *
 * Base classes for entities and aggregate roots.
 */

export { Entity, EntityId, type UniqueId } from './entity'
export {
  AggregateRoot,
  BaseDomainEvent,
  type DomainEvent,
  type AuditInfo,
  createAuditInfo,
  updateAuditInfo,
} from './aggregate-root'
