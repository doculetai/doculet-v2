/**
 * Persistence Layer
 *
 * Repository implementations for data persistence with integrated event publishing.
 *
 * Key Components:
 * - Unit of Work: Transactional consistency with automatic event publishing
 * - Event Publishing Repository: Decorator pattern for event publishing
 * - Base Repositories: Supabase implementations with event support
 */

// Unit of Work Pattern
export {
  type IUnitOfWork,
  SupabaseUnitOfWork,
  createUnitOfWork,
  withUnitOfWork,
  type UnitOfWorkOptions,
} from './unit-of-work'

// Unit of Work Factory with Event Dispatcher
export {
  createUnitOfWorkWithDispatcher,
  executeWithUnitOfWork,
  type UnitOfWorkWithDispatcher,
} from './unit-of-work-factory'

// Event Publishing Repository Decorator
export {
  EventPublishingRepository,
  withEventPublishing,
  createEventPublishingRepositoryFactory,
  EventCollectingMixin,
  type IAggregateRepository,
  type EventPublishingOptions,
} from './event-publishing-repository'

// Supabase implementations
export * from './supabase'

// Mappers
export * from './mappers'
