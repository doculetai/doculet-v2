/**
 * Supabase Persistence Layer
 *
 * Provides repository implementations using Supabase with integrated
 * domain event publishing support.
 */

// Client factory
export { createClient, createAdminClient } from './client'
export type {
  SupabaseServerClient,
  SupabaseAdminClient,
  DatabaseSchema,
  ProfileRow,
  DocumentRow,
  VerificationRow,
  IdentityVerificationRow,
} from './client'

// Base repository (legacy - use EventPublishingBaseRepository for new repos)
export { BaseSupabaseRepository, NoOpEventDispatcher, LoggingEventDispatcher } from './base-repository'
export type { IEventDispatcher, RepositoryConfig } from './base-repository'

// Event Publishing Base Repository (preferred for new repositories)
export {
  EventPublishingBaseRepository,
  NoOpEventDispatcher as EventPublishingNoOpDispatcher,
  LoggingEventDispatcher as EventPublishingLoggingDispatcher,
  createEventPublishingConfig,
  type EventPublishingRepositoryConfig,
  type IEventDispatcher as IEventPublishingDispatcher,
} from './event-publishing-base-repository'

// Repositories
export { IdentityVerificationSupabaseRepository } from './identity-verification-repository'
export { UserSupabaseRepository } from './user-repository'
export { DocumentSupabaseRepository } from './document-repository'
export { VerificationSupabaseRepository } from './verification-repository'

// Sponsorship context repositories
export { SponsorshipSupabaseRepository } from './sponsorship-repository'
export { InvitationSupabaseRepository } from './invitation-repository'
export { AttestationSupabaseRepository } from './attestation-repository'
export { DisbursementSupabaseRepository } from './disbursement-repository'

// University context repositories
export { ApplicationSupabaseRepository } from './application-repository'
export { EnrollmentSupabaseRepository } from './enrollment-repository'
export { ProgramSupabaseRepository } from './program-repository'

// Payment context repositories
export { WalletSupabaseRepository } from './wallet-repository'
export { TransactionSupabaseRepository } from './transaction-repository'
export { SubscriptionSupabaseRepository } from './subscription-repository'
export { PaymentSupabaseRepository } from './payment-repository'

// Banking context repositories
export { BankAccountSupabaseRepository } from './bank-account-repository'

// Student context repository
export { StudentSupabaseRepository } from './student-repository'

// Audit context repository
export { SupabaseAuditLogRepository } from './audit-log-repository'

// Notification context repository
export { NotificationSupabaseRepository } from './notification-repository'

// Auth context repositories
export { LoginAttemptRepository, createLoginAttemptRepository } from './login-attempt-repository'
export type { ILoginAttemptRepository, LoginAttemptData, LoginAttemptEntity } from './login-attempt-repository'

export { TotpRepository, createTotpRepository } from './totp-repository'
export type { ITotpRepository, TotpSecretEntity } from './totp-repository'

export { UserSettingsRepository, createUserSettingsRepository } from './user-settings-repository'
export type {
  IUserSettingsRepository,
  UserSettingsEntity,
  UpdateUserSettingsData,
  PrivacySettings,
} from './user-settings-repository'

// Read Models (CQRS)
export {
  SupabaseWalletReadModel,
  createWalletReadModel,
  SupabaseDocumentReadModel,
  createDocumentReadModel,
  SupabaseNotificationReadModel,
  createNotificationReadModel,
} from './read-models'
