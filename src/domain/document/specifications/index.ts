/**
 * Document Specifications
 *
 * Domain specifications for complex document queries and business rules.
 */

export {
  DocumentPendingReviewSpec,
  DocumentInProcessingSpec,
  DocumentReadyForVerificationSpec,
  DocumentWithIssuesSpec,
  type PendingReviewConfig,
} from './document-pending-review.spec'

export {
  DocumentExpiringSoonSpec,
  DocumentExpiringNextWeekSpec,
  DocumentExpiringNextMonthSpec,
  DocumentExpiringNextQuarterSpec,
  DocumentExpiredSpec,
  DocumentExpiringOrExpiredSpec,
} from './document-expiring-soon.spec'

export {
  DocumentRequiresVerificationSpec,
  DocumentNeedsInitialVerificationSpec,
  DocumentNeedsReVerificationSpec,
  DocumentTypeRequiresVerificationSpec,
  DocumentStaleAndUnverifiedSpec,
  type VerificationRequirementConfig,
} from './document-requires-verification.spec'
