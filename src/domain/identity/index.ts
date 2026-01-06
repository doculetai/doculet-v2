/**
 * Identity Bounded Context
 *
 * Handles identity verification via Nigerian government databases (BVN/NIN)
 * through the Dojah API. Supports multiple verification types including
 * basic lookups, face matching, and full verification.
 *
 * Key concepts:
 * - BVN (Bank Verification Number): 11-digit bank-issued ID
 * - NIN (National Identification Number): 11-digit national ID
 * - Face verification: Liveness detection and face matching
 * - Name matching: Fuzzy matching between provided and verified names
 */

// Aggregates
export { IdentityVerification } from './aggregates'

// Value Objects
export {
  IdentityVerificationId,
  IdentityVerificationStatus,
  IdentityVerificationType,
  NameMatchResult,
  IDENTITY_VERIFICATION_STATUSES,
  IDENTITY_VERIFICATION_TYPES,
  NAME_MATCH_LEVELS,
  type IdentityVerificationStatusType,
  type IdentityVerificationTypeValue,
  type NameMatchLevel,
  // Re-exported from shared
  BVN,
  NIN,
} from './value-objects'

// Events
export {
  IdentityVerificationRequestedEvent,
  IdentityVerificationStartedEvent,
  BVNVerifiedEvent,
  NINVerifiedEvent,
  FaceVerifiedEvent,
  IdentityVerificationCompletedEvent,
  IdentityVerificationFailedEvent,
  IdentityVerificationExpiredEvent,
  IdentityVerificationRetriedEvent,
} from './events'

// Repository interfaces
export type {
  IIdentityVerificationRepository,
  FindVerificationsQuery,
  PaginatedResult,
  VerificationStatistics,
} from './repositories'

// Service interfaces
export {
  type IIdentityVerificationService,
  type IIdentityVerificationServiceExtended,
  type BVNVerificationParams,
  type BVNAdvancedVerificationParams,
  type NINVerificationParams,
  type FaceVerificationParams,
  type BVNVerificationData,
  type NINVerificationData,
  type FaceVerificationData,
  type PhoneVerificationParams,
  type PhoneVerificationData,
  type FaceMatchTarget,
} from './services'

// Errors
export * from './errors'
