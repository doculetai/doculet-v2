/**
 * Verification Specifications
 *
 * Domain specifications for complex verification queries and business rules.
 */

export {
  VerificationPendingSpec,
  VerificationJustStartedSpec,
  VerificationInProgressSpec,
  VerificationNeedsHumanReviewSpec,
  FullTierVerificationPendingSpec,
  type PendingVerificationConfig,
} from './verification-pending.spec'

export {
  VerificationExpiredSpec,
  VerificationExpiringSoonSpec,
  VerificationExpiringNextWeekSpec,
  VerificationExpiringNextMonthSpec,
  VerificationExpiringNextQuarterSpec,
  VerificationExpiringOrExpiredSpec,
  VerificationValidSpec,
} from './verification-expired.spec'

export {
  VerificationHighRiskSpec,
  VerificationCriticalRiskSpec,
  VerificationWithFraudSignalsSpec,
  VerificationLowTrustScoreSpec,
  VerificationRequiresEscalationSpec,
  VerificationLowRiskSpec,
  type RiskThresholdConfig,
} from './verification-high-risk.spec'
