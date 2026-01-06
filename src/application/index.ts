/**
 * Application Layer
 *
 * The application layer orchestrates domain logic through:
 * - Commands: Actions that change state
 * - Queries: Actions that read state
 * - Handlers: Process commands and queries
 * - Mediator: Routes commands/queries to handlers
 * - Coordinators: Cross-context orchestration facades
 * - Sagas: Distributed transaction management
 */

// Shared infrastructure
export * from './shared'

// Mediator
export { createConfiguredMediator, type MediatorDependencies } from './mediator-factory'
export { getMediator, getAdminMediator } from './mediator-instance'

// Bounded Context Coordinators
export * from './coordinators'

// Saga Pattern for Distributed Transactions
export * from './sagas'

// Context-specific modules
export * as document from './document'
export * as verification from './verification'
export * as user from './user'
export * as sponsorship from './sponsorship'

// Re-export commonly used types for convenience
export type {
  DocumentDTO,
  DocumentSummaryDTO,
  ShareLinkDTO,
} from './document'

export type {
  VerificationDTO,
  VerificationSummaryDTO,
  FraudSignalDTO,
} from './verification'

export type {
  UserDTO,
  UserSummaryDTO,
  UserProfileDTO,
  OnboardingStatusDTO,
} from './user'
